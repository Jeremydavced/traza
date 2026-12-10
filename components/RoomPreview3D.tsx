"use client";

import { useId, useMemo, useRef } from "react";
import { clamp, getEffectiveRect } from "@/lib/geometry";
import type { FurnitureItem, ItemCollision, RoomPlan, Rotation } from "@/lib/types";

type Point = { x: number; y: number };
type Rect = Point & { width: number; height: number };
type Side = "norte" | "sur" | "este" | "oeste";

/** Posición de la cámara: giro alrededor del cuarto y altura de la mirada. */
export interface Camera {
  yaw: number;
  pitch: number;
}

/** Volumen de un mueble: un rectángulo del plano elevado entre dos alturas en cm. */
interface Part {
  rect: Rect;
  from: number;
  to: number;
  fill: string;
}

export const DEFAULT_CAMERA: Camera = { yaw: Math.PI / 4, pitch: Math.PI / 6 };

const MIN_PITCH = 0.2;
const MAX_PITCH = 1.35;
const YAW_PER_PIXEL = 0.009;
const PITCH_PER_PIXEL = 0.006;
const DRAG_THRESHOLD_PX = 4;

const WALL_HEIGHT_CM = 95;
const GRID_STEP_CM = 50;
const WOOD = "#8F6B4A";
const BASE = "#6B5F52";
const MATTRESS = "#F5EFE6";
const PILLOW = "#E7DAC6";
const SCREEN = "#3F3F46";
const FRAME = "#D9CFBC";

export function orbit(camera: Camera, deltaX: number, deltaY: number): Camera {
  return {
    yaw: camera.yaw + deltaX * YAW_PER_PIXEL,
    pitch: clamp(camera.pitch - deltaY * PITCH_PER_PIXEL, MIN_PITCH, MAX_PITCH),
  };
}

export function turnCamera(camera: Camera, radians: number): Camera {
  return { ...camera, yaw: camera.yaw + radians };
}

function corners({ x, y, width, height }: Rect): [Point, Point, Point, Point] {
  return [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ];
}

