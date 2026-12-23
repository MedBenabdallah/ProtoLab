import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DiagramPart } from '../../types/diagram';
import { PinInfo } from '../../types/catalog';
import { getCatalogPart, registerLivePartMetrics } from '../../utils/catalog';
import { RotateCw, Trash2, Sliders } from 'lucide-react';
import { ComponentPillBadge } from './ComponentPillBadge';

interface WokwiElementWrapperProps {
  part: DiagramPart;
  isSelected: boolean;
  selectedCount?: number;
  zoom?: number;
  onSelect: (additive: boolean) => void;
  onSelectSingle?: () => void;
  onDragStart?: (partId: string) => void;
  onDragDelta?: (dx: number, dy: number) => void;
  onDragEnd?: () => void;
  onMeasure?: () => void;
  onRotate: () => void;
  onDelete: () => void;
  onPinHover: (pin: PinInfo | null, x: number, y: number) => void;
  onPinClick?: (pin: PinInfo) => void;
  onOpenProperties?: () => void;
  showPillBadges?: boolean;
  isSimulating?: boolean;
  servoAngleDeg?: number;
  ledState?: number;
  obstacleDistanceCm?: number;
  interactive?: boolean;
}

export const WokwiElementWrapper: React.FC<WokwiElementWrapperProps> = ({
  part,
  isSelected,
  selectedCount = 1,
  zoom = 1,
  onSelect,
  onSelectSingle,
  onDragStart,
  onDragDelta,
  onDragEnd,
  onMeasure,
  onRotate,
  onDelete,
  onPinHover,
  onPinClick,
  onOpenProperties,
  showPillBadges = true,
  isSimulating = false,
  servoAngleDeg = 90,
  ledState = 0,
  obstacleDistanceCm = 35,
  interactive = true
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const catalogPart = getCatalogPart(part.type);
  const [livePins, setLivePins] = useState<PinInfo[]>(catalogPart?.pinInfo || []);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const onMeasureRef = useRef(onMeasure);
  onMeasureRef.current = onMeasure;

  // Measure actual @wokwi/elements DOM dimensions & pinInfo for pixel-exact wiring
  const syncElementMetrics = () => {
    const host = hostRef.current;
    if (!host) return;
    const el = host.firstElementChild as HTMLElement & { pinInfo?: PinInfo[] };
    if (!el) return;

    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const rawPins = Array.isArray(el.pinInfo) && el.pinInfo.length > 0 ? el.pinInfo : catalogPart?.pinInfo || [];

    if (w > 0 && h > 0) {
      const normalizedPins: PinInfo[] = rawPins.map((p) => ({
        name: p.name,
        x: p.x,
        y: p.y,
        signals: p.signals || []
      }));
      registerLivePartMetrics(part.id, part.type, normalizedPins, w, h);
      setLivePins(normalizedPins);
      onMeasureRef.current?.();
    }
  };

  useLayoutEffect(() => {
    syncElementMetrics();
    let cancelled = false;
    if (typeof customElements !== 'undefined' && part.type.includes('-')) {
      customElements.whenDefined(part.type).then(() => {
        if (!cancelled) {
          requestAnimationFrame(() => syncElementMetrics());
        }
      });
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [part.id, part.type, JSON.stringify(part.attrs)]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => syncElementMetrics());
    ro.observe(host);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [part.id, part.type]);

  // Zoom-compensated free drag (supports single component OR multi-selected group)
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!interactive || e.button !== 0) return;
    e.stopPropagation();

    const additive = e.shiftKey || e.ctrlKey || e.metaKey;
    onSelect(additive);

    // If user Shift/Ctrl-clicks to toggle selection, skip accidental drag unless mouse moves >= 4px
    const startX = e.clientX;
    const startY = e.clientY;
    let startedDrag = false;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const rawDx = moveEvent.clientX - startX;
      const rawDy = moveEvent.clientY - startY;

      if (!startedDrag) {
        if (Math.hypot(rawDx, rawDy) < 3) return;
        startedDrag = true;
        onDragStart?.(part.id);
      }

      const z = zoomRef.current || 1;
      onDragDelta?.(Math.round(rawDx / z), Math.round(rawDy / z));
    };

    const handleMouseUp = () => {
      if (startedDrag) {
        onDragEnd?.();
      } else if (!additive) {
        onSelectSingle?.();
      }
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const pinsToRender = livePins.length > 0 ? livePins : catalogPart?.pinInfo || [];

  return (
    <div
      onMouseDown={handleMouseDown}
      style={{
        position: 'absolute',
        top: part.top,
        left: part.left,
        transform: part.rotate ? `rotate(${part.rotate}deg)` : undefined,
        transformOrigin: 'center center'
      }}
      className={`group select-none cursor-move z-20 ${
        isSelected
          ? 'ring-2 ring-cyan-500 rounded-md shadow-lg shadow-cyan-500/25 dark:shadow-cyan-950/60'
          : 'hover:ring-1 hover:ring-slate-400 dark:hover:ring-slate-600 rounded-md'
      }`}
    >
      {/* Sleek Floating Pill Badge */}
      {showPillBadges && (
        <ComponentPillBadge
          part={part}
          isSimulating={isSimulating}
          servoAngleDeg={servoAngleDeg}
          ledState={ledState}
          obstacleDistanceCm={obstacleDistanceCm}
          onClickProperties={onOpenProperties || (() => onSelect(false))}
        />
      )}

      {/* Single-Component Action Toolbar (hidden during multi-select to avoid visual clutter) */}
      {isSelected && selectedCount === 1 && (
        <div
          className="absolute -top-14 left-1/2 -translate-x-1/2 flex items-center space-x-1 bg-white dark:bg-studio-900 border border-slate-200 dark:border-studio-700 rounded-md px-1.5 py-1 shadow-lg z-30 pointer-events-auto"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <span className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400 font-bold px-1">
            {part.id}
          </span>
          <button
            onClick={onOpenProperties}
            className="p-1 rounded text-slate-500 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-studio-800 transition-colors"
            title="Inspecter les propriétés"
          >
            <Sliders className="w-3 h-3" />
          </button>
          <button
            onClick={onRotate}
            className="p-1 rounded text-slate-500 hover:text-cyan-600 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-studio-800 transition-colors"
            title="Pivoter de 90°"
          >
            <RotateCw className="w-3 h-3" />
          </button>
          <button
            onClick={onDelete}
            className="p-1 rounded text-slate-500 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-studio-800 transition-colors"
            title="Supprimer la pièce"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Render the @wokwi/elements Web Component */}
      <div ref={hostRef} className="pointer-events-auto">
        {React.createElement(part.type, {
          id: part.id,
          ...part.attrs,
          style: { display: 'block' }
        })}
      </div>

      {/* Pixel-Exact Pin Hotspots Overlay */}
      {pinsToRender.map((pin) => (
        <div
          key={pin.name}
          style={{
            position: 'absolute',
            left: pin.x - 6,
            top: pin.y - 6,
            width: 12,
            height: 12
          }}
          className="group/pin rounded-full flex items-center justify-center cursor-pointer pointer-events-auto hover:scale-150 transition-transform z-30"
          onMouseDown={(e) => e.stopPropagation()}
          onMouseEnter={() => {
            onPinHover(pin, part.left + pin.x, part.top + pin.y);
          }}
          onMouseLeave={() => {
            onPinHover(null, 0, 0);
          }}
          onClick={(e) => {
            e.stopPropagation();
            onPinClick?.(pin);
          }}
        >
          <div className="w-2 h-2 rounded-full bg-cyan-400/75 group-hover/pin:bg-yellow-400 shadow-sm border border-slate-900 transition-colors" />
        </div>
      ))}
    </div>
  );
};
