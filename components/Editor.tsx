"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RotateCw, Save, Trash2 } from "lucide-react";
import { AuthPanel } from "./AuthPanel";
import { CatalogPanel, type CustomFurnitureDraft } from "./CatalogPanel";
import { RoomCanvas } from "./RoomCanvas";
import { TrazaLogo } from "./TrazaLogo";
import {
  DEFAULT_PLAN,
  MAX_ROOM_CM,
  MIN_ROOM_CM,
  analyzeCollisions,
  calculateRoomStats,
  clamp,
  createItemId,
  getCollisionMessage,
  getEffectiveSize,
  nextRotation,
  snapToGrid,
} from "@/lib/geometry";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
  listUserPlans,
  saveUserPlan,
} from "@/lib/supabase";
import type { CatalogEntry, FurnitureItem, RoomPlan } from "@/lib/types";

const DRAFT_KEY = "traza:draft";

type PendingItem = Pick<FurnitureItem, "kind" | "label" | "width" | "height" | "color">;

type SaveState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "saved" }
  | { status: "error"; message: string };

export function Editor() {
  const [plan, setPlan] = useState<RoomPlan>(DEFAULT_PLAN);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingItem | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>({ status: "idle" });

  const collisions = useMemo(() => analyzeCollisions(plan), [plan]);
  const stats = useMemo(() => calculateRoomStats(plan), [plan]);
  const selectedItem = plan.items.find((item) => item.id === selectedId) ?? null;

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
    localStorage.setItem(DRAFT_KEY, JSON.stringify(plan));
  }, [plan]);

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

  useEffect(() => {
    if (!userId) return;
    listUserPlans(userId)
      .then((plans) => {
        const saved = plans[0];
        if (saved) setPlan(saved);
      })
      .catch(() => undefined);
  }, [userId]);

  const placeAt = useCallback(
    (x: number, y: number) => {
      if (!pending) return;
      const item: FurnitureItem = {
        id: createItemId(pending.kind),
        kind: pending.kind,
        label: pending.label,
        width: pending.width,
        height: pending.height,
        rotation: 0,
        color: pending.color,
        x: snapToGrid(clamp(x - pending.width / 2, 0, Math.max(plan.width - pending.width, 0))),
        y: snapToGrid(clamp(y - pending.height / 2, 0, Math.max(plan.height - pending.height, 0))),
      };
      setPlan((current) => ({ ...current, items: [...current.items, item] }));
      setSelectedId(item.id);
      setPending(null);
    },
    [pending, plan.width, plan.height],
  );

  const moveItem = useCallback((id: string, x: number, y: number) => {
    setPlan((current) => ({
      ...current,
      items: current.items.map((item) => (item.id === id ? { ...item, x, y } : item)),
    }));
  }, []);

  function addCustomItem(draft: CustomFurnitureDraft) {
    setPending({
      kind: "personalizado",
      label: draft.label,
      width: draft.width,
      height: draft.height,
      color: draft.color,
    });
  }

  function rotateSelected() {
    if (!selectedItem) return;
    setPlan((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.id === selectedItem.id ? { ...item, rotation: nextRotation(item.rotation) } : item,
      ),
    }));
  }

  function removeSelected() {
    if (!selectedItem) return;
    setPlan((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== selectedItem.id),
    }));
    setSelectedId(null);
  }

  function changeRoomSize(field: "width" | "height", value: number) {
    setPlan((current) => ({
      ...current,
      [field]: clamp(Math.round(value) || MIN_ROOM_CM, MIN_ROOM_CM, MAX_ROOM_CM),
    }));
  }

  async function handleSave() {
    if (!userId) {
      setShowAuth(true);
      return;
    }
    setSaveState({ status: "saving" });
    try {
      const saved = await saveUserPlan(userId, plan);
      setPlan(saved);
      setSaveState({ status: "saved" });
    } catch (error) {
      setSaveState({
        status: "error",
        message: error instanceof Error ? error.message : "No se pudo guardar.",
      });
    }
  }

  async function handleSignOut() {
    await getSupabaseBrowserClient()?.auth.signOut();
    setUserId(null);
    setUserEmail(null);
    setSaveState({ status: "idle" });
  }

  const problemItems = plan.items.filter((item) => collisions.has(item.id));

  return (
    <div className="flex flex-1 flex-col bg-[#FAF9F6]">
      <header className="border-b border-[#E5E2DA] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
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
            {userEmail ? (
              <>
                <span className="hidden max-w-[12rem] truncate text-zinc-500 sm:inline">
                  {userEmail}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-lg px-2 py-1 text-zinc-600 hover:bg-zinc-100"
                >
                  Salir
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuth(true)}
                className="rounded-lg px-2 py-1 text-emerald-700 hover:bg-emerald-50"
              >
                Iniciar sesión
              </button>
            )}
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

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-4 lg:flex-row">
        <section className="flex min-h-[55vh] flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-[#E5E2DA] bg-white p-3">
            <label className="text-sm">
              <span className="block text-xs font-medium text-zinc-600">Ancho del cuarto (cm)</span>
              <input
                type="number"
                inputMode="numeric"
                min={MIN_ROOM_CM}
                max={MAX_ROOM_CM}
                value={plan.width}
                onChange={(event) => changeRoomSize("width", Number(event.target.value))}
                className="mt-1 w-28 rounded-lg border border-[#E2DFD7] px-3 py-1.5 font-mono text-sm outline-none focus:border-emerald-600"
              />
            </label>
            <label className="text-sm">
              <span className="block text-xs font-medium text-zinc-600">Largo del cuarto (cm)</span>
              <input
                type="number"
                inputMode="numeric"
                min={MIN_ROOM_CM}
                max={MAX_ROOM_CM}
                value={plan.height}
                onChange={(event) => changeRoomSize("height", Number(event.target.value))}
                className="mt-1 w-28 rounded-lg border border-[#E2DFD7] px-3 py-1.5 font-mono text-sm outline-none focus:border-emerald-600"
              />
            </label>
            <p className="ml-auto font-mono text-xs text-zinc-500">
              Libre {stats.freeAreaM2.toFixed(2)} m² de {stats.totalAreaM2.toFixed(2)} m² ·{" "}
              {stats.freePercent}%
            </p>
          </div>

          <div className="relative flex-1 rounded-xl border border-[#E5E2DA] bg-white p-2">
            <RoomCanvas
              plan={plan}
              collisions={collisions}
              selectedId={selectedId}
              isPlacing={pending !== null}
              onSelect={setSelectedId}
              onMoveItem={moveItem}
              onPlaceAt={placeAt}
            />
            {pending && (
              <p className="absolute left-4 top-4 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white">
                Toca el plano para colocar {pending.label}
              </p>
            )}
          </div>

          {selectedItem && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5E2DA] bg-white p-3 text-sm">
              <span className="font-medium text-zinc-900">{selectedItem.label}</span>
              <span className="font-mono text-xs text-zinc-500">
                {getEffectiveSize(selectedItem).width} × {getEffectiveSize(selectedItem).height} cm
                · en ({selectedItem.x}, {selectedItem.y})
              </span>
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  onClick={rotateSelected}
                  className="flex items-center gap-1.5 rounded-lg border border-[#DFDCD3] px-3 py-1.5 text-xs font-medium hover:bg-[#FAF9F6]"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Girar 90°
                </button>
                <button
                  type="button"
                  onClick={removeSelected}
                  className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Quitar
                </button>
              </div>
            </div>
          )}

          <div aria-live="polite" className="space-y-2">
            {problemItems.length === 0 ? (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                {plan.items.length === 0
                  ? "Elige un mueble y tócalo en el plano."
                  : "Todo cabe: ningún mueble choca ni se sale del cuarto."}
              </p>
            ) : (
              problemItems.map((item) => {
                const collision = collisions.get(item.id);
                return (
                  <p
                    key={item.id}
                    className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800"
                  >
                    <span className="font-medium">{item.label}</span>:{" "}
                    {collision ? getCollisionMessage(collision) : ""}
                  </p>
                );
              })
            )}

            {saveState.status === "saving" && <p className="text-sm text-zinc-500">Guardando…</p>}
            {saveState.status === "saved" && (
              <p className="text-sm text-emerald-700">Plano guardado en tu cuenta.</p>
            )}
            {saveState.status === "error" && (
              <p className="text-sm text-red-700">
                {saveState.message}{" "}
                <button type="button" onClick={handleSave} className="underline">
                  Reintentar
                </button>
              </p>
            )}
            {!isSupabaseConfigured() && (
              <p className="text-sm text-amber-700">
                Guardar está desactivado: falta configurar Supabase en este despliegue.
              </p>
            )}
          </div>
        </section>

        <aside className="w-full lg:w-72 lg:shrink-0">
          <div className="rounded-xl border border-[#E5E2DA] bg-white p-3 lg:sticky lg:top-4">
            <CatalogPanel
              activePlacementLabel={pending?.label ?? null}
              onSelectCatalogItem={(entry: CatalogEntry) =>
                setPending({
                  kind: entry.kind,
                  label: entry.label,
                  width: entry.width,
                  height: entry.height,
                  color: entry.color,
                })
              }
              onAddCustomItem={addCustomItem}
            />
          </div>
        </aside>
      </main>

      {showAuth && <AuthPanel onClose={() => setShowAuth(false)} />}
    </div>
  );
}
