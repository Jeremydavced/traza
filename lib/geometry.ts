import type {
  CatalogEntry,
  ClearanceGuide,
  FurnitureItem,
  ItemCollision,
  OutOfBoundsDetail,
  OverlapDetail,
  RoomPlan,
  RoomStats,
  Rotation,
} from "./types";

export const GRID_STEP_CM = 10;
export const MIN_ROOM_CM = 120;
export const MAX_ROOM_CM = 1200;
export const MIN_FURNITURE_CM = 20;
export const MAX_FURNITURE_CM = 600;

export const CATALOG_ITEMS: CatalogEntry[] = [
  {
    kind: "cama",
    label: "Cama",
    width: 140,
    height: 190,
    color: "#E4D3BA",
  },
  {
    kind: "escritorio",
    label: "Escritorio",
    width: 120,
    height: 60,
    color: "#BDD4E8",
  },
  {
    kind: "armario",
    label: "Armario",
    width: 150,
    height: 60,
    color: "#A7C4AA",
  },
  {
    kind: "velador",
    label: "Velador",
    width: 45,
    height: 45,
    color: "#E8D5BC",
  },
  {
    kind: "puerta",
    label: "Puerta",
    width: 90,
    height: 90,
    color: "#D8D3C8",
  },
];

export const DEFAULT_PLAN: RoomPlan = {
  name: "Mi cuarto",
  width: 300,
  height: 400,
  items: [
    {
      id: "armario-inicial",
      kind: "armario",
      label: "Armario",
      x: 30,
      y: 10,
      width: 150,
      height: 60,
      rotation: 0,
      color: "#A7C4AA",
    },
    {
      id: "cama-inicial",
      kind: "cama",
      label: "Cama",
      x: 20,
      y: 110,
      width: 140,
      height: 190,
      rotation: 0,
      color: "#E4D3BA",
    },
    {
      id: "escritorio-inicial",
      kind: "escritorio",
      label: "Escritorio",
      x: 180,
      y: 130,
      width: 120,
      height: 60,
      rotation: 90,
      color: "#BDD4E8",
    },
    {
      id: "puerta-inicial",
      kind: "puerta",
      label: "Puerta",
      x: 10,
      y: 310,
      width: 90,
      height: 90,
      rotation: 0,
      color: "#D8D3C8",
    },
  ],
};

