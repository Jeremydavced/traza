import { useId, useMemo } from "react";
import { getEffectiveRect } from "@/lib/geometry";
import type { FurnitureItem, ItemCollision, RoomPlan, Rotation } from "@/lib/types";

type Point = { x: number; y: number };
type Rect = Point & { width: number; height: number };
const heights: Record<FurnitureItem["kind"], number> = {
  cama: 48, escritorio: 75, armario: 195, velador: 52, puerta: 0, personalizado: 62,
};

function corners({ x, y, width, height }: Rect): [Point, Point, Point, Point] {
  return [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }];
}

function turn({ x, y }: Point, angle: Rotation): Point {
  if (angle === 90) return { x: -y, y: x };
  if (angle === 180) return { x: -x, y: -y };
  if (angle === 270) return { x: y, y: -x };
  return { x, y };
}

function extent(points: Point[]): Rect {
  const x = Math.min(...points.map((p) => p.x));
  const y = Math.min(...points.map((p) => p.y));
  return { x, y, width: Math.max(...points.map((p) => p.x)) - x, height: Math.max(...points.map((p) => p.y)) - y };
}

function project({ x, y }: Point, z = 0): Point {
  return { x: (x - y) * 0.866, y: (x + y) * 0.5 - z };
}

function face(points: [Point, number][]): string {
  return points.map(([p, z]) => { const q = project(p, z); return `${q.x},${q.y}`; }).join(" ");
}

function surface(p: Point[], z: number) {
  return face(p.map((point) => [point, z]));
}

function side(a: Point, b: Point, z: number) {
  return face([[a, 0], [b, 0], [b, z], [a, z]]);
}

interface Props {
  plan: RoomPlan;
  angle: Rotation;
  selectedId: string | null;
  collisions: Map<string, ItemCollision>;
  onSelectItem: (id: string | null) => void;
}

export function RoomPreview3D({ plan, angle, selectedId, collisions, onSelectItem }: Props) {
  const title = useId();
  const label = useId();
  const model = useMemo(() => {
    const room = extent(corners({ x: 0, y: 0, width: plan.width, height: plan.height }).map((p) => turn(p, angle)));
    const floor = corners(room);
    const wallHeight = 95;
    const grid: [Point, Point][] = [];
    for (let x = 50; x < plan.width; x += 50) grid.push([turn({ x, y: 0 }, angle), turn({ x, y: plan.height }, angle)]);
    for (let y = 50; y < plan.height; y += 50) grid.push([turn({ x: 0, y }, angle), turn({ x: plan.width, y }, angle)]);
    const furniture = plan.items.map((item) => {
      const rect = extent(corners(getEffectiveRect(item)).map((p) => turn(p, angle)));
      const p = corners(rect);
      return { item, p, height: heights[item.kind], depth: rect.x + rect.y + (rect.width + rect.height) / 2 };
    }).sort((a, b) => a.depth - b.depth);
    const points = floor.flatMap((p) => [project(p), project(p, wallHeight)]);
    for (const { p, height } of furniture) {
      for (const q of p) points.push(project(q), project(q, height));
    }
    const frame = extent(points);
    const padding = Math.max(24, Math.max(frame.width, frame.height) * 0.055);
    return { floor, wallHeight, grid, furniture, box: `${frame.x - padding} ${frame.y - padding} ${frame.width + padding * 2} ${frame.height + padding * 2}` };
  }, [plan, angle]);
  const [a, b, c, d] = model.floor;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg bg-[#F7F6F2]">
      <div className="px-3 pt-3 sm:px-4">
        <h3 id={title} className="text-sm font-semibold text-zinc-900">Vista 3D del cuarto</h3>
        <p id={label} className="text-xs text-zinc-600">
          {plan.width} × {plan.height} cm · Alturas de muebles aproximadas. Coloca y arrastra muebles en 2D.
        </p>
      </div>
      <svg
        role="group"
        aria-labelledby={title}
        aria-describedby={label}
        viewBox={model.box}
        className="min-h-0 w-full flex-1"
      >
        <polygon points={surface(model.floor, 0)} fill="#FFFCF4" stroke="#B7ADA0" strokeWidth="1.5" vectorEffect="non-scaling-stroke" onClick={() => onSelectItem(null)} />
        <g stroke="#E3DBC9" strokeWidth="0.65" pointerEvents="none">
          {model.grid.map(([start, end], index) => {
            const p = project(start);
            const q = project(end);
            return <line key={index} x1={p.x} y1={p.y} x2={q.x} y2={q.y} vectorEffect="non-scaling-stroke" />;
          })}
        </g>
        <g stroke="#B8AB97" strokeLinejoin="round" strokeWidth="1.2" pointerEvents="none">
          <polygon points={side(a, b, model.wallHeight)} fill="#EAE2D3" vectorEffect="non-scaling-stroke" />
          <polygon points={side(a, d, model.wallHeight)} fill="#F2ECDF" vectorEffect="non-scaling-stroke" />
          <polyline points={surface([b, c, d], 0)} fill="none" vectorEffect="non-scaling-stroke" />
        </g>
        {model.furniture.map(({ item, p, height }) => {
          const collision = collisions.get(item.id);
          const warning = collision?.outOfBounds ? "fuera del cuarto" : collision?.overlaps.length ? "se superpone" : null;
          const active = selectedId === item.id;
          const stroke = warning ? "#B91C1C" : active ? "#047857" : "#655D52";
          const color = /^#[\da-f]{6}$/i.test(item.color) ? item.color : "#DBCFBD";
          const name = warning ? `${item.label}: ${warning}` : item.label;
          return (
            <g key={item.id} role="button" tabIndex={0} aria-label={name} aria-pressed={active}
              onClick={() => onSelectItem(item.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelectItem(item.id);
                }
              }}
              className="cursor-pointer outline-none focus-visible:drop-shadow-[0_0_3px_#047857]"
              stroke={stroke} strokeWidth={active || warning ? 2.5 : 1} strokeLinejoin="round"
            >
              <title>{name}</title>
              {height > 0 && <>
                <polygon points={side(p[1], p[2], height)} fill={color} vectorEffect="non-scaling-stroke" />
                <polygon points={side(p[1], p[2], height)} fill="black" fillOpacity=".16" stroke="none" />
                <polygon points={side(p[3], p[2], height)} fill={color} vectorEffect="non-scaling-stroke" />
                <polygon points={side(p[3], p[2], height)} fill="black" fillOpacity=".28" stroke="none" />
              </>}
              <polygon points={surface(p, height)} fill={color}
                fillOpacity={item.kind === "puerta" ? 0.4 : 1}
                strokeDasharray={warning || item.kind === "puerta" ? "4 2" : undefined}
                vectorEffect="non-scaling-stroke" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
