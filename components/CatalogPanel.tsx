"use client";

import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import {
  CATALOG_ITEMS,
  MAX_FURNITURE_CM,
  MIN_FURNITURE_CM,
  clamp,
} from "@/lib/geometry";
import type { CatalogEntry } from "@/lib/types";
import { CatalogThumb } from "./FurnitureArt";

export interface CustomFurnitureDraft {
  label: string;
  width: number;
  height: number;
  color: string;
}

interface CatalogPanelProps {
  activePlacementLabel: string | null;
  onSelectCatalogItem: (entry: CatalogEntry) => void;
  onAddCustomItem: (draft: CustomFurnitureDraft) => void;
  compact?: boolean;
}

const CUSTOM_COLORS = [
  { name: "Arena", value: "#E4D3BA" },
  { name: "Azul", value: "#BDD4E8" },
  { name: "Salvia", value: "#A7C4AA" },
  { name: "Terracota", value: "#F2C6A0" },
  { name: "Lavanda", value: "#D4C8E8" },
];

export function CatalogPanel({
  activePlacementLabel,
  onSelectCatalogItem,
  onAddCustomItem,
  compact = false,
}: CatalogPanelProps) {
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customLabel, setCustomLabel] = useState("Sofá");
  const [customWidth, setCustomWidth] = useState("180");
  const [customHeight, setCustomHeight] = useState("85");
  const [customColor, setCustomColor] = useState(CUSTOM_COLORS[3].value);

  function handleSubmitCustom(e: FormEvent) {
    e.preventDefault();
    const w = clamp(
      Math.round(Number(customWidth) || 100),
      MIN_FURNITURE_CM,
      MAX_FURNITURE_CM,
    );
    const h = clamp(
      Math.round(Number(customHeight) || 60),
      MIN_FURNITURE_CM,
      MAX_FURNITURE_CM,
    );
    onAddCustomItem({
      label: customLabel.trim() || "Mueble a medida",
      width: w,
      height: h,
      color: customColor,
    });
    setShowCustomForm(false);
  }

  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-tight text-zinc-900">
            Muebles
          </h2>
          <span className="text-[11px] text-zinc-500">
            Toca para colocar
          </span>
        </div>

        <div
          className={
            compact
              ? "grid grid-cols-2 gap-2 sm:grid-cols-3"
              : "flex flex-col gap-2"
          }
        >
          {CATALOG_ITEMS.map((entry) => {
            const isPlacing = activePlacementLabel === entry.label;
            return (
              <button
                key={entry.kind}
                type="button"
                onClick={() => onSelectCatalogItem(entry)}
                className={`group flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all ${
                  isPlacing
                    ? "border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20"
                    : "border-[#E5E2DA] bg-white hover:border-zinc-400 hover:bg-[#FAF9F6]"
                }`}
              >
                <CatalogThumb
                  kind={entry.kind}
                  width={entry.width}
                  height={entry.height}
                  color={entry.color}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-zinc-900">
                    {entry.label}
                  </div>
                  <div className="font-mono text-xs text-zinc-500">
                    {entry.kind === "puerta"
                      ? `${entry.width} cm`
                      : `${entry.width} × ${entry.height} cm`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-2">
        {showCustomForm ? (
          <form
            onSubmit={handleSubmitCustom}
            className="rounded-xl border border-[#DDD8CC] bg-[#FAF9F5] p-3 shadow-xs"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-800">
                Nuevo mueble a medida
              </span>
              <button
                type="button"
                onClick={() => setShowCustomForm(false)}
                className="rounded p-0.5 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700"
                aria-label="Cerrar formulario"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-600">
                  Nombre
                </label>
                <input
                  type="text"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  maxLength={28}
                  placeholder="Ej. Cómoda, Sofá"
                  className="w-full rounded-lg border border-[#E2DFD7] bg-white px-2.5 py-1.5 text-xs text-zinc-900 outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-600">
                    Ancho (cm)
                  </label>
                  <input
                    type="number"
                    min={MIN_FURNITURE_CM}
                    max={MAX_FURNITURE_CM}
                    value={customWidth}
                    onChange={(e) => setCustomWidth(e.target.value)}
                    className="w-full rounded-lg border border-[#E2DFD7] bg-white px-2 py-1.5 font-mono text-xs text-zinc-900 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-zinc-600">
                    Largo (cm)
                  </label>
                  <input
                    type="number"
                    min={MIN_FURNITURE_CM}
                    max={MAX_FURNITURE_CM}
                    value={customHeight}
                    onChange={(e) => setCustomHeight(e.target.value)}
                    className="w-full rounded-lg border border-[#E2DFD7] bg-white px-2 py-1.5 font-mono text-xs text-zinc-900 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <span className="mb-1 block text-[11px] font-medium text-zinc-600">
                  Color
                </span>
                <div className="flex items-center gap-1.5">
                  {CUSTOM_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setCustomColor(c.value)}
                      title={c.name}
                      aria-label={c.name}
                      style={{ backgroundColor: c.value }}
                      className={`h-5 w-5 rounded-full border transition-transform ${
                        customColor === c.value
                          ? "scale-110 border-zinc-900 ring-2 ring-emerald-500/30"
                          : "border-zinc-300"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="mt-1 w-full rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700"
              >
                Agregar al plano
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setShowCustomForm(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#DFDCD3] bg-white px-3 py-2.5 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 hover:bg-[#FAF9F6]"
          >
            <Plus className="h-3.5 w-3.5" />
            Mueble a medida
          </button>
        )}
      </div>
    </div>
  );
}
