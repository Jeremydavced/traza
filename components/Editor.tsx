"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Box, FolderOpen, RotateCw, Save, Trash2 } from "lucide-react";
import { AuthSaveModal } from "./AuthSaveModal";
import { CmInput } from "./CmInput";
import { CatalogPanel, type CustomFurnitureDraft } from "./CatalogPanel";
import { FloorCanvas } from "./FloorCanvas";
import { InspectorPanel } from "./InspectorPanel";
import { InstallAppButton } from "./InstallAppButton";
import { PlansDrawer } from "./PlansDrawer";
import {
  DEFAULT_CAMERA,
  RoomPreview3D,
  turnCamera,
  type Camera,
} from "./RoomPreview3D";
import { TrazaLogo } from "./TrazaLogo";
import {
  DEFAULT_PLAN,
  MAX_FURNITURE_CM,
  MAX_ROOM_CM,
  MIN_FURNITURE_CM,
  MIN_ROOM_CM,
  analyzeCollisions,
  clamp,
  createItemId,
  getCollisionMessage,
  nextRotation,
  snapToGrid,
} from "@/lib/geometry";
import {
  deleteUserPlan,
  getSupabaseBrowserClient,
  isSupabaseConfigured,
  listUserPlans,
  saveUserPlan,
} from "@/lib/supabase";
import { readableSaveError } from "@/lib/messages";
import { useOnlineStatus } from "@/lib/useOnlineStatus";
import type { CatalogEntry, FurnitureItem, RoomPlan } from "@/lib/types";

const DRAFT_KEY = "traza:draft";
const VIEW_KEY = "traza:vista";

interface StoredView {
  mode: "2d" | "3d";
  camera: Camera;
}

function readStoredView(): StoredView | null {
  const raw = localStorage.getItem(VIEW_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredView>;
    const camera = parsed.camera;
    if (!camera || typeof camera.yaw !== "number" || typeof camera.pitch !== "number") return null;
    return { mode: parsed.mode === "3d" ? "3d" : "2d", camera };
  } catch {
    return null;
  }
}

type SaveState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "saved" }
  | { status: "offline" }
  | { status: "error"; message: string };

