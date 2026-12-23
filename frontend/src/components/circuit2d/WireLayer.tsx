import React, { useMemo } from 'react';
import { DiagramPart, WireConnection } from '../../types/diagram';
import { routeAllWires, routeSingleWire } from '../../utils/wireRouter';

interface WireLayerProps {
  parts: DiagramPart[];
  connections: WireConnection[];
  selectedWireIndex?: number | null;
  onSelectWire?: (index: number) => void;
  metricsVersion?: number;
  animatingWire?: {
    from: string;
    to: string;
    color: string;
    progress: number; // 0 to 1
  } | null;
}

const COLOR_MAP: Record<string, string> = {
  black: '#0f172a',
  red: '#ef4444',
  green: '#10b981',
  blue: '#3b82f6',
  orange: '#f97316',
  yellow: '#eab308',
  purple: '#a855f7',
  white: '#e2e8f0',
  cyan: '#06b6d4'
};

export const WireLayer: React.FC<WireLayerProps> = ({
  parts,
  connections,
  selectedWireIndex,
  onSelectWire,
  metricsVersion = 0,
  animatingWire
}) => {
  const routedWires = useMemo(
    () => routeAllWires(parts, connections),
    // metricsVersion forces clean recompute right after @wokwi/elements report exact DOM pinInfo
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [parts, connections, metricsVersion]
  );

  const animatedRoute = useMemo(() => {
    if (!animatingWire) return null;
    return routeSingleWire(animatingWire.from, animatingWire.to, parts, connections.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animatingWire?.from, animatingWire?.to, parts, connections.length, metricsVersion]);

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-10">
      <defs>
        <filter id="wire-glow" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Render all established smart-routed connections */}
      {connections.map(([from, to, colorName], idx) => {
        const routed = routedWires[idx];
        if (!routed) return null;

        const strokeColor = COLOR_MAP[colorName] || colorName || '#38bdf8';
        const isSelected = selectedWireIndex === idx;

        return (
          <g key={`${from}-${to}-${idx}`} className="pointer-events-auto cursor-pointer">
            {/* Wide hit target for easy click selection */}
            <path
              d={routed.pathD}
              fill="none"
              stroke="transparent"
              strokeWidth="12"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onSelectWire?.(idx);
              }}
            />

            {/* Selected highlight halo */}
            {isSelected && (
              <path
                d={routed.pathD}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="7"
                strokeOpacity="0.45"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Contrast wire casing so light & dark colors stay sharp on both Light/Dark grids */}
            <path
              d={routed.pathD}
              fill="none"
              stroke={colorName === 'white' ? '#334155' : '#0f172a'}
              strokeOpacity={0.35}
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Core colored wire */}
            <path
              d={routed.pathD}
              fill="none"
              stroke={strokeColor}
              strokeWidth={isSelected ? '3' : '2.4'}
              strokeLinecap="round"
              strokeLinejoin="round"
              filter={isSelected ? 'url(#wire-glow)' : undefined}
            />

            {/* Exact pin terminal solder dots */}
            <circle
              cx={routed.start.x}
              cy={routed.start.y}
              r="3.2"
              fill={strokeColor}
              stroke="#0f172a"
              strokeWidth="1.2"
            />
            <circle
              cx={routed.end.x}
              cy={routed.end.y}
              r="3.2"
              fill={strokeColor}
              stroke="#0f172a"
              strokeWidth="1.2"
            />
          </g>
        );
      })}

      {/* Render animated AI Ghost Cursor wire using the exact smart route */}
      {animatingWire && animatedRoute && (
        <g className="pointer-events-none">
          <path
            d={animatedRoute.pathD}
            fill="none"
            stroke={COLOR_MAP[animatingWire.color] || animatingWire.color || '#38bdf8'}
            strokeWidth="3.2"
            strokeDasharray={animatedRoute.totalLength}
            strokeDashoffset={animatedRoute.totalLength * (1 - animatingWire.progress)}
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#wire-glow)"
          />
          <circle
            cx={animatedRoute.start.x}
            cy={animatedRoute.start.y}
            r="3.5"
            fill={COLOR_MAP[animatingWire.color] || animatingWire.color || '#38bdf8'}
          />
        </g>
      )}
    </svg>
  );
};