function spin({ x, y }: Point, yaw: number): Point {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

function extent(points: Point[]): Rect {
  const x = Math.min(...points.map((p) => p.x));
  const y = Math.min(...points.map((p) => p.y));
  return {
    x,
    y,
    width: Math.max(...points.map((p) => p.x)) - x,
    height: Math.max(...points.map((p) => p.y)) - y,
  };
}

/**
 * Proyección axonométrica: primero gira el plano, después inclina la mirada.
 * `depth` crece hacia el observador, así que sirve para pintar de atrás a adelante.
 */
function makeView(camera: Camera, centre: Point) {
  const sinPitch = Math.sin(camera.pitch);
  const cosPitch = Math.cos(camera.pitch);

  function flat(point: Point): Point {
    return spin({ x: point.x - centre.x, y: point.y - centre.y }, camera.yaw);
  }

  function screen(point: Point, z: number): Point {
    const turned = flat(point);
    return { x: turned.x, y: turned.y * sinPitch - z * cosPitch };
  }

  function polygon(vertices: [Point, number][]): string {
    return vertices
      .map(([point, z]) => {
        const p = screen(point, z);
        return `${p.x},${p.y}`;
      })
      .join(" ");
  }

  return {
    screen,
    polygon,
    depth: (point: Point) => flat(point).y,
    normal: (vector: Point) => spin(vector, camera.yaw),
  };
}

type View = ReturnType<typeof makeView>;

function centreOf({ x, y, width, height }: Rect): Point {
  return { x: x + width / 2, y: y + height / 2 };
}

function inset(rect: Rect, amount: number): Rect {
  const value = Math.max(Math.min(amount, Math.min(rect.width, rect.height) / 2 - 1), 0);
  return {
    x: rect.x + value,
    y: rect.y + value,
    width: rect.width - value * 2,
    height: rect.height - value * 2,
  };
}

function facing(side: Side): Side {
  switch (side) {
    case "norte":
      return "sur";
    case "sur":
      return "norte";
    case "este":
      return "oeste";
    case "oeste":
      return "este";
    default: {
      const exhaustive: never = side;
      return exhaustive;
    }
  }
}

/** Lado del mueble que queda contra la pared cuando no está girado. */
function backSide(rotation: Rotation): Side {
  switch (rotation) {
    case 0:
      return "norte";
    case 90:
      return "este";
    case 180:
      return "sur";
    case 270:
      return "oeste";
    default: {
      const exhaustive: never = rotation;
      return exhaustive;
    }
  }
}

function alongX(side: Side): boolean {
  return side === "norte" || side === "sur";
}

/** Franja de `depth` cm pegada a uno de los cuatro lados. */
function band(rect: Rect, side: Side, depth: number): Rect {
  const limit = alongX(side) ? rect.height : rect.width;
  const size = Math.max(Math.min(depth, limit), 1);
  switch (side) {
    case "norte":
      return { ...rect, height: size };
    case "sur":
      return { ...rect, y: rect.y + rect.height - size, height: size };
    case "oeste":
      return { ...rect, width: size };
    case "este":
      return { ...rect, x: rect.x + rect.width - size, width: size };
    default: {
      const exhaustive: never = side;
      return exhaustive;
    }
  }
}

function across(rect: Rect, side: Side): number {
  return alongX(side) ? rect.width : rect.height;
}

/** Trozo medido a lo largo del frente de la franja. */
function slice(rect: Rect, side: Side, start: number, size: number): Rect {
  const limit = across(rect, side);
  const from = Math.max(Math.min(start, limit - 1), 0);
  const length = Math.max(Math.min(size, limit - from), 1);
  return alongX(side)
    ? { ...rect, x: rect.x + from, width: length }
    : { ...rect, y: rect.y + from, height: length };
}

function halves(rect: Rect, side: Side, gap: number): [Rect, Rect] {
  const limit = across(rect, side);
  const size = Math.max((limit - gap) / 2, 1);
  return [slice(rect, side, 0, size), slice(rect, side, limit - size, size)];
}

function centered(rect: Rect, side: Side, fraction: number): Rect {
  const limit = across(rect, side);
  const size = limit * fraction;
  return slice(rect, side, (limit - size) / 2, size);
}

function bedParts(rect: Rect, head: Side, color: string): Part[] {
  const length = across(rect, facing(head));
  const mattress = inset(rect, 4);
  const pillowDepth = Math.min(38, Math.max(length * 0.2, 12));
  const pillowArea = inset(band(mattress, head, pillowDepth), 3);
  const duvet = band(mattress, facing(head), Math.max(length - pillowDepth - 14, 10));
  const parts: Part[] = [
    { rect, from: 0, to: 32, fill: WOOD },
    { rect: mattress, from: 32, to: 48, fill: MATTRESS },
    { rect: band(rect, head, 5), from: 32, to: 78, fill: WOOD },
    { rect: duvet, from: 48, to: 53, fill: color },
  ];

  if (across(mattress, head) >= 90) {
    const [left, right] = halves(pillowArea, head, 8);
    parts.push(
      { rect: left, from: 48, to: 58, fill: PILLOW },
      { rect: right, from: 48, to: 58, fill: PILLOW },
    );
  } else {
    parts.push({ rect: pillowArea, from: 48, to: 58, fill: PILLOW });
  }

  return parts;
}

function deskParts(rect: Rect, back: Side, color: string): Part[] {
  const leg = Math.max(Math.min(8, Math.min(rect.width, rect.height) / 3), 2);
  const legs: Rect[] = [
    { x: rect.x + 1, y: rect.y + 1, width: leg, height: leg },
    { x: rect.x + rect.width - leg - 1, y: rect.y + 1, width: leg, height: leg },
    { x: rect.x + 1, y: rect.y + rect.height - leg - 1, width: leg, height: leg },
    {
      x: rect.x + rect.width - leg - 1,
      y: rect.y + rect.height - leg - 1,
      width: leg,
      height: leg,
    },
  ];
  const screen = centered(inset(band(rect, back, 9), 2), back, 0.5);

  return [
    ...legs.map((rectangle) => ({ rect: rectangle, from: 0, to: 70, fill: BASE })),
    { rect, from: 70, to: 75, fill: color },
    { rect: screen, from: 75, to: 106, fill: SCREEN },
  ];
}

function wardrobeParts(rect: Rect, back: Side, color: string): Part[] {
  const front = facing(back);
  const doorArea = inset(band(rect, front, 5), 2);
  const [left, right] = halves(doorArea, front, 3);
  const reach = across(doorArea, front);
  const handles = band(doorArea, front, 2);

  return [
    { rect: inset(rect, 1), from: 0, to: 8, fill: BASE },
    { rect, from: 8, to: 195, fill: color },
    { rect: left, from: 12, to: 188, fill: color },
    { rect: right, from: 12, to: 188, fill: color },
    { rect: slice(handles, front, reach / 2 - 10, 4), from: 96, to: 112, fill: SCREEN },
    { rect: slice(handles, front, reach / 2 + 6, 4), from: 96, to: 112, fill: SCREEN },
  ];
}

function nightstandParts(rect: Rect, back: Side, color: string): Part[] {
  const front = facing(back);
  const drawer = inset(band(rect, front, 3), 3);

  return [
    { rect: inset(rect, 2), from: 0, to: 8, fill: BASE },
    { rect, from: 8, to: 46, fill: color },
    { rect: drawer, from: 14, to: 38, fill: color },
    { rect, from: 46, to: 52, fill: color },
  ];
}

function doorParts(rect: Rect): Part[] {
  const side: Side = rect.width >= rect.height ? "norte" : "oeste";
  const reach = across(rect, side);
  const post = Math.max(Math.min(8, reach / 5), 2);

  return [
    { rect, from: 0, to: 3, fill: FRAME },
    { rect: slice(rect, side, 0, post), from: 0, to: 100, fill: FRAME },
    { rect: slice(rect, side, reach - post, post), from: 0, to: 100, fill: FRAME },
  ];
}

function buildParts(item: FurnitureItem, rect: Rect, color: string): Part[] {
  const back = backSide(item.rotation);
  switch (item.kind) {
    case "cama":
      return bedParts(rect, back, color);
    case "escritorio":
      return deskParts(rect, back, color);
    case "armario":
      return wardrobeParts(rect, back, color);
    case "velador":
      return nightstandParts(rect, back, color);
    case "puerta":
      return doorParts(rect);
    case "personalizado":
      return [
        { rect, from: 0, to: 56, fill: color },
        { rect: inset(rect, 2), from: 56, to: 62, fill: color },
      ];
    default: {
      const exhaustive: never = item.kind;
      return exhaustive;
    }
  }
}

interface Box {
  sides: { points: string; darkness: number; depth: number }[];
  top: string;
  fill: string;
  from: number;
  depth: number;
}

/** Caras visibles de un volumen, ya proyectadas y ordenadas de atrás hacia adelante. */
function buildBox(part: Part, view: View): Box {
  const [a, b, c, d] = corners(part.rect);
  const edges: [Point, Point, Point][] = [
    [a, b, { x: 0, y: -1 }],
    [b, c, { x: 1, y: 0 }],
    [c, d, { x: 0, y: 1 }],
    [d, a, { x: -1, y: 0 }],
  ];

  const sides = edges
    .map(([start, end, outward]) => ({ start, end, normal: view.normal(outward) }))
    .filter(({ normal }) => normal.y > 0.001)
    .map(({ start, end, normal }) => ({
      points: view.polygon([
        [start, part.from],
        [end, part.from],
        [end, part.to],
        [start, part.to],
      ]),
      darkness: clamp(0.2 - normal.x * 0.14, 0.04, 0.36),
      depth: (view.depth(start) + view.depth(end)) / 2,
    }))
    .sort((one, other) => one.depth - other.depth);

  return {
    sides,
    top: view.polygon(corners(part.rect).map((point) => [point, part.to])),
    fill: part.fill,
    from: part.from,
    depth: view.depth(centreOf(part.rect)),
  };
}

function safeColor(color: string): string {
  return /^#[\da-f]{6}$/i.test(color) ? color : "#DBCFBD";
}

interface Props {
  plan: RoomPlan;
  camera: Camera;
  selectedId: string | null;
  collisions: Map<string, ItemCollision>;
  onSelectItem: (id: string | null) => void;
  onOrbit: (update: (current: Camera) => Camera) => void;
}

export function RoomPreview3D({
  plan,
  camera,
  selectedId,
  collisions,
  onSelectItem,
  onOrbit,
}: Props) {
  const title = useId();
  const label = useId();
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const orbited = useRef(false);

  const model = useMemo(() => {
    const room: Rect = { x: 0, y: 0, width: plan.width, height: plan.height };
    const view = makeView(camera, centreOf(room));
    const [a, b, c, d] = corners(room);

    const walls = [
      { start: a, end: b, outward: { x: 0, y: -1 } },
      { start: b, end: c, outward: { x: 1, y: 0 } },
      { start: c, end: d, outward: { x: 0, y: 1 } },
      { start: d, end: a, outward: { x: -1, y: 0 } },
    ]
      .filter(({ outward }) => view.normal(outward).y <= 0)
      .map(({ start, end, outward }) => ({
        points: view.polygon([
          [start, 0],
          [end, 0],
          [end, WALL_HEIGHT_CM],
          [start, WALL_HEIGHT_CM],
        ]),
        light: view.normal(outward).x > 0,
      }));

    const grid: string[] = [];
    for (let x = GRID_STEP_CM; x < plan.width; x += GRID_STEP_CM) {
      grid.push(
        view.polygon([
          [{ x, y: 0 }, 0],
          [{ x, y: plan.height }, 0],
        ]),
      );
    }
    for (let y = GRID_STEP_CM; y < plan.height; y += GRID_STEP_CM) {
      grid.push(
        view.polygon([
          [{ x: 0, y }, 0],
          [{ x: plan.width, y }, 0],
        ]),
      );
    }

    const furniture = plan.items
      .map((item) => {
        const rect = getEffectiveRect(item);
        const parts = buildParts(item, rect, safeColor(item.color));
        const boxes = parts
          .map((part) => buildBox(part, view))
          .sort((one, other) => one.from - other.from || one.depth - other.depth);
        return { item, parts, boxes, depth: view.depth(centreOf(rect)) };
      })
      .sort((one, other) => one.depth - other.depth);

    const points = corners(room).flatMap((point) => [
      view.screen(point, 0),
      view.screen(point, WALL_HEIGHT_CM),
    ]);
    for (const { parts } of furniture) {
      for (const part of parts) {
        for (const point of corners(part.rect)) {
          points.push(view.screen(point, part.from), view.screen(point, part.to));
        }
      }
    }

    const frame = extent(points);
    const padding = Math.max(20, Math.max(frame.width, frame.height) * 0.05);
    return {
      floor: view.polygon(corners(room).map((point) => [point, 0])),
      walls,
      grid,
      furniture,
      box: `${frame.x - padding} ${frame.y - padding} ${frame.width + padding * 2} ${
        frame.height + padding * 2
      }`,
    };
  }, [plan, camera]);

  function startDrag(event: React.PointerEvent<SVGSVGElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    drag.current = { x: event.clientX, y: event.clientY, moved: false };
    orbited.current = false;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Sin captura el giro sigue funcionando mientras el dedo o el mouse no salgan del dibujo.
    }
  }

  function continueDrag(event: React.PointerEvent<SVGSVGElement>) {
    const state = drag.current;
    if (!state) return;
    const deltaX = event.clientX - state.x;
    const deltaY = event.clientY - state.y;
    if (!state.moved && Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD_PX) return;
    state.moved = true;
    state.x = event.clientX;
    state.y = event.clientY;
    onOrbit((current) => orbit(current, deltaX, deltaY));
  }

  function endDrag(event: React.PointerEvent<SVGSVGElement>) {
    if (drag.current?.moved) orbited.current = true;
    drag.current = null;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // El puntero ya se liberó solo.
    }
  }

  function select(id: string | null) {
    if (orbited.current) {
      orbited.current = false;
      return;
    }
    onSelectItem(id);
  }

  function handleKeyDown(event: React.KeyboardEvent<SVGSVGElement>) {
    const step = 28;
    if (event.key === "ArrowLeft") onOrbit((current) => orbit(current, -step, 0));
    else if (event.key === "ArrowRight") onOrbit((current) => orbit(current, step, 0));
    else if (event.key === "ArrowUp") onOrbit((current) => orbit(current, 0, -step));
    else if (event.key === "ArrowDown") onOrbit((current) => orbit(current, 0, step));
    else return;
    event.preventDefault();
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg bg-[#F7F6F2]">
      <div className="px-3 pt-3 sm:px-4">
        <h3 id={title} className="text-sm font-semibold text-zinc-900">
          Vista 3D del cuarto
        </h3>
        <p id={label} className="text-xs text-zinc-600">
          {plan.width} × {plan.height} cm · Arrastra con el mouse o desliza con el dedo para girar
          la vista. Formas y alturas aproximadas.
        </p>
      </div>
      <svg
        role="group"
        tabIndex={0}
        aria-labelledby={title}
        aria-describedby={label}
        viewBox={model.box}
        onPointerDown={startDrag}
        onPointerMove={continueDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={handleKeyDown}
        className="min-h-0 w-full flex-1 cursor-grab touch-none select-none outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 active:cursor-grabbing"
      >
        <g stroke="#B8AB97" strokeLinejoin="round" strokeWidth="1.2" pointerEvents="none">
          {model.walls.map((wall, index) => (
            <polygon
              key={index}
              points={wall.points}
              fill={wall.light ? "#F2ECDF" : "#EAE2D3"}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </g>
        <polygon
          points={model.floor}
          fill="#FFFCF4"
          stroke="#B7ADA0"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
          onClick={() => select(null)}
        />
        <g stroke="#E3DBC9" strokeWidth="0.65" pointerEvents="none">
          {model.grid.map((line, index) => (
            <polyline key={index} points={line} fill="none" vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        {model.furniture.map(({ item, boxes }) => {
          const collision = collisions.get(item.id);
          const warning = collision?.outOfBounds
            ? "fuera del cuarto"
            : collision?.overlaps.length
              ? "se superpone"
              : null;
          const active = selectedId === item.id;
          const stroke = warning ? "#B91C1C" : active ? "#047857" : "#655D52";
          const name = warning ? `${item.label}: ${warning}` : item.label;
          const transparent = item.kind === "puerta";

          return (
            <g
              key={item.id}
              role="button"
              tabIndex={0}
              aria-label={name}
              aria-pressed={active}
              onClick={() => select(item.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelectItem(item.id);
                }
              }}
              className="cursor-pointer outline-none focus-visible:drop-shadow-[0_0_3px_#047857]"
              stroke={stroke}
              strokeWidth={active || warning ? 2 : 1}
              strokeLinejoin="round"
              fillOpacity={transparent ? 0.55 : 1}
            >
              <title>{name}</title>
              {boxes.map((box, index) => {
                const fill = warning ? "#FECACA" : box.fill;
                return (
                  <g key={index}>
                    {box.sides.map((side, sideIndex) => (
                      <g key={sideIndex}>
                        <polygon
                          points={side.points}
                          fill={fill}
                          vectorEffect="non-scaling-stroke"
                        />
                        <polygon
                          points={side.points}
                          fill="black"
                          fillOpacity={transparent ? side.darkness / 2 : side.darkness}
                          stroke="none"
                        />
                      </g>
                    ))}
                    <polygon
                      points={box.top}
                      fill={fill}
                      strokeDasharray={warning || transparent ? "4 2" : undefined}
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