export function snapToGrid(value: number, step = GRID_STEP_CM): number {
  return Math.round(value / step) * step;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function nextRotation(current: Rotation): Rotation {
  switch (current) {
    case 0:
      return 90;
    case 90:
      return 180;
    case 180:
      return 270;
    case 270:
      return 0;
    default: {
      const _exhaustive: never = current;
      return _exhaustive;
    }
  }
}

export function getEffectiveSize(item: Pick<FurnitureItem, "width" | "height" | "rotation">): {
  width: number;
  height: number;
} {
  if (item.rotation === 90 || item.rotation === 270) {
    return { width: item.height, height: item.width };
  }
  return { width: item.width, height: item.height };
}

export function getEffectiveRect(item: FurnitureItem): {
  x: number;
  y: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
} {
  const { width, height } = getEffectiveSize(item);
  return {
    x: item.x,
    y: item.y,
    width,
    height,
    right: item.x + width,
    bottom: item.y + height,
  };
}

export function analyzeCollisions(plan: RoomPlan): Map<string, ItemCollision> {
  const result = new Map<string, ItemCollision>();
  const rects = plan.items.map((item) => ({
    item,
    rect: getEffectiveRect(item),
  }));

  for (const { item, rect } of rects) {
    const left = rect.x < 0 ? Math.abs(rect.x) : 0;
    const top = rect.y < 0 ? Math.abs(rect.y) : 0;
    const right = rect.right > plan.width ? rect.right - plan.width : 0;
    const bottom = rect.bottom > plan.height ? rect.bottom - plan.height : 0;
    const maxOverflow = Math.round(Math.max(left, top, right, bottom));

    const outOfBounds: OutOfBoundsDetail | null =
      maxOverflow > 0
        ? {
            left: Math.round(left),
            top: Math.round(top),
            right: Math.round(right),
            bottom: Math.round(bottom),
            maxOverflow,
          }
        : null;

    const overlaps: OverlapDetail[] = [];

    for (const other of rects) {
      if (other.item.id === item.id) continue;

      const ox1 = Math.max(rect.x, other.rect.x);
      const oy1 = Math.max(rect.y, other.rect.y);
      const ox2 = Math.min(rect.right, other.rect.right);
      const oy2 = Math.min(rect.bottom, other.rect.bottom);

      const ow = ox2 - ox1;
      const oh = oy2 - oy1;

      // Touching borders (ow === 0 or oh === 0) is NOT a collision.
      if (ow > 0 && oh > 0) {
        overlaps.push({
          otherId: other.item.id,
          otherLabel: other.item.label,
          overlapCm: Math.round(Math.min(ow, oh)),
          rect: {
            x: ox1,
            y: oy1,
            width: ow,
            height: oh,
          },
        });
      }
    }

    if (outOfBounds || overlaps.length > 0) {
      result.set(item.id, {
        itemId: item.id,
        outOfBounds,
        overlaps,
      });
    }
  }

  return result;
}

export function getCollisionMessage(collision: ItemCollision): string {
  const parts: string[] = [];
  if (collision.overlaps.length > 0) {
    const first = collision.overlaps[0];
    parts.push(`Choca con ${first.otherLabel} · -${first.overlapCm} cm`);
  }
  if (collision.outOfBounds) {
    parts.push(`Sobresale ${collision.outOfBounds.maxOverflow} cm`);
  }
  return parts.join(" · ");
}

export function getClearanceGuides(
  selected: FurnitureItem,
  plan: RoomPlan,
): ClearanceGuide[] {
  const rect = getEffectiveRect(selected);
  const guides: ClearanceGuide[] = [];
  const otherRects = plan.items
    .filter((i) => i.id !== selected.id)
    .map((i) => getEffectiveRect(i));

  // Nearest clearance to the left
  if (rect.x > 0) {
    let minX = 0;
    for (const o of otherRects) {
      const verticalOverlap = o.bottom > rect.y && o.y < rect.bottom;
      if (verticalOverlap && o.right <= rect.x) {
        minX = Math.max(minX, o.right);
      }
    }
    const dist = Math.round(rect.x - minX);
    if (dist >= 10) {
      const midY = clamp(rect.y + rect.height / 2, 10, plan.height - 10);
      guides.push({
        id: "left",
        x1: minX,
        y1: midY,
        x2: rect.x,
        y2: midY,
        distanceCm: dist,
        orientation: "horizontal",
      });
    }
  }

  // Nearest clearance to the right
  if (rect.right < plan.width) {
    let maxX = plan.width;
    for (const o of otherRects) {
      const verticalOverlap = o.bottom > rect.y && o.y < rect.bottom;
      if (verticalOverlap && o.x >= rect.right) {
        maxX = Math.min(maxX, o.x);
      }
    }
    const dist = Math.round(maxX - rect.right);
    if (dist >= 10) {
      const midY = clamp(rect.y + rect.height / 2, 10, plan.height - 10);
      guides.push({
        id: "right",
        x1: rect.right,
        y1: midY,
        x2: maxX,
        y2: midY,
        distanceCm: dist,
        orientation: "horizontal",
      });
    }
  }

  // Nearest clearance above
  if (rect.y > 0) {
    let minY = 0;
    for (const o of otherRects) {
      const horizontalOverlap = o.right > rect.x && o.x < rect.right;
      if (horizontalOverlap && o.bottom <= rect.y) {
        minY = Math.max(minY, o.bottom);
      }
    }
    const dist = Math.round(rect.y - minY);
    if (dist >= 10) {
      const midX = clamp(rect.x + rect.width / 2, 10, plan.width - 10);
      guides.push({
        id: "top",
        x1: midX,
        y1: minY,
        x2: midX,
        y2: rect.y,
        distanceCm: dist,
        orientation: "vertical",
      });
    }
  }

  // Nearest clearance below
  if (rect.bottom < plan.height) {
    let maxY = plan.height;
    for (const o of otherRects) {
      const horizontalOverlap = o.right > rect.x && o.x < rect.right;
      if (horizontalOverlap && o.y >= rect.bottom) {
        maxY = Math.min(maxY, o.y);
      }
    }
    const dist = Math.round(maxY - rect.bottom);
    if (dist >= 10) {
      const midX = clamp(rect.x + rect.width / 2, 10, plan.width - 10);
      guides.push({
        id: "bottom",
        x1: midX,
        y1: rect.bottom,
        x2: midX,
        y2: maxY,
        distanceCm: dist,
        orientation: "vertical",
      });
    }
  }

  return guides;
}

export function calculateRoomStats(plan: RoomPlan): RoomStats {
  const totalCm2 = Math.max(plan.width * plan.height, 1);

  // Sum clipped area inside room (approximated cleanly, capped at room area)
  let occupiedCm2 = 0;
  for (const item of plan.items) {
    const r = getEffectiveRect(item);
    const ix1 = clamp(r.x, 0, plan.width);
    const iy1 = clamp(r.y, 0, plan.height);
    const ix2 = clamp(r.right, 0, plan.width);
    const iy2 = clamp(r.bottom, 0, plan.height);
    if (ix2 > ix1 && iy2 > iy1) {
      occupiedCm2 += (ix2 - ix1) * (iy2 - iy1);
    }
  }

  const clampedOccupied = Math.min(occupiedCm2, totalCm2);
  const totalAreaM2 = totalCm2 / 10000;
  const occupiedAreaM2 = clampedOccupied / 10000;
  const freeAreaM2 = Math.max(totalAreaM2 - occupiedAreaM2, 0);
  const freePercent = Math.round((freeAreaM2 / totalAreaM2) * 100);

  return {
    totalAreaM2,
    occupiedAreaM2,
    freeAreaM2,
    freePercent,
  };
}

export function createItemId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