export function Editor() {
  const [plan, setPlan] = useState<RoomPlan>(DEFAULT_PLAN);
  const [preview3D, setPreview3D] = useState(false);
  const [camera, setCamera] = useState<Camera>(DEFAULT_CAMERA);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [placingItem, setPlacingItem] = useState<CatalogEntry | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [plans, setPlans] = useState<RoomPlan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>({ status: "idle" });
  const online = useOnlineStatus();
  /** Plano que falta subir cuando vuelva la conexión. */
  const pendingUpload = useRef(false);
  const latestPlan = useRef(plan);

  const collisions = useMemo(() => analyzeCollisions(plan), [plan]);
  const selectedItem = plan.items.find((item) => item.id === selectedId) ?? null;
  const selectedCollision = selectedItem ? collisions.get(selectedItem.id) ?? null : null;

  useEffect(() => {
    const draft = localStorage.getItem(DRAFT_KEY);
    if (!draft) return;
    try {
      setPlan(JSON.parse(draft) as RoomPlan);
    } catch {
      localStorage.removeItem(DRAFT_KEY);
    }
  }, []);

  useEffect(() => {
    latestPlan.current = plan;
    localStorage.setItem(DRAFT_KEY, JSON.stringify(plan));
  }, [plan]);

  useEffect(() => {
    const stored = readStoredView();
    if (!stored) return;
    setPreview3D(stored.mode === "3d");
    setCamera(stored.camera);
  }, []);

  useEffect(() => {
    localStorage.setItem(
      VIEW_KEY,
      JSON.stringify({ mode: preview3D ? "3d" : "2d", camera } satisfies StoredView),
    );
  }, [preview3D, camera]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setUserId(data.session?.user.id ?? null);
      setUserEmail(data.session?.user.email ?? null);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
      setUserEmail(session?.user.email ?? null);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const refreshPlans = useCallback(
    async (id: string) => {
      setLoadingPlans(true);
      try {
        const saved = await listUserPlans(id);
        setPlans(saved);
        return saved;
      } catch {
        return [];
      } finally {
        setLoadingPlans(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!userId) {
      setPlans([]);
      return;
    }
    refreshPlans(userId);
  }, [userId, refreshPlans]);

  const placeItemAt = useCallback((entry: CatalogEntry, x: number, y: number) => {
    const item: FurnitureItem = {
      id: createItemId(entry.kind),
      kind: entry.kind,
      label: entry.label,
      width: entry.width,
      height: entry.height,
      rotation: 0,
      color: entry.color,
      x,
      y,
    };
    setPlan((current) => ({ ...current, items: [...current.items, item] }));
    setSelectedId(item.id);
    setPlacingItem(null);
  }, []);

  const moveItem = useCallback((id: string, x: number, y: number) => {
    setPlan((current) => ({
      ...current,
      items: current.items.map((item) => (item.id === id ? { ...item, x, y } : item)),
    }));
  }, []);

  const updateItem = useCallback((id: string, patch: Partial<FurnitureItem>) => {
    setPlan((current) => ({
      ...current,
      items: current.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }, []);

  const deleteItem = useCallback((id: string) => {
    setPlan((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== id),
    }));
    setSelectedId((current) => (current === id ? null : current));
  }, []);

  function addCustomItem(draft: CustomFurnitureDraft) {
    const item: FurnitureItem = {
      id: createItemId("personalizado"),
      kind: "personalizado",
      label: draft.label,
      width: draft.width,
      height: draft.height,
      rotation: 0,
      color: draft.color,
      x: snapToGrid(clamp((plan.width - draft.width) / 2, 0, Math.max(plan.width - draft.width, 0))),
      y: snapToGrid(
        clamp((plan.height - draft.height) / 2, 0, Math.max(plan.height - draft.height, 0)),
      ),
    };
    setPlan((current) => ({ ...current, items: [...current.items, item] }));
    setSelectedId(item.id);
  }

  function rotateSelected() {
    if (!selectedItem) return;
    updateItem(selectedItem.id, { rotation: nextRotation(selectedItem.rotation) });
  }

  function duplicateSelected() {
    if (!selectedItem) return;
    const copy: FurnitureItem = {
      ...selectedItem,
      id: createItemId(selectedItem.kind),
      x: snapToGrid(clamp(selectedItem.x + 20, 0, Math.max(plan.width - selectedItem.width, 0))),
      y: snapToGrid(clamp(selectedItem.y + 20, 0, Math.max(plan.height - selectedItem.height, 0))),
    };
    setPlan((current) => ({ ...current, items: [...current.items, copy] }));
    setSelectedId(copy.id);
  }

  function changeRoomSize(field: "width" | "height", value: number) {
    setPlan((current) => ({
      ...current,
      [field]: clamp(Math.round(value) || MIN_ROOM_CM, MIN_ROOM_CM, MAX_ROOM_CM),
    }));
  }

  const uploadPlan = useCallback(
    async (id: string, current: RoomPlan) => {
      setSaveState({ status: "saving" });
      try {
        const saved = await saveUserPlan(id, current);
        setPlan(saved);
        setSaveState({ status: "saved" });
        await refreshPlans(id);
      } catch (error) {
        if (!navigator.onLine) {
          pendingUpload.current = true;
          setSaveState({ status: "offline" });
          return;
        }
        setSaveState({
          status: "error",
          message: readableSaveError(error instanceof Error ? error.message : ""),
        });
      }
    },
    [refreshPlans],
  );

  function handleSave() {
    if (!userId) {
      setAuthOpen(true);
      return;
    }
    if (!online) {
      pendingUpload.current = true;
      setSaveState({ status: "offline" });
      return;
    }
    uploadPlan(userId, plan);
  }

  useEffect(() => {
    if (!userId) return;

    function retry() {
      const id = userId;
      if (!id || !pendingUpload.current) return;
      pendingUpload.current = false;
      uploadPlan(id, latestPlan.current);
    }

    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [userId, uploadPlan]);

  async function handleAuthSuccess() {
    setAuthOpen(false);
    const supabase = getSupabaseBrowserClient();
    const { data } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
    if (data.user) {
      setUserId(data.user.id);
      setUserEmail(data.user.email ?? null);
    }
  }

  async function handleSignOut() {
    await getSupabaseBrowserClient()?.auth.signOut();
    setUserId(null);
    setUserEmail(null);
    setPlans([]);
    setDrawerOpen(false);
    setSaveState({ status: "idle" });
  }

  function handleSelectPlan(selected: RoomPlan) {
    setPlan(selected);
    setSelectedId(null);
    setDrawerOpen(false);
    setSaveState({ status: "idle" });
  }

  function handleCreateNewPlan() {
    setPlan({ ...DEFAULT_PLAN, id: undefined, items: [] });
    setSelectedId(null);
    setDrawerOpen(false);
    setSaveState({ status: "idle" });
  }

  async function handleDeletePlan(planId: string) {
    if (!userId) return;
    await deleteUserPlan(userId, planId);
    const remaining = await refreshPlans(userId);
    if (plan.id === planId) {
      const next = remaining[0];
      setPlan(next ?? { ...DEFAULT_PLAN, id: undefined, items: [] });
      setSelectedId(null);
    }
  }

  return (
    <div className="flex flex-1 flex-col bg-[#FAF9F6]">
      <header className="border-b border-[#E5E2DA] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <div className="flex items-center gap-2 text-zinc-900">
            <TrazaLogo />
            <div>
              <h1 className="text-lg font-semibold leading-tight tracking-tight">Traza</h1>
              <p className="text-xs text-zinc-500">
                Mira si tus muebles caben antes de moverlos
              </p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2 text-sm">
            {saveState.status === "saving" && <span className="text-xs text-zinc-500">Guardando…</span>}
            {saveState.status === "saved" && (
              <span className="text-xs text-emerald-700">Guardado</span>
            )}
            {saveState.status === "offline" && (
              <span className="text-xs text-amber-700">Guardado en este dispositivo</span>
            )}
            {saveState.status === "error" && (
              <button
                type="button"
                onClick={handleSave}
                className="text-xs text-red-700 underline"
                title={saveState.message}
              >
                No se guardó, reintentar
              </button>
            )}

            <InstallAppButton />
            <button
              type="button"
              onClick={() => (userId ? setDrawerOpen(true) : setAuthOpen(true))}
              className="flex items-center gap-1.5 rounded-lg border border-[#DFDCD3] px-3 py-2 text-xs font-medium text-zinc-800 hover:bg-[#FAF9F6]"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Mis planos
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white transition-colors hover:bg-emerald-700"
            >
              <Save className="h-4 w-4" />
              Guardar plano
            </button>
          </div>
        </div>
      </header>

      {!online ? (
        <p className="bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">
          Sin conexión. Puedes seguir dibujando: tu plano queda en este dispositivo y se sube
          cuando vuelva internet.
        </p>
      ) : (
        !isSupabaseConfigured() && (
          <p className="bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">
            Por ahora tu plano se guarda solo en este dispositivo.
          </p>
        )
      )}

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-4 lg:flex-row">
        <aside className="order-3 w-full space-y-3 lg:order-1 lg:w-64 lg:shrink-0">
          <div className="rounded-xl border border-[#E5E2DA] bg-white p-3">
            <h2 className="mb-2 text-sm font-semibold tracking-tight text-zinc-900">
              Medidas del cuarto
            </h2>
            <div className="flex gap-2">
              <label className="flex-1 text-xs">
                <span className="block font-medium text-zinc-600">Ancho (cm)</span>
                <CmInput
                  value={plan.width}
                  min={MIN_ROOM_CM}
                  max={MAX_ROOM_CM}
                  onCommit={(next) => changeRoomSize("width", next)}
                  className="mt-1 w-full rounded-lg border border-[#E2DFD7] px-2 py-2.5 font-mono text-sm outline-none focus:border-emerald-600"
                />
              </label>
              <label className="flex-1 text-xs">
                <span className="block font-medium text-zinc-600">Largo (cm)</span>
                <CmInput
                  value={plan.height}
                  min={MIN_ROOM_CM}
                  max={MAX_ROOM_CM}
                  onCommit={(next) => changeRoomSize("height", next)}
                  className="mt-1 w-full rounded-lg border border-[#E2DFD7] px-2 py-2.5 font-mono text-sm outline-none focus:border-emerald-600"
                />
              </label>
            </div>
            <p className="mt-2 text-[11px] text-zinc-500">
              Entre {MIN_ROOM_CM} y {MAX_ROOM_CM} cm. Escribe el número completo.
            </p>
          </div>

          <div className="rounded-xl border border-[#E5E2DA] bg-white p-3">
            <CatalogPanel
              activePlacementLabel={placingItem?.label ?? null}
              onSelectCatalogItem={(item) => {
                if (item) setPreview3D(false);
                setPlacingItem(item);
              }}
              onAddCustomItem={addCustomItem}
            />
          </div>
        </aside>

        <section aria-label="Hoja del plano" className="order-1 h-[62vh] min-w-0 lg:order-2 lg:h-auto lg:min-h-[70vh] lg:flex-1">
          <div className="flex h-full min-w-0 flex-col rounded-xl border border-[#E5E2DA] bg-white p-2">
            <div id="traza-plan-view" className="min-h-0 flex-1">
              {preview3D ? (
                <RoomPreview3D
                  plan={plan}
                  camera={camera}
                  selectedId={selectedId}
                  collisions={collisions}
                  onSelectItem={setSelectedId}
                  onOrbit={setCamera}
                />
              ) : (
                <FloorCanvas
                  plan={plan}
                  selectedId={selectedId}
                  collisions={collisions}
                  placingItem={placingItem}
                  onSelectItem={setSelectedId}
                  onMoveItem={moveItem}
                  onPlaceItemAt={placeItemAt}
                  onCancelPlacement={() => setPlacingItem(null)}
                  onRotateSelected={rotateSelected}
                  onDuplicateSelected={duplicateSelected}
                  onDeleteSelected={() => selectedItem && deleteItem(selectedItem.id)}
                />
              )}
            </div>
            <div className="flex shrink-0 items-center justify-end gap-2 px-1 pt-1.5">
              {preview3D && (
                <button
                  type="button"
                  onClick={() => setCamera((current) => turnCamera(current, Math.PI / 2))}
                  className="mr-auto inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-emerald-700"
                >
                  <RotateCw className="h-4 w-4" aria-hidden="true" />
                  Girar vista
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setPlacingItem(null);
                  setPreview3D((current) => !current);
                }}
                aria-controls="traza-plan-view"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <Box className="h-4 w-4" aria-hidden="true" />
                {preview3D ? "Volver a 2D" : "Ver en 3D"}
              </button>
            </div>
          </div>
        </section>

        {selectedItem && (
          <div className="order-2 rounded-xl border border-emerald-200 bg-white p-3 lg:hidden">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-medium text-zinc-900">
                {selectedItem.label}
              </span>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={rotateSelected}
                  className="flex items-center gap-1.5 rounded-lg border border-[#DFDCD3] px-3 py-2 text-xs font-medium text-zinc-800"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Girar
                </button>
                <button
                  type="button"
                  onClick={() => deleteItem(selectedItem.id)}
                  className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Quitar
                </button>
              </div>
            </div>

            <div className="mt-3 flex gap-2">
              <label className="flex-1 text-xs">
                <span className="block font-medium text-zinc-600">Ancho (cm)</span>
                <CmInput
                  value={selectedItem.width}
                  min={MIN_FURNITURE_CM}
                  max={MAX_FURNITURE_CM}
                  onCommit={(next) => updateItem(selectedItem.id, { width: next })}
                  className="mt-1 w-full rounded-lg border border-[#E2DFD7] px-2 py-2.5 font-mono text-sm outline-none focus:border-emerald-600"
                />
              </label>
              <label className="flex-1 text-xs">
                <span className="block font-medium text-zinc-600">Largo (cm)</span>
                <CmInput
                  value={selectedItem.height}
                  min={MIN_FURNITURE_CM}
                  max={MAX_FURNITURE_CM}
                  onCommit={(next) => updateItem(selectedItem.id, { height: next })}
                  className="mt-1 w-full rounded-lg border border-[#E2DFD7] px-2 py-2.5 font-mono text-sm outline-none focus:border-emerald-600"
                />
              </label>
            </div>

            {selectedCollision ? (
              <p className="mt-2 text-xs text-red-700">
                {getCollisionMessage(selectedCollision)}
              </p>
            ) : (
              <p className="mt-2 text-xs text-emerald-700">Cabe sin problemas.</p>
            )}
          </div>
        )}

        <aside className="order-4 w-full lg:order-3 lg:w-72 lg:shrink-0">
          <div className="rounded-xl border border-[#E5E2DA] bg-white p-3 lg:sticky lg:top-4">
            <InspectorPanel
              plan={plan}
              selectedItem={selectedItem}
              collisions={collisions}
              onSelectItem={setSelectedId}
              onUpdateItem={updateItem}
              onDeleteItem={deleteItem}
            />
          </div>
        </aside>
      </main>

      <PlansDrawer
        open={drawerOpen}
        userEmail={userEmail}
        plans={plans}
        activePlanId={plan.id}
        loading={loadingPlans}
        onClose={() => setDrawerOpen(false)}
        onSelectPlan={handleSelectPlan}
        onCreateNewPlan={handleCreateNewPlan}
        onDeletePlan={handleDeletePlan}
        onOpenAuth={() => {
          setDrawerOpen(false);
          setAuthOpen(true);
        }}
        onSignOut={handleSignOut}
      />

      <AuthSaveModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
