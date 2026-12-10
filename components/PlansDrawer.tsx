"use client";

import { FolderOpen, Loader2, LogOut, Plus, Trash2, X } from "lucide-react";
import type { RoomPlan } from "@/lib/types";

interface PlansDrawerProps {
  open: boolean;
  userEmail: string | null;
  plans: RoomPlan[];
  activePlanId?: string;
  loading: boolean;
  onClose: () => void;
  onSelectPlan: (plan: RoomPlan) => void;
  onCreateNewPlan: () => void;
  onDeletePlan: (planId: string) => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export function PlansDrawer({
  open,
  userEmail,
  plans,
  activePlanId,
  loading,
  onClose,
  onSelectPlan,
  onCreateNewPlan,
  onDeletePlan,
  onOpenAuth,
  onSignOut,
}: PlansDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plans-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E5E2DA] bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-emerald-700" />
            <h2
              id="plans-modal-title"
              className="text-base font-semibold text-zinc-900"
            >
              Mis planos
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!userEmail ? (
          <div className="rounded-xl border border-dashed border-[#DDD8CC] bg-[#FAF9F5] p-5 text-center">
            <p className="text-sm font-medium text-zinc-800">
              Inicia sesión para ver tus planos guardados
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Podrás guardar varios cuartos y abrirlos desde tu celular o
              computadora.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="mt-4 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800"
            >
              Iniciar sesión
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-[#F7F6F2] px-3 py-2 text-xs">
              <span className="truncate text-zinc-600">{userEmail}</span>
              <button
                type="button"
                onClick={onSignOut}
                className="flex shrink-0 items-center gap-1 font-medium text-zinc-600 hover:text-red-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                Salir
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onCreateNewPlan();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-600/30 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100/80"
            >
              <Plus className="h-3.5 w-3.5" />
              Nuevo plano de 300 × 400 cm
            </button>

            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {loading ? (
                <div className="flex items-center justify-center py-8 text-xs text-zinc-500">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Cargando planos…
                </div>
              ) : plans.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  Aún no tienes planos guardados. Pulsa <strong>Guardar</strong>{" "}
                  para conservar el actual.
                </p>
              ) : (
                plans.map((p) => {
                  const isCurrent = p.id === activePlanId;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 transition-colors ${
                        isCurrent
                          ? "border-emerald-500 bg-emerald-50/50"
                          : "border-[#E5E2DA] bg-white hover:bg-[#FAF9F6]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPlan(p);
                          onClose();
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-sm font-medium text-zinc-900">
                          {p.name}
                        </div>
                        <div className="font-mono text-[11px] text-zinc-500">
                          {p.width} × {p.height} cm · {p.items.length} muebles
                        </div>
                      </button>

                      {p.id && (
                        <button
                          type="button"
                          onClick={() => onDeletePlan(p.id as string)}
                          className="ml-2 rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                          title="Eliminar plano"
                          aria-label={`Eliminar ${p.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
