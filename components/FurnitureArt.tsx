import type { FurnitureKind } from "@/lib/types";

interface FurnitureArtProps {
  kind: FurnitureKind;
  width: number;
  height: number;
  color: string;
  hasCollision?: boolean;
  isSelected?: boolean;
}

/**
 * Renders top-down architectural furniture SVG artwork inside a local
 * coordinate box of (0, 0) to (width, height) in cm.
 */
export function FurnitureArt({
  kind,
  width,
  height,
  color,
  hasCollision = false,
  isSelected = false,
}: FurnitureArtProps) {
  const strokeColor = hasCollision
    ? "#DC2626"
    : isSelected
      ? "#059669"
      : "#5B5347";
  const strokeWidth = hasCollision ? 2.4 : isSelected ? 2.2 : 1.5;
  const fillColor = hasCollision ? "#FECACA" : color;

  switch (kind) {
    case "cama": {
      const frame = Math.min(6, width * 0.05);
      const pillowH = Math.min(34, height * 0.2);
      const pillowW = Math.max((width - frame * 2 - 14) / 2, 10);
      const blanketY = frame + pillowH + Math.min(18, height * 0.12);

      return (
        <g>
          {/* Wooden bed frame */}
          <rect
            x={0}
            y={0}
            width={width}
            height={height}
            rx={4}
            fill={hasCollision ? "#FCA5A5" : "#8F6B4A"}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          {/* Mattress */}
          <rect
            x={frame}
            y={frame}
            width={Math.max(width - frame * 2, 4)}
            height={Math.max(height - frame * 2, 4)}
            rx={3}
            fill={hasCollision ? "#FEE2E2" : "#F5EFE6"}
            stroke={hasCollision ? "#EF4444" : "#B8A58E"}
            strokeWidth={1}
          />
          {/* Two pillows */}
          <rect
            x={frame + 5}
            y={frame + 6}
            width={pillowW}
            height={pillowH}
            rx={4}
            fill={hasCollision ? "#FECACA" : "#E5D8C5"}
            stroke={hasCollision ? "#DC2626" : "#A9967D"}
            strokeWidth={1}
          />
          <rect
            x={width - frame - 5 - pillowW}
            y={frame + 6}
            width={pillowW}
            height={pillowH}
            rx={4}
            fill={hasCollision ? "#FECACA" : "#E5D8C5"}
            stroke={hasCollision ? "#DC2626" : "#A9967D"}
            strokeWidth={1}
          />
          {/* Folded duvet */}
          <rect
            x={frame + 2}
            y={blanketY}
            width={Math.max(width - frame * 2 - 4, 4)}
            height={Math.max(height - blanketY - frame - 2, 4)}
            rx={2}
            fill={fillColor}
            stroke={hasCollision ? "#EF4444" : "#B69D7E"}
            strokeWidth={1}
          />
          <line
            x1={frame + 4}
            y1={blanketY + Math.min(14, height * 0.08)}
            x2={width - frame - 4}
            y2={blanketY + Math.min(14, height * 0.08)}
            stroke={hasCollision ? "#EF4444" : "#BDA68A"}
            strokeWidth={1}
          />
        </g>
      );
    }

    case "escritorio": {
      const monitorW = Math.min(44, width * 0.42);
      const monitorH = Math.min(7, height * 0.14);
      const keyboardW = Math.min(34, width * 0.34);
      const keyboardH = Math.min(10, height * 0.2);

      return (
        <g>
          <rect
            x={0}
            y={0}
            width={width}
            height={height}
            rx={3}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          {/* Subtle inner bevel */}
          <rect
            x={3}
            y={3}
            width={Math.max(width - 6, 2)}
            height={Math.max(height - 6, 2)}
            rx={2}
            fill="none"
            stroke={hasCollision ? "#EF4444" : "#7E9EB8"}
            strokeWidth={0.9}
          />
          {/* Top-down monitor */}
          <rect
            x={(width - monitorW) / 2}
            y={6}
            width={monitorW}
            height={monitorH}
            rx={2}
            fill={hasCollision ? "#DC2626" : "#475569"}
            opacity={0.75}
          />
          {/* Top-down keyboard */}
          <rect
            x={(width - keyboardW) / 2}
            y={Math.min(height - keyboardH - 8, 22)}
            width={keyboardW}
            height={keyboardH}
            rx={2}
            fill="#FFFFFF"
            fillOpacity={0.75}
            stroke={hasCollision ? "#EF4444" : "#64748B"}
            strokeWidth={0.9}
          />
        </g>
      );
    }

    case "armario": {
      const doors = Math.max(2, Math.min(5, Math.round(width / 40)));
      const doorW = width / doors;

      return (
        <g>
          <rect
            x={0}
            y={0}
            width={width}
            height={height}
            rx={2.5}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          {/* Door panels & handles */}
          {Array.from({ length: doors }).map((_, idx) => {
            const x = idx * doorW;
            const handleX =
              idx % 2 === 0 ? x + doorW - 6 : x + 6;
            return (
              <g key={idx}>
                {idx > 0 && (
                  <line
                    x1={x}
                    y1={2}
                    x2={x}
                    y2={height - 2}
                    stroke={hasCollision ? "#DC2626" : "#5F7E64"}
                    strokeWidth={1.1}
                  />
                )}
                <line
                  x1={handleX}
                  y1={height - 13}
                  x2={handleX}
                  y2={height - 6}
                  stroke={hasCollision ? "#991B1B" : "#2D4732"}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                />
              </g>
            );
          })}
          {/* Back rail hint */}
          <line
            x1={6}
            y1={8}
            x2={width - 6}
            y2={8}
            stroke={hasCollision ? "#EF4444" : "#6A8A6F"}
            strokeWidth={0.9}
            strokeDasharray="4 3"
          />
        </g>
      );
    }

    case "velador": {
      return (
        <g>
          <rect
            x={0}
            y={0}
            width={width}
            height={height}
            rx={3}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          <rect
            x={4}
            y={4}
            width={Math.max(width - 8, 2)}
            height={Math.max(height - 8, 2)}
            rx={2}
            fill="#F6EDE1"
            fillOpacity={0.65}
            stroke={hasCollision ? "#EF4444" : "#B09677"}
            strokeWidth={1}
          />
          {/* Lamp circle */}
          <circle
            cx={width * 0.5}
            cy={height * 0.45}
            r={Math.min(width, height) * 0.2}
            fill="#FFFFFF"
            fillOpacity={0.85}
            stroke={hasCollision ? "#DC2626" : "#8F785D"}
            strokeWidth={1.1}
          />
        </g>
      );
    }

    case "puerta": {
      const r = Math.min(width, height);
      const leafThickness = Math.max(5, r * 0.065);
      return (
        <g>
          {/* Clear swing footprint */}
          <path
            d={`M 0 ${r} L 0 0 A ${r} ${r} 0 0 1 ${r} ${r} Z`}
            fill={hasCollision ? "rgba(239,68,68,0.22)" : "rgba(16,185,129,0.08)"}
            stroke={hasCollision ? "#DC2626" : "#64748B"}
            strokeWidth={1.3}
            strokeDasharray="5 4"
          />
          {/* Door leaf */}
          <rect
            x={0}
            y={0}
            width={leafThickness}
            height={r}
            rx={1.5}
            fill={hasCollision ? "#EF4444" : "#8C7B68"}
            stroke={strokeColor}
            strokeWidth={1.2}
          />
          {/* Hinge dot */}
          <circle
            cx={leafThickness / 2}
            cy={r - 2}
            r={2.5}
            fill={strokeColor}
          />
        </g>
      );
    }

    case "personalizado": {
      return (
        <g>
          <rect
            x={0}
            y={0}
            width={width}
            height={height}
            rx={3}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
          <rect
            x={4}
            y={4}
            width={Math.max(width - 8, 2)}
            height={Math.max(height - 8, 2)}
            rx={2}
            fill="none"
            stroke={hasCollision ? "#EF4444" : "#78716C"}
            strokeWidth={1}
            strokeDasharray="4 3"
          />
        </g>
      );
    }

    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

interface CatalogThumbProps {
  kind: FurnitureKind;
  width: number;
  height: number;
  color: string;
}

export function CatalogThumb({ kind, width, height, color }: CatalogThumbProps) {
  const pad = 10;
  const maxDim = Math.max(width, height);
  const ox = (maxDim - width) / 2;
  const oy = (maxDim - height) / 2;

  return (
    <svg
      viewBox={`${-pad} ${-pad} ${maxDim + pad * 2} ${maxDim + pad * 2}`}
      className="h-11 w-11 shrink-0"
      aria-hidden="true"
    >
      <g transform={`translate(${ox}, ${oy})`}>
        <FurnitureArt kind={kind} width={width} height={height} color={color} />
      </g>
    </svg>
  );
}
