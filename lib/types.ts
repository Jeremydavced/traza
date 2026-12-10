export type FurnitureKind =
  | "cama"
  | "escritorio"
  | "armario"
  | "velador"
  | "puerta"
  | "personalizado";

export type Rotation = 0 | 90 | 180 | 270;

export interface FurnitureItem {
  id: string;
  kind: FurnitureKind;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: Rotation;
  color: string;
}

export interface RoomPlan {
  id?: string;
  name: string;
  width: number;
  height: number;
  items: FurnitureItem[];
  updatedAt?: string;
}

export interface CatalogEntry {
  kind: Exclude<FurnitureKind, "personalizado">;
  label: string;
  width: number;
  height: number;
  color: string;
}

export interface OverlapDetail {
  otherId: string;
  otherLabel: string;
  overlapCm: number;
  rect: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface OutOfBoundsDetail {
  left: number;
  top: number;
  right: number;
  bottom: number;
  maxOverflow: number;
}

export interface ItemCollision {
  itemId: string;
  outOfBounds: OutOfBoundsDetail | null;
  overlaps: OverlapDetail[];
}

export interface ClearanceGuide {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  distanceCm: number;
  orientation: "horizontal" | "vertical";
}

export interface RoomStats {
  totalAreaM2: number;
  occupiedAreaM2: number;
  freeAreaM2: number;
  freePercent: number;
}
