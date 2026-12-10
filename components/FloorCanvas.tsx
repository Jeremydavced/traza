"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  Copy,
  Maximize2,
  Minus,
  Plus,
  RotateCw,
  Trash2,
} from "lucide-react";
import {
  GRID_STEP_CM,
  clamp,
  getClearanceGuides,
  getCollisionMessage,
  getEffectiveRect,
  getEffectiveSize,
  snapToGrid,
} from "@/lib/geometry";
import type {
  CatalogEntry,
  FurnitureItem,
  ItemCollision,
  RoomPlan,
} from "@/lib/types";
import { FurnitureArt } from "./FurnitureArt";

interface FloorCanvasProps {
  plan: RoomPlan;
  selectedId: string | null;
  collisions: Map<string, ItemCollision>;
  placingItem: CatalogEntry | null;
  onSelectItem: (id: string | null) => void;
  onMoveItem: (id: string, x: number, y: number) => void;
  onPlaceItemAt: (entry: CatalogEntry, x: number, y: number) => void;
  onCancelPlacement: () => void;
  onRotateSelected: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
}

interface DragState {
  itemId: string;
  pointerId: number;
  offsetX: number;
  offsetY: number;
}

const RULER_LEFT = 52;
const RULER_TOP = 46;
const PAD_RIGHT = 32;
const PAD_BOTTOM = 36;

