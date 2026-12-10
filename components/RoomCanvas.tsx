"use client";

import { useRef, useState } from "react";
import { FurnitureArt } from "./FurnitureArt";
import {
  GRID_STEP_CM,
  getClearanceGuides,
  getEffectiveRect,
  snapToGrid,
} from "@/lib/geometry";
import type { FurnitureItem, ItemCollision, Rotation, RoomPlan } from "@/lib/types";

const MARGIN_CM = 48;

interface RoomCanvasProps {
  plan: RoomPlan;
  collisions: Map<string, ItemCollision>;
  selectedId: string | null;
  isPlacing: boolean;
  onSelect: (id: string | null) => void;
  onMoveItem: (id: string, x: number, y: number) => void;
  onPlaceAt: (x: number, y: number) => void;
}

/**
 * Places the art box, which is always drawn unrotated from (0,0) to (width,height),
 * so that its rotated bounding box starts at the item's x,y.
 */
function artTransform(item: FurnitureItem): string {
  const rotation: Rotation = item.rotation;
  switch (rotation) {
    case 0:
      return `translate(${item.x}, ${item.y})`;
    case 90:
      return `translate(${item.x + item.height}, ${item.y}) rotate(90)`;
    case 180:
      return `translate(${item.x + item.width}, ${item.y + item.height}) rotate(180)`;
    case 270:
      return `translate(${item.x}, ${item.y + item.width}) rotate(270)`;
    default: {
      const _exhaustive: never = rotation;
      return _exhaustive;
    }
  }
}

export function RoomCanvas({
  plan,
  collisions,
  selectedId,
  isPlacing,
  onSelect,
  onMoveItem,
  onPlaceAt,
}: RoomCanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | null>(null);

  const selectedItem = plan.items.find((item) => item.id === selectedId) ?? null;
  const guides = selectedItem ? getClearanceGuides(selectedItem, plan) : [];

  function toRoomPoint(event: { clientX: number; clientY: number }) {
    const svg = svgRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return { x: 0, y: 0 };
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: point.x, y: point.y };
  }

  function handleItemPointerDown(event: React.PointerEvent, item: FurnitureItem) {
    event.stopPropagation();
    onSelect(item.id);
    const point = toRoomPoint(event);
    setDrag({ id: item.id, dx: point.x - item.x, dy: point.y - item.y });
    svgRef.current?.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent) {
    if (!drag) return;
    const point = toRoomPoint(event);
    onMoveItem(drag.id, snapToGrid(point.x - drag.dx), snapToGrid(point.y - drag.dy));
  }

  function handlePointerUp(event: React.PointerEvent) {
    if (!drag) return;
    svgRef.current?.releasePointerCapture(event.pointerId);
    setDrag(null);
  }

  function handleBackgroundPointerDown(event: React.PointerEvent) {
    if (isPlacing) {
      const point = toRoomPoint(event);
      onPlaceAt(point.x, point.y);
      return;
    }
    onSelect(null);
  }

  return (
    <svg
      ref={svgRef}
      viewBox={`${-MARGIN_CM} ${-MARGIN_CM} ${plan.width + MARGIN_CM * 2} ${
        plan.height + MARGIN_CM * 2
      }`}
      preserveAspectRatio="xMidYMid meet"
      className={`h-full w-full touch-none select-none ${isPlacing ? "cursor-copy" : ""}`}
      onPointerDown={handleBackgroundPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <defs>
        <pattern
          id="grid-cm"
          width={GRID_STEP_CM}
          height={GRID_STEP_CM}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M ${GRID_STEP_CM} 0 L 0 0 0 ${GRID_STEP_CM}`}
            fill="none"
            stroke="#DCD7C9"
            strokeWidth="0.7"
          />
        </pattern>
        <pattern id="grid-meter" width="100" height="100" patternUnits="userSpaceOnUse">
          <rect width="100" height="100" fill="url(#grid-cm)" />
          <path d="M 100 0 L 0 0 0 100" fill="none" stroke="#BDB6A4" strokeWidth="1.3" />
        </pattern>
      </defs>

      <rect
        x={0}
        y={0}
        width={plan.width}
        height={plan.height}
        fill="#FFFDF8"
        stroke="#3F3A31"
        strokeWidth={3}
      />
      <rect x={0} y={0} width={plan.width} height={plan.height} fill="url(#grid-meter)" />

      <g fill="#6B6559" fontSize={20} fontFamily="system-ui, sans-serif">
        <text x={plan.width / 2} y={-16} textAnchor="middle">
          {plan.width} cm
        </text>
        <text
          x={-18}
          y={plan.height / 2}
          textAnchor="middle"
          transform={`rotate(-90 ${-18} ${plan.height / 2})`}
        >
          {plan.height} cm
        </text>
      </g>

      {plan.items.map((item) => {
        const rect = getEffectiveRect(item);
        const collision = collisions.get(item.id);
        const isSelected = selectedId === item.id;

        return (
          <g
            key={item.id}
            onPointerDown={(event) => handleItemPointerDown(event, item)}
            className="cursor-move"
          >
            <g transform={artTransform(item)}>
              <FurnitureArt
                kind={item.kind}
                width={item.width}
                height={item.height}
                color={item.color}
                hasCollision={Boolean(collision)}
                isSelected={isSelected}
              />
            </g>

            {isSelected && (
              <rect
                x={rect.x - 3}
                y={rect.y - 3}
                width={rect.width + 6}
                height={rect.height + 6}
                fill="none"
                stroke="#059669"
                strokeWidth={1.6}
                strokeDasharray="7 5"
                className="pointer-events-none"
              />
            )}

            <text
              x={rect.x + rect.width / 2}
              y={rect.bottom + 16}
              textAnchor="middle"
              fontSize={15}
              fill={collision ? "#B91C1C" : "#6B6559"}
              fontFamily="system-ui, sans-serif"
              className="pointer-events-none"
            >
              {item.label}
            </text>
          </g>
        );
      })}

      {guides.map((guide) => (
        <g key={guide.id} className="pointer-events-none">
          <line
            x1={guide.x1}
            y1={guide.y1}
            x2={guide.x2}
            y2={guide.y2}
            stroke="#059669"
            strokeWidth={1.4}
            strokeDasharray="6 4"
          />
          <text
            x={(guide.x1 + guide.x2) / 2}
            y={(guide.y1 + guide.y2) / 2 - 5}
            textAnchor="middle"
            fontSize={15}
            fill="#047857"
            fontFamily="system-ui, sans-serif"
          >
            {guide.distanceCm} cm
          </text>
        </g>
      ))}
    </svg>
  );
}
