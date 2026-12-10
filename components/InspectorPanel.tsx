"use client";

import { AlertTriangle, CheckCircle2, Trash2 } from "lucide-react";
import {
  MAX_FURNITURE_CM,
  MIN_FURNITURE_CM,
  calculateRoomStats,
  clamp,
  getCollisionMessage,
} from "@/lib/geometry";
import type {
  FurnitureItem,
  ItemCollision,
  RoomPlan,
  Rotation,
} from "@/lib/types";

interface InspectorPanelProps {
  plan: RoomPlan;
  selectedItem: FurnitureItem | null;
  collisions: Map<string, ItemCollision>;
  onSelectItem: (id: string) => void;
  onUpdateItem: (id: string, patch: Partial<FurnitureItem>) => void;
  onDeleteItem: (id: string) => void;
}

export function InspectorPanel({
  plan,
  selectedItem,
  collisions,
  onSelectItem,
  onUpdateItem,
  onDeleteItem,
}: InspectorPanelProps) {
  const stats = calculateRoomStats(plan);
  const selectedCollision = selectedItem
    ? collisions.get(selectedItem.id) ?? null
    : null;

  // Donut progress ring math
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const occupiedFraction = clamp(1 - stats.freePercent / 100, 0, 1);
  const freeDash = circumference * (1 - occupiedFraction);

  const collisionList = plan.items
    .map((item) => ({ item, collision: collisions.get(item.id) }))
    .filter(
      (entry): entry is { item: FurnitureItem; collision: ItemCollision } =>
        Boolean(entry.collision),
    );

  return (
    <div className="flex h-full flex-col justify-between gap-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-tight text-zinc-900">
            Inspector
          </h2>
          {selectedItem && (
            <button
              type="button"
              onClick={() => onDeleteItem(selectedItem.id)}
              className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-red-600 transition-colors hover:bg-red-50"
            >
              <Trash2 className="h-3 w-3" />
              Quitar
            </button>
          )}
        </div>

        {selectedItem ? (
          <div className="space-y-3.5">
            {/* Status badge */}
            {selectedCollision ? (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                <span>{getCollisionMessage(selectedCollision)}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>Cabe sin problemas</span>
              </div>
            )}

            {/* Label */}
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                Nombre
              </label>
              <input
                type="text"
                value={selectedItem.label}
                maxLength={28}
                onChange={(e) =>
                  onUpdateItem(selectedItem.id, { label: e.target.value })
                }
                className="w-full rounded-xl border border-[#E5E2DA] bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-600"
              />
            </div>

            {/* Dimensions */}
            <div>
              <span className="mb-1.5 block text-xs font-medium text-zinc-600">
                Dimensiones
              </span>
              <div className="space-y-2">
                <label className="flex items-center justify-between rounded-xl border border-[#E5E2DA] bg-white px-3 py-2">
                  <span className="text-xs text-zinc-500">Ancho</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={MIN_FURNITURE_CM}
                      max={MAX_FURNITURE_CM}
                      value={selectedItem.width}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isNaN(val)) {
                          onUpdateItem(selectedItem.id, {
                            width: clamp(Math.round(val), MIN_FURNITURE_CM, MAX_FURNITURE_CM),
                          });
                        }
                      }}
                      className="w-16 text-right font-mono text-sm font-medium text-zinc-900 outline-none"
                    />
                    <span className="font-mono text-xs text-zinc-400">cm</span>
                  </div>
                </label>

                <label className="flex items-center justify-between rounded-xl border border-[#E5E2DA] bg-white px-3 py-2">
                  <span className="text-xs text-zinc-500">Largo</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={MIN_FURNITURE_CM}
                      max={MAX_FURNITURE_CM}
                      value={selectedItem.height}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isNaN(val)) {
                          onUpdateItem(selectedItem.id, {
                            height: clamp(Math.round(val), MIN_FURNITURE_CM, MAX_FURNITURE_CM),
                          });
                        }
                      }}
                      className="w-16 text-right font-mono text-sm font-medium text-zinc-900 outline-none"
                    />
                    <span className="font-mono text-xs text-zinc-400">cm</span>
                  </div>
                </label>
              </div>
            </div>

            {/* Position */}
            <div>
              <span className="mb-1.5 block text-xs font-medium text-zinc-600">
                Posición
              </span>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center justify-between rounded-xl border border-[#E5E2DA] bg-white px-2.5 py-2">
                  <span className="font-mono text-xs text-zinc-400">X</span>
                  <div className="flex items-center gap-0.5">
                    <input
                      type="number"
                      step={10}
                      value={selectedItem.x}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isNaN(val)) {
                          onUpdateItem(selectedItem.id, { x: Math.round(val) });
                        }
                      }}
                      className="w-12 text-right font-mono text-xs font-medium text-zinc-900 outline-none"
                    />
                    <span className="font-mono text-[11px] text-zinc-400">
                      cm
                    </span>
                  </div>
                </label>

                <label className="flex items-center justify-between rounded-xl border border-[#E5E2DA] bg-white px-2.5 py-2">
                  <span className="font-mono text-xs text-zinc-400">Y</span>
                  <div className="flex items-center gap-0.5">
                    <input
                      type="number"
                      step={10}
                      value={selectedItem.y}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!Number.isNaN(val)) {
                          onUpdateItem(selectedItem.id, { y: Math.round(val) });
                        }
                      }}
                      className="w-12 text-right font-mono text-xs font-medium text-zinc-900 outline-none"
                    />
                    <span className="font-mono text-[11px] text-zinc-400">
                      cm
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {/* Rotation */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-600">
                Rotación
              </label>
              <select
                value={selectedItem.rotation}
                onChange={(e) => {
                  const rot = Number(e.target.value) as Rotation;
                  onUpdateItem(selectedItem.id, { rotation: rot });
                }}
                className="w-full rounded-xl border border-[#E5E2DA] bg-white px-3 py-2 font-mono text-sm text-zinc-900 outline-none focus:border-emerald-600"
              >
                <option value={0}>0°</option>
                <option value={90}>90°</option>
                <option value={180}>180°</option>
                <option value={270}>270°</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#DDD8CC] bg-[#FAF9F5] p-4 text-center">
            <p className="text-xs leading-relaxed text-zinc-600">
              Selecciona un mueble del plano para editar sus medidas exactas,
              rotarlo o ver el espacio libre alrededor.
            </p>
          </div>
        )}

        {/* Collision quick list if any */}
        {collisionList.length > 0 && (
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-red-700">
              Alertas activas ({collisionList.length})
            </span>
            <div className="space-y-1.5">
              {collisionList.map(({ item, collision }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectItem(item.id)}
                  className="flex w-full items-start gap-2 rounded-xl border border-red-200 bg-red-50/80 px-2.5 py-2 text-left text-xs text-red-800 transition-colors hover:bg-red-100/70"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{item.label}</div>
                    <div className="text-[11px] text-red-700">
                      {getCollisionMessage(collision)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Space summary card matching prototype */}
      <div className="rounded-2xl border border-[#E5E2DA] bg-[#FAF9F5] p-3.5">
        <h3 className="mb-3 text-xs font-semibold text-zinc-800">
          Resumen del espacio
        </h3>
        <div className="flex items-center gap-3.5">
          <svg
            viewBox="0 0 64 64"
            className="h-16 w-16 shrink-0 -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="#E5E2DA"
              strokeWidth="7"
            />
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke={collisionList.length > 0 ? "#EF4444" : "#10B981"}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={`${freeDash} ${circumference}`}
            />
          </svg>
          <div className="min-w-0">
            <div className="font-mono text-sm font-semibold text-zinc-900">
              {stats.totalAreaM2.toFixed(1)} m² total
            </div>
            <div
              className={`font-mono text-sm font-semibold ${
                collisionList.length > 0 ? "text-red-600" : "text-emerald-700"
              }`}
            >
              {stats.freePercent}% libre
            </div>
            <div className="mt-1 font-mono text-[11px] text-zinc-500">
              Área libre: {stats.freeAreaM2.toFixed(2)} m²
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