export function FloorCanvas({
  plan,
  selectedId,
  collisions,
  placingItem,
  onSelectItem,
  onMoveItem,
  onPlaceItemAt,
  onCancelPlacement,
  onRotateSelected,
  onDuplicateSelected,
  onDeleteSelected,
}: FloorCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const selectedItem =
    plan.items.find((item) => item.id === selectedId) ?? null;

  const clearanceGuides = selectedItem
    ? getClearanceGuides(selectedItem, plan)
    : [];

  const totalViewWidth = RULER_LEFT + plan.width + PAD_RIGHT;
  const totalViewHeight = RULER_TOP + plan.height + PAD_BOTTOM;

  function clientToRoomCm(clientX: number, clientY: number): {
    x: number;
    y: number;
  } {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const transformed = pt.matrixTransform(ctm.inverse());
    return {
      x: transformed.x - RULER_LEFT,
      y: transformed.y - RULER_TOP,
    };
  }

  function handleCanvasPointerDown(e: ReactPointerEvent<SVGSVGElement>) {
    if (placingItem) {
      const pos = clientToRoomCm(e.clientX, e.clientY);
      const targetX = snapToGrid(pos.x - placingItem.width / 2, GRID_STEP_CM);
      const targetY = snapToGrid(pos.y - placingItem.height / 2, GRID_STEP_CM);
      onPlaceItemAt(placingItem, targetX, targetY);
      return;
    }

    if (e.target === e.currentTarget || (e.target as Element).getAttribute("data-canvas-bg") === "true") {
      onSelectItem(null);
    }
  }

  function handleItemPointerDown(
    e: ReactPointerEvent<SVGGElement>,
    item: FurnitureItem,
  ) {
    if (placingItem) {
      return;
    }

    e.stopPropagation();
    onSelectItem(item.id);

    const pos = clientToRoomCm(e.clientX, e.clientY);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragState({
      itemId: item.id,
      pointerId: e.pointerId,
      offsetX: pos.x - item.x,
      offsetY: pos.y - item.y,
    });
  }

  function handleItemPointerMove(e: ReactPointerEvent<SVGGElement>) {
    if (!dragState || dragState.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const pos = clientToRoomCm(e.clientX, e.clientY);
    const step = e.shiftKey ? 1 : GRID_STEP_CM;
    const nextX = snapToGrid(pos.x - dragState.offsetX, step);
    const nextY = snapToGrid(pos.y - dragState.offsetY, step);

    // Allow slight movement outside room walls so users can intentionally test overflow warnings
    const boundedX = clamp(nextX, -150, plan.width + 150);
    const boundedY = clamp(nextY, -150, plan.height + 150);

    onMoveItem(dragState.itemId, boundedX, boundedY);
  }

  function handleItemPointerUp(e: ReactPointerEvent<SVGGElement>) {
    if (!dragState || dragState.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragState(null);
  }

  // Ruler ticks
  const xTicks: number[] = [];
  for (let x = 0; x <= plan.width; x += 10) xTicks.push(x);

  const yTicks: number[] = [];
  for (let y = 0; y <= plan.height; y += 10) yTicks.push(y);

  // Deduplicated overlap rectangles for clean red highlight rendering
  const overlapRects: Array<{
    key: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }> = [];
  const seenPairs = new Set<string>();
  collisions.forEach((col, itemId) => {
    for (const ov of col.overlaps) {
      const pairKey = [itemId, ov.otherId].sort().join("__");
      if (!seenPairs.has(pairKey)) {
        seenPairs.add(pairKey);
        overlapRects.push({
          key: pairKey,
          ...ov.rect,
        });
      }
    }
  });

  // Compute collision badge items so we render them as crisp selectable HTML over the canvas
  const activeCollisionItem =
    selectedItem && collisions.has(selectedItem.id)
      ? selectedItem
      : plan.items.find((i) => collisions.has(i.id)) ?? null;
  const activeCollision = activeCollisionItem
    ? collisions.get(activeCollisionItem.id) ?? null
    : null;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#F7F6F2]">
      {/* Placement mode helper banner (selectable HTML text) */}
      {placingItem && (
        <div className="absolute top-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full border border-emerald-600/30 bg-emerald-50 px-4 py-1.5 text-xs font-medium text-emerald-900 shadow-sm">
          <span>
            Toca el plano para colocar <strong>{placingItem.label}</strong> (
            {placingItem.width} × {placingItem.height} cm)
          </span>
          <button
            type="button"
            onClick={onCancelPlacement}
            className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            Cancelar
          </button>
        </div>
      )}

      {/* Active collision callout banner (selectable HTML text for Chrome Translate & clarity) */}
      {activeCollisionItem && activeCollision && !placingItem && (
        <div className="absolute top-3 left-1/2 z-20 flex max-w-[92%] -translate-x-1/2 items-center gap-2 rounded-full border border-red-300 bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-md">
          <span className="truncate">
            <strong>{activeCollisionItem.label}:</strong>{" "}
            {getCollisionMessage(activeCollision)}
          </span>
        </div>
      )}

      {/* Scrollable / zoomable SVG viewport */}
      <div className="flex h-full w-full items-center justify-center overflow-auto p-3 pb-20 sm:p-6 sm:pb-24">
        <div
          style={{
            width: `${Math.round(zoom * 100)}%`,
            maxWidth: `${Math.round(680 * zoom)}px`,
            minWidth: "280px",
          }}
          className="transition-[width,max-width] duration-150"
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${totalViewWidth} ${totalViewHeight}`}
            onPointerDown={handleCanvasPointerDown}
            className={`h-auto w-full select-none touch-none ${
              placingItem ? "cursor-crosshair" : "cursor-default"
            }`}
            role="img"
            aria-label={`Plano del cuarto de ${plan.width} por ${plan.height} centímetros`}
          >
            <defs>
              {/* 10cm minor grid */}
              <pattern
                id="traza-grid-10"
                width="10"
                height="10"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 10 0 L 0 0 0 10"
                  fill="none"
                  stroke="#EBE8E0"
                  strokeWidth="0.65"
                />
              </pattern>
              {/* 100cm (1m) major grid */}
              <pattern
                id="traza-grid-100"
                width="100"
                height="100"
                patternUnits="userSpaceOnUse"
              >
                <rect width="100" height="100" fill="url(#traza-grid-10)" />
                <path
                  d="M 100 0 L 0 0 0 100"
                  fill="none"
                  stroke="#D8D3C6"
                  strokeWidth="1.15"
                />
              </pattern>
              {/* Red diagonal hatch for collision zone */}
              <pattern
                id="traza-collision-hatch"
                width="8"
                height="8"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width="8" height="8" fill="rgba(239,68,68,0.18)" />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="8"
                  stroke="#DC2626"
                  strokeWidth="1.4"
                  strokeOpacity="0.5"
                />
              </pattern>
            </defs>

            {/* Transparent hit background */}
            <rect
              x={0}
              y={0}
              width={totalViewWidth}
              height={totalViewHeight}
              fill="transparent"
              data-canvas-bg="true"
            />

            {/* Top ruler title */}
            <text
              x={RULER_LEFT + plan.width / 2}
              y={14}
              textAnchor="middle"
              fill="#3F3F46"
              fontSize="11"
              fontWeight="600"
              fontFamily="var(--font-geist-mono), monospace"
            >
              {plan.width} cm
            </text>

            {/* Top ruler ticks */}
            <g transform={`translate(${RULER_LEFT}, ${RULER_TOP})`}>
              <line
                x1={0}
                y1={-6}
                x2={plan.width}
                y2={-6}
                stroke="#A1A1AA"
                strokeWidth="0.9"
              />
              {xTicks.map((x) => {
                const isMajor = x % 50 === 0;
                return (
                  <g key={`xt-${x}`}>
                    <line
                      x1={x}
                      y1={-6}
                      x2={x}
                      y2={isMajor ? -13 : -9.5}
                      stroke={isMajor ? "#71717A" : "#C4C0B6"}
                      strokeWidth={isMajor ? 1 : 0.7}
                    />
                    {isMajor && (
                      <text
                        x={x}
                        y={-17}
                        textAnchor="middle"
                        fill="#71717A"
                        fontSize="8.5"
                        fontFamily="var(--font-geist-mono), monospace"
                      >
                        {x}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>

            {/* Left ruler title */}
            <text
              x={13}
              y={RULER_TOP + plan.height / 2}
              textAnchor="middle"
              fill="#3F3F46"
              fontSize="11"
              fontWeight="600"
              fontFamily="var(--font-geist-mono), monospace"
              transform={`rotate(-90, 13, ${RULER_TOP + plan.height / 2})`}
            >
              {plan.height} cm
            </text>

            {/* Left ruler ticks */}
            <g transform={`translate(${RULER_LEFT}, ${RULER_TOP})`}>
              <line
                x1={-6}
                y1={0}
                x2={-6}
                y2={plan.height}
                stroke="#A1A1AA"
                strokeWidth="0.9"
              />
              {yTicks.map((y) => {
                const isMajor = y % 50 === 0;
                return (
                  <g key={`yt-${y}`}>
                    <line
                      x1={-6}
                      y1={y}
                      x2={isMajor ? -13 : -9.5}
                      y2={y}
                      stroke={isMajor ? "#71717A" : "#C4C0B6"}
                      strokeWidth={isMajor ? 1 : 0.7}
                    />
                    {isMajor && (
                      <text
                        x={-16}
                        y={y + 3}
                        textAnchor="end"
                        fill="#71717A"
                        fontSize="8.5"
                        fontFamily="var(--font-geist-mono), monospace"
                      >
                        {y}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>

            {/* Room coordinate group (origin 0,0 at top-left corner) */}
            <g transform={`translate(${RULER_LEFT}, ${RULER_TOP})`}>
              {/* Room paper background & grid */}
              <rect
                x={0}
                y={0}
                width={plan.width}
                height={plan.height}
                fill="#FFFFFF"
                data-canvas-bg="true"
              />
              <rect
                x={0}
                y={0}
                width={plan.width}
                height={plan.height}
                fill="url(#traza-grid-100)"
                data-canvas-bg="true"
              />

              {/* Room architectural outer wall */}
              <rect
                x={0}
                y={0}
                width={plan.width}
                height={plan.height}
                fill="none"
                stroke="#3F3F46"
                strokeWidth="2.4"
                pointerEvents="none"
              />

              {/* Clearance guides for selected item */}
              {clearanceGuides.map((g) => {
                const midX = (g.x1 + g.x2) / 2;
                const midY = (g.y1 + g.y2) / 2;
                return (
                  <g key={g.id} pointerEvents="none">
                    <line
                      x1={g.x1}
                      y1={g.y1}
                      x2={g.x2}
                      y2={g.y2}
                      stroke="#059669"
                      strokeWidth="1.2"
                      strokeDasharray="4 3"
                    />
                    <circle cx={g.x1} cy={g.y1} r={2} fill="#059669" />
                    <circle cx={g.x2} cy={g.y2} r={2} fill="#059669" />
                    <rect
                      x={midX - 18}
                      y={midY - 7}
                      width={36}
                      height={14}
                      rx={4}
                      fill="#ECFDF5"
                      stroke="#A7F3D0"
                      strokeWidth="0.9"
                    />
                    <text
                      x={midX}
                      y={midY + 3}
                      textAnchor="middle"
                      fill="#047857"
                      fontSize="8.5"
                      fontWeight="600"
                      fontFamily="var(--font-geist-mono), monospace"
                    >
                      {g.distanceCm} cm
                    </text>
                  </g>
                );
              })}

              {/* Furniture items */}
              {plan.items.map((item) => {
                const isSelected = item.id === selectedId;
                const collision = collisions.get(item.id);
                const hasCollision = Boolean(collision);
                const eff = getEffectiveSize(item);

                // Transform to rotate artwork cleanly inside its effective bounding box (x, y, eff.width, eff.height)
                let innerTransform = "";
                switch (item.rotation) {
                  case 0:
                    innerTransform = "";
                    break;
                  case 90:
                    innerTransform = `translate(${item.height}, 0) rotate(90)`;
                    break;
                  case 180:
                    innerTransform = `translate(${item.width}, ${item.height}) rotate(180)`;
                    break;
                  case 270:
                    innerTransform = `translate(0, ${item.width}) rotate(270)`;
                    break;
                  default: {
                    const _exhaustive: never = item.rotation;
                    innerTransform = _exhaustive;
                  }
                }

                return (
                  <g
                    key={item.id}
                    transform={`translate(${item.x}, ${item.y})`}
                    onPointerDown={(e) => handleItemPointerDown(e, item)}
                    onPointerMove={handleItemPointerMove}
                    onPointerUp={handleItemPointerUp}
                    onPointerCancel={handleItemPointerUp}
                    className={
                      placingItem
                        ? "cursor-crosshair"
                        : dragState?.itemId === item.id
                          ? "cursor-grabbing"
                          : "cursor-grab"
                    }
                  >
                    {/* Selection halo */}
                    {isSelected && (
                      <rect
                        x={-3}
                        y={-3}
                        width={eff.width + 6}
                        height={eff.height + 6}
                        rx={5}
                        fill="none"
                        stroke={hasCollision ? "#DC2626" : "#10B981"}
                        strokeWidth={1.8}
                        strokeDasharray="5 3"
                      />
                    )}

                    {/* Architectural top-down artwork */}
                    <g transform={innerTransform}>
                      <FurnitureArt
                        kind={item.kind}
                        width={item.width}
                        height={item.height}
                        color={item.color}
                        hasCollision={hasCollision}
                        isSelected={isSelected}
                      />
                    </g>

                    {/* Subtle furniture label when big enough */}
                    {eff.width >= 42 && eff.height >= 36 && item.kind !== "puerta" && (
                      <text
                        x={eff.width / 2}
                        y={eff.height / 2 + 3}
                        textAnchor="middle"
                        fill={hasCollision ? "#991B1B" : "#27272A"}
                        fontSize={eff.width < 65 ? "8" : "9.5"}
                        fontWeight="600"
                        pointerEvents="none"
                        style={{
                          paintOrder: "stroke",
                          stroke: "rgba(255,255,255,0.8)",
                          strokeWidth: "2.5px",
                          strokeLinejoin: "round",
                        }}
                      >
                        {item.label}
                      </text>
                    )}

                    {/* Corner resize indicator dots when selected */}
                    {isSelected && (
                      <g pointerEvents="none">
                        <circle
                          cx={0}
                          cy={0}
                          r={3}
                          fill="#FFFFFF"
                          stroke={hasCollision ? "#DC2626" : "#059669"}
                          strokeWidth={1.5}
                        />
                        <circle
                          cx={eff.width}
                          cy={0}
                          r={3}
                          fill="#FFFFFF"
                          stroke={hasCollision ? "#DC2626" : "#059669"}
                          strokeWidth={1.5}
                        />
                        <circle
                          cx={0}
                          cy={eff.height}
                          r={3}
                          fill="#FFFFFF"
                          stroke={hasCollision ? "#DC2626" : "#059669"}
                          strokeWidth={1.5}
                        />
                        <circle
                          cx={eff.width}
                          cy={eff.height}
                          r={3}
                          fill="#FFFFFF"
                          stroke={hasCollision ? "#DC2626" : "#059669"}
                          strokeWidth={1.5}
                        />
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Collision overlap hatched zones */}
              {overlapRects.map((ov) => (
                <rect
                  key={ov.key}
                  x={ov.x}
                  y={ov.y}
                  width={ov.width}
                  height={ov.height}
                  fill="url(#traza-collision-hatch)"
                  stroke="#DC2626"
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                  pointerEvents="none"
                />
              ))}

              {/* Out-of-bounds warning outline */}
              {plan.items.map((item) => {
                const col = collisions.get(item.id);
                if (!col?.outOfBounds) return null;
                const r = getEffectiveRect(item);
                return (
                  <rect
                    key={`oob-${item.id}`}
                    x={r.x}
                    y={r.y}
                    width={r.width}
                    height={r.height}
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth="2"
                    strokeDasharray="5 3"
                    pointerEvents="none"
                  />
                );
              })}
            </g>
          </svg>
        </div>
      </div>

      {/* Floating bottom toolbar matching prototype */}
      <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-2xl border border-[#E2DFD7] bg-white/95 px-2 py-1.5 shadow-md backdrop-blur-xs">
        <button
          type="button"
          onClick={() => setZoom((z) => clamp(Number((z - 0.15).toFixed(2)), 0.6, 1.8))}
          className="rounded-lg p-1.5 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          title="Alejar"
          aria-label="Alejar"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-11 text-center font-mono text-xs font-medium text-zinc-700">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => clamp(Number((z + 0.15).toFixed(2)), 0.6, 1.8))}
          className="rounded-lg p-1.5 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          title="Acercar"
          aria-label="Acercar"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          className="rounded-lg p-1.5 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          title="Restablecer zoom"
          aria-label="Restablecer zoom"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>

        <div className="mx-1 h-4 w-px bg-[#E5E2DA]" />

        <button
          type="button"
          disabled={!selectedItem}
          onClick={onRotateSelected}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Rotar 90°</span>
        </button>
        <button
          type="button"
          disabled={!selectedItem}
          onClick={onDuplicateSelected}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Copy className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Duplicar</span>
        </button>
        <button
          type="button"
          disabled={!selectedItem}
          onClick={onDeleteSelected}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Eliminar</span>
        </button>
      </div>
    </div>
  );
}
