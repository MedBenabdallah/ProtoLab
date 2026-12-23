import React, { useState, useRef, useEffect, useCallback } from 'react';
import { DiagramData, DiagramPart, WireConnection } from '../../types/diagram';
import { PinInfo } from '../../types/catalog';
import { getPartBoundingBox, getPinAbsolutePosition } from '../../utils/catalog';
import { WokwiElementWrapper } from './WokwiElementWrapper';
import { WireLayer } from './WireLayer';
import { PinTooltip } from './PinTooltip';
import { GhostCursorOverlay, GhostCursorState } from './GhostCursorOverlay';
import { SerialConsole } from './SerialConsole';
import { ComponentPropertiesModal } from './ComponentPropertiesModal';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Tag,
  CheckSquare,
  XCircle,
  BoxSelect,
  Trash2
} from 'lucide-react';

interface CircuitCanvasProps {
  diagram: DiagramData;
  onDiagramChange: (updated: DiagramData) => void;
  cursorState: GhostCursorState;
  animatingWire?: {
    from: string;
    to: string;
    color: string;
    progress: number;
  } | null;
  serialLogs: string[];
  screenshotBase64?: string | null;
  onClearSerial: () => void;
  isSimulating?: boolean;
  servoAngleDeg?: number;
  ledState?: number;
  obstacleDistanceCm?: number;
}

interface MarqueeRect {
  startX: number;
  startY: number;
  currX: number;
  currY: number;
}

export const CircuitCanvas: React.FC<CircuitCanvasProps> = ({
  diagram,
  onDiagramChange,
  cursorState,
  animatingWire,
  serialLogs,
  screenshotBase64,
  onClearSerial,
  isSimulating = false,
  servoAngleDeg = 90,
  ledState = 0,
  obstacleDistanceCm = 35
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Live diagram ref so drag/keyboard handlers never read stale state
  const diagramRef = useRef<DiagramData>(diagram);
  diagramRef.current = diagram;

  // Zoom & Pan camera state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;

  const [isPanning, setIsPanning] = useState(false);
  const hasManualCameraRef = useRef(false);
  const skipNextAutoFitRef = useRef(false);

  // Multi-selection & Box Selection
  const [selectedPartIds, setSelectedPartIds] = useState<string[]>([]);
  const selectedPartIdsRef = useRef<string[]>(selectedPartIds);
  selectedPartIdsRef.current = selectedPartIds;

  const [selectedWireIdx, setSelectedWireIdx] = useState<number | null>(null);
  const selectedWireIdxRef = useRef<number | null>(selectedWireIdx);
  selectedWireIdxRef.current = selectedWireIdx;

  const [isBoxSelectMode, setIsBoxSelectMode] = useState(false);
  const [marquee, setMarquee] = useState<MarqueeRect | null>(null);

  // Live DOM-measured @wokwi/elements metrics version (forces wire & fit recalc once elements render)
  const [metricsVersion, setMetricsVersion] = useState(0);
  const triggerMeasureUpdate = useCallback(() => {
    setMetricsVersion((v) => v + 1);
  }, []);

  // Floating Pill Badges visibility toggle & Inspected part
  const [showPillBadges, setShowPillBadges] = useState(true);
  const [inspectedPart, setInspectedPart] = useState<DiagramPart | null>(null);
  const [hoveredPin, setHoveredPin] = useState<{
    pin: PinInfo;
    partId: string;
    x: number;
    y: number;
  } | null>(null);

  // Manual wire in-progress (click pin A then pin B)
  const [pendingWireSource, setPendingWireSource] = useState<{
    partId: string;
    pinName: string;
  } | null>(null);

  // Group drag snapshot
  const dragSnapshotRef = useRef<Record<string, { top: number; left: number }>>({});

  // Serial console bottom drawer open state & resizable height
  const [isSerialOpen, setIsSerialOpen] = useState(true);
  const [serialHeight, setSerialHeight] = useState<number>(() => {
    const saved =
      localStorage.getItem('protolab_serial_height') ||
      localStorage.getItem('stemai_serial_height');
    return saved ? parseInt(saved, 10) : 176;
  });

  const handleResizeSerialHeight = (h: number) => {
    setSerialHeight(h);
    localStorage.setItem('protolab_serial_height', h.toString());
  };

  /**
   * Computes the union bounding box of all circuit parts and centers + scales it cleanly
   * inside the visible canvas viewport.
   */
  const fitToScreen = useCallback((resetManualOverride = false) => {
    const el = containerRef.current;
    const parts = diagramRef.current.parts;
    if (!el || parts.length === 0) return;

    const availW = el.clientWidth;
    const availH = el.clientHeight;
    if (availW < 60 || availH < 60) return;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const part of parts) {
      const box = getPartBoundingBox(part);
      minX = Math.min(minX, box.left - 24);
      minY = Math.min(minY, box.top - 52); // include floating badge & top wire headroom
      maxX = Math.max(maxX, box.left + box.width + 24);
      maxY = Math.max(maxY, box.top + box.height + 24);
    }

    const bboxW = Math.max(120, maxX - minX);
    const bboxH = Math.max(100, maxY - minY);

    const padX = Math.min(64, availW * 0.08);
    const padY = Math.min(54, availH * 0.08);
    const usableW = Math.max(80, availW - padX * 2);
    const usableH = Math.max(80, availH - padY * 2);

    const targetZoom = Math.min(Math.max(0.45, Math.min(usableW / bboxW, usableH / bboxH)), 1.25);
    const roundedZoom = Math.round(targetZoom * 100) / 100;

    const panX = Math.round((availW - bboxW * roundedZoom) / 2 - minX * roundedZoom);
    const panY = Math.round((availH - bboxH * roundedZoom) / 2 - minY * roundedZoom);

    if (resetManualOverride) {
      hasManualCameraRef.current = false;
    }

    setZoom(roundedZoom);
    setPan({ x: panX, y: panY });
  }, []);

  // Re-center automatically when circuit parts signature changes (preset load / AI placement / reset)
  const partsSignature = diagram.parts.map((p) => p.id).join(',');
  useEffect(() => {
    if (skipNextAutoFitRef.current) {
      skipNextAutoFitRef.current = false;
      return;
    }
    // Reset manual lock when a fresh preset or workspace reset arrives
    hasManualCameraRef.current = false;
    const timer = window.setTimeout(() => {
      fitToScreen(false);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [partsSignature, fitToScreen]);

  // Also run fit once after @wokwi/elements settle initial dimensions or when canvas container resizes
  useEffect(() => {
    if (!hasManualCameraRef.current) {
      const id = requestAnimationFrame(() => fitToScreen(false));
      return () => cancelAnimationFrame(id);
    }
  }, [metricsVersion, fitToScreen]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let rafId = 0;
    const ro = new ResizeObserver(() => {
      if (hasManualCameraRef.current) return;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => fitToScreen(false));
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [fitToScreen]);

  // Prune selection IDs if parts were deleted/reset externally
  useEffect(() => {
    const validIds = new Set(diagram.parts.map((p) => p.id));
    setSelectedPartIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [diagram.parts]);

  // Native non-passive wheel zoom centered on cursor (avoids console passive listener warnings)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const oldZoom = zoomRef.current;
      const oldPan = panRef.current;
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      const nextZoom = Math.min(Math.max(0.35, oldZoom * factor), 2.5);

      const worldX = (mouseX - oldPan.x) / oldZoom;
      const worldY = (mouseY - oldPan.y) / oldZoom;

      hasManualCameraRef.current = true;
      setZoom(nextZoom);
      setPan({
        x: mouseX - worldX * nextZoom,
        y: mouseY - worldY * nextZoom
      });
    };

    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleNativeWheel);
  }, []);

  // Delete selected wire or selected components
  const handleDeleteSelection = useCallback(() => {
    if (selectedWireIdxRef.current !== null) {
      const idx = selectedWireIdxRef.current;
      onDiagramChange({
        ...diagramRef.current,
        connections: diagramRef.current.connections.filter((_, i) => i !== idx)
      });
      setSelectedWireIdx(null);
      return;
    }

    if (selectedPartIdsRef.current.length > 0) {
      const toDelete = new Set(selectedPartIdsRef.current);
      skipNextAutoFitRef.current = true;
      onDiagramChange({
        ...diagramRef.current,
        parts: diagramRef.current.parts.filter((p) => !toDelete.has(p.id)),
        connections: diagramRef.current.connections.filter(([from, to]) => {
          const fId = from.split(':')[0];
          const tId = to.split(':')[0];
          return !toDelete.has(fId) && !toDelete.has(tId);
        })
      });
      setSelectedPartIds([]);
    }
  }, [onDiagramChange]);

  // Global keyboard shortcuts (Ctrl+A select all, Esc deselect, Delete remove)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const active = document.activeElement as HTMLElement | null;
      const isEditable =
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable ||
          Boolean(active.closest('.monaco-editor')));
      if (isEditable) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        if (diagramRef.current.parts.length > 0) {
          e.preventDefault();
          setSelectedPartIds(diagramRef.current.parts.map((p) => p.id));
          setSelectedWireIdx(null);
        }
      } else if (e.key === 'Escape') {
        setSelectedPartIds([]);
        setSelectedWireIdx(null);
        setPendingWireSource(null);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedPartIdsRef.current.length > 0 || selectedWireIdxRef.current !== null) {
          e.preventDefault();
          handleDeleteSelection();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDeleteSelection]);

  // Background mouse down: Pan OR Marquee Box Selection, plus Deselect on pure click
  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 && e.button !== 1) return;
    const target = e.target as HTMLElement;
    const isBackground =
      target === containerRef.current ||
      target.dataset.canvasLayer === 'true' ||
      target.tagName === 'svg';
    if (!isBackground) return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const useMarquee = e.button === 0 && (e.shiftKey || isBoxSelectMode);
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startLocalX = e.clientX - rect.left;
    const startLocalY = e.clientY - rect.top;

    if (useMarquee) {
      setMarquee({ startX: startLocalX, startY: startLocalY, currX: startLocalX, currY: startLocalY });
      setSelectedWireIdx(null);
      setPendingWireSource(null);

      const handleMouseMove = (me: MouseEvent) => {
        setMarquee({
          startX: startLocalX,
          startY: startLocalY,
          currX: me.clientX - rect.left,
          currY: me.clientY - rect.top
        });
      };

      const handleMouseUp = (me: MouseEvent) => {
        const endLocalX = me.clientX - rect.left;
        const endLocalY = me.clientY - rect.top;
        const boxLeftScreen = Math.min(startLocalX, endLocalX);
        const boxTopScreen = Math.min(startLocalY, endLocalY);
        const boxRightScreen = Math.max(startLocalX, endLocalX);
        const boxBottomScreen = Math.max(startLocalY, endLocalY);

        if (boxRightScreen - boxLeftScreen < 4 && boxBottomScreen - boxTopScreen < 4) {
          setSelectedPartIds([]);
        } else {
          const z = zoomRef.current;
          const p = panRef.current;
          const worldLeft = (boxLeftScreen - p.x) / z;
          const worldTop = (boxTopScreen - p.y) / z;
          const worldRight = (boxRightScreen - p.x) / z;
          const worldBottom = (boxBottomScreen - p.y) / z;

          const hits = diagramRef.current.parts
            .filter((part) => {
              const b = getPartBoundingBox(part);
              return (
                b.left + b.width >= worldLeft &&
                b.left <= worldRight &&
                b.top + b.height >= worldTop &&
                b.top <= worldBottom
              );
            })
            .map((part) => part.id);
          setSelectedPartIds(hits);
        }

        setMarquee(null);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return;
    }

    // Normal background drag = Pan; pure click without drag = Deselect All
    setIsPanning(true);
    const initPanX = panRef.current.x;
    const initPanY = panRef.current.y;
    let moved = false;

    const handleMouseMove = (me: MouseEvent) => {
      const dx = me.clientX - startClientX;
      const dy = me.clientY - startClientY;
      if (Math.hypot(dx, dy) >= 3) {
        moved = true;
        hasManualCameraRef.current = true;
      }
      setPan({ x: initPanX + dx, y: initPanY + dy });
    };

    const handleMouseUp = () => {
      setIsPanning(false);
      if (!moved) {
        setSelectedPartIds([]);
        setSelectedWireIdx(null);
        setPendingWireSource(null);
      }
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Drag-and-drop from Parts Drawer onto Canvas
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('application/json');
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      if (data.partType) {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        const canvasX = (e.clientX - rect.left - panRef.current.x) / zoomRef.current;
        const canvasY = (e.clientY - rect.top - panRef.current.y) / zoomRef.current;

        const existingCount = diagramRef.current.parts.filter((p) => p.type === data.partType).length;
        const shortType = data.partType.replace('wokwi-', '').replace(/-/g, '_');
        const newId = `${shortType}${existingCount + 1}`;

        const newPart: DiagramPart = {
          type: data.partType,
          id: newId,
          top: Math.round(canvasY),
          left: Math.round(canvasX),
          attrs: {}
        };

        skipNextAutoFitRef.current = true;
        onDiagramChange({
          ...diagramRef.current,
          parts: [...diagramRef.current.parts, newPart]
        });
        setSelectedPartIds([newId]);
        setSelectedWireIdx(null);
      }
    } catch (err) {
      console.error('Error dropping part:', err);
    }
  };

  // Component selection handler
  const handleSelectPart = (partId: string, additive: boolean) => {
    setSelectedWireIdx(null);
    if (additive) {
      setSelectedPartIds((prev) =>
        prev.includes(partId) ? prev.filter((id) => id !== partId) : [...prev, partId]
      );
    } else {
      setSelectedPartIds((prev) => (prev.includes(partId) && prev.length > 1 ? prev : [partId]));
    }
  };

  // Group drag start/delta/end handlers
  const handleGroupDragStart = (partId: string) => {
    const activeIds = selectedPartIdsRef.current.includes(partId)
      ? selectedPartIdsRef.current
      : [partId];
    const snap: Record<string, { top: number; left: number }> = {};
    for (const p of diagramRef.current.parts) {
      if (activeIds.includes(p.id)) {
        snap[p.id] = { top: p.top, left: p.left };
      }
    }
    dragSnapshotRef.current = snap;
  };

  const handleGroupDragDelta = (dx: number, dy: number) => {
    const snap = dragSnapshotRef.current;
    if (Object.keys(snap).length === 0) return;
    onDiagramChange({
      ...diagramRef.current,
      parts: diagramRef.current.parts.map((p) => {
        const init = snap[p.id];
        return init ? { ...p, top: init.top + dy, left: init.left + dx } : p;
      })
    });
  };

  const handleGroupDragEnd = () => {
    dragSnapshotRef.current = {};
  };

  // Handle pin click for manual wiring
  const handlePinClick = (partId: string, pin: PinInfo) => {
    if (!pendingWireSource) {
      setPendingWireSource({ partId, pinName: pin.name });
    } else {
      if (pendingWireSource.partId === partId && pendingWireSource.pinName === pin.name) {
        setPendingWireSource(null);
        return;
      }
      const newConnection: WireConnection = [
        `${pendingWireSource.partId}:${pendingWireSource.pinName}`,
        `${partId}:${pin.name}`,
        'blue',
        ['v0']
      ];
      onDiagramChange({
        ...diagramRef.current,
        connections: [...diagramRef.current.connections, newConnection]
      });
      setPendingWireSource(null);
    }
  };

  // Rotate a part
  const handleRotatePart = (partId: string) => {
    onDiagramChange({
      ...diagramRef.current,
      parts: diagramRef.current.parts.map((p) =>
        p.id === partId ? { ...p, rotate: ((p.rotate || 0) + 90) % 360 } : p
      )
    });
  };

  // Delete single part
  const handleDeletePart = (partId: string) => {
    skipNextAutoFitRef.current = true;
    onDiagramChange({
      ...diagramRef.current,
      parts: diagramRef.current.parts.filter((p) => p.id !== partId),
      connections: diagramRef.current.connections.filter(
        ([from, to]) => !from.startsWith(`${partId}:`) && !to.startsWith(`${partId}:`)
      )
    });
    setSelectedPartIds((prev) => prev.filter((id) => id !== partId));
  };

  const allSelected =
    diagram.parts.length > 0 && selectedPartIds.length === diagram.parts.length;

  return (
    <div className="relative flex-1 flex flex-col h-full overflow-hidden bg-slate-50 dark:bg-studio-950 transition-colors duration-150">
      {/* Floating Canvas Navigation & Selection Toolbar */}
      <div className="absolute top-3 right-3 z-30 flex items-center space-x-1 bg-white/95 dark:bg-studio-900/90 border border-slate-200 dark:border-studio-800 rounded-lg p-1 shadow-md backdrop-blur-sm text-slate-700 dark:text-slate-300">
        {/* Select All / Toggle Whole Circuit Selection */}
        <button
          onClick={() => {
            if (allSelected) {
              setSelectedPartIds([]);
            } else {
              setSelectedPartIds(diagram.parts.map((p) => p.id));
              setSelectedWireIdx(null);
            }
          }}
          className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center space-x-1 transition-all ${
            allSelected
              ? 'bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-studio-800'
          }`}
          title="Tout sélectionner / Désélectionner (Ctrl+A)"
        >
          <CheckSquare className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{allSelected ? 'Tout désél.' : 'Tout sél.'}</span>
        </button>

        {/* Box Selection Mode Toggle */}
        <button
          onClick={() => setIsBoxSelectMode((m) => !m)}
          className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center space-x-1 transition-all ${
            isBoxSelectMode
              ? 'bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-studio-800'
          }`}
          title="Sélection par zone (ou Shift + Glisser)"
        >
          <BoxSelect className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Zone</span>
        </button>

        {/* Quick Deselect when any part/wire selected */}
        {(selectedPartIds.length > 0 || selectedWireIdx !== null) && (
          <button
            onClick={() => {
              setSelectedPartIds([]);
              setSelectedWireIdx(null);
            }}
            className="p-1 rounded text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 transition-colors"
            title="Désélectionner (Esc)"
          >
            <XCircle className="w-3.5 h-3.5" />
          </button>
        )}

        <div className="h-4 w-[1px] bg-slate-200 dark:bg-studio-800" />

        {/* Toggle Floating Pill Badges */}
        <button
          onClick={() => setShowPillBadges(!showPillBadges)}
          className={`px-2 py-1 rounded text-[11px] font-semibold flex items-center space-x-1 transition-all ${
            showPillBadges
              ? 'bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800'
              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-studio-800'
          }`}
          title="Afficher/masquer les badges des composants"
        >
          <Tag className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{showPillBadges ? 'Badges On' : 'Badges Off'}</span>
        </button>

        <div className="h-4 w-[1px] bg-slate-200 dark:bg-studio-800" />

        <button
          onClick={() => {
            hasManualCameraRef.current = true;
            setZoom((z) => Math.min(z * 1.2, 2.5));
          }}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-studio-800 transition-colors"
          title="Zoom avant (+)"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 px-1 min-w-[40px] text-center font-medium">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => {
            hasManualCameraRef.current = true;
            setZoom((z) => Math.max(z * 0.8, 0.35));
          }}
          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-studio-800 transition-colors"
          title="Zoom arrière (-)"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={() => fitToScreen(true)}
          className="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-studio-800 transition-colors flex items-center space-x-1 text-[11px] font-semibold text-blue-600 dark:text-cyan-400"
          title="Centrer et ajuster tout le circuit"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Centrer</span>
        </button>
      </div>

      {/* Manual Wiring Guide Banner */}
      {pendingWireSource && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-cyan-950/90 border border-blue-400 dark:border-cyan-500 text-blue-900 dark:text-cyan-300 text-xs font-mono shadow-xl flex items-center space-x-2 animate-bounce">
          <span>
            Sélectionné : <b>{pendingWireSource.partId}:{pendingWireSource.pinName}</b> → Cliquez sur la broche cible
          </span>
          <button
            onClick={() => setPendingWireSource(null)}
            className="text-xs text-blue-600 dark:text-slate-400 hover:underline ml-2"
          >
            Annuler
          </button>
        </div>
      )}

      {/* Main Interactive SVG / HTML Canvas Container */}
      <div
        ref={containerRef}
        onMouseDown={handleCanvasMouseDown}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className={`flex-1 relative overflow-hidden engineering-grid-light dark:engineering-grid ${
          isBoxSelectMode
            ? 'cursor-crosshair'
            : isPanning
            ? 'cursor-grabbing'
            : 'cursor-default'
        }`}
      >
        {/* Transformable Canvas Layer */}
        <div
          data-canvas-layer="true"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0'
          }}
          className="absolute inset-0 w-full h-full"
        >
          {/* Intelligent SVG Orthogonal Wire Layer */}
          <WireLayer
            parts={diagram.parts}
            connections={diagram.connections}
            selectedWireIndex={selectedWireIdx}
            onSelectWire={(idx) => {
              setSelectedWireIdx(idx);
              setSelectedPartIds([]);
            }}
            metricsVersion={metricsVersion}
            animatingWire={animatingWire}
          />

          {/* Hardware Elements */}
          {diagram.parts.map((part) => (
            <WokwiElementWrapper
              key={part.id}
              part={part}
              isSelected={selectedPartIds.includes(part.id)}
              selectedCount={selectedPartIds.length}
              zoom={zoom}
              onSelect={(additive) => handleSelectPart(part.id, additive)}
              onSelectSingle={() => setSelectedPartIds([part.id])}
              onDragStart={handleGroupDragStart}
              onDragDelta={handleGroupDragDelta}
              onDragEnd={handleGroupDragEnd}
              onMeasure={triggerMeasureUpdate}
              onRotate={() => handleRotatePart(part.id)}
              onDelete={() => handleDeletePart(part.id)}
              onOpenProperties={() => setInspectedPart(part)}
              showPillBadges={showPillBadges}
              isSimulating={isSimulating}
              servoAngleDeg={servoAngleDeg}
              ledState={ledState}
              obstacleDistanceCm={obstacleDistanceCm}
              onPinHover={(pin) => {
                if (pin) {
                  const abs = getPinAbsolutePosition(
                    part.type,
                    pin.name,
                    part.top,
                    part.left,
                    part.rotate || 0,
                    part.id
                  );
                  setHoveredPin({ pin, partId: part.id, x: abs.x, y: abs.y });
                } else {
                  setHoveredPin(null);
                }
              }}
              onPinClick={(pin) => handlePinClick(part.id, pin)}
            />
          ))}

          {/* Component Properties Modal */}
          <ComponentPropertiesModal
            part={inspectedPart}
            onClose={() => setInspectedPart(null)}
            onRotate={(id) => handleRotatePart(id)}
            onDelete={(id) => handleDeletePart(id)}
            isSimulating={isSimulating}
          />

          {/* Pin Tooltip */}
          {hoveredPin && (
            <PinTooltip
              pin={hoveredPin.pin}
              partId={hoveredPin.partId}
              x={hoveredPin.x}
              y={hoveredPin.y}
            />
          )}

          {/* AI Ghost Cursor Overlay */}
          <GhostCursorOverlay cursorState={cursorState} />
        </div>

        {/* Marquee Box Selection Overlay */}
        {marquee && (
          <div
            style={{
              left: Math.min(marquee.startX, marquee.currX),
              top: Math.min(marquee.startY, marquee.currY),
              width: Math.abs(marquee.currX - marquee.startX),
              height: Math.abs(marquee.currY - marquee.startY)
            }}
            className="absolute pointer-events-none z-40 border-2 border-cyan-500 bg-cyan-500/15 rounded-sm"
          />
        )}

        {/* Multi-selection / Wire Selection Floating Pill (inside canvas area above SerialConsole) */}
        {(selectedPartIds.length > 1 || selectedWireIdx !== null) && (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute top-3 left-3 z-30 flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-white/95 dark:bg-studio-900/95 border border-cyan-300 dark:border-cyan-700 shadow-lg text-xs"
          >
            <span className="font-mono font-semibold text-cyan-700 dark:text-cyan-300">
              {selectedWireIdx !== null
                ? 'Fil sélectionné'
                : `${selectedPartIds.length} composants sélectionnés — glisser pour déplacer`}
            </span>
            <button
              onClick={handleDeleteSelection}
              className="p-1 rounded text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
              title="Supprimer la sélection (Suppr)"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setSelectedPartIds([]);
                setSelectedWireIdx(null);
              }}
              className="text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline"
            >
              Désélectionner
            </button>
          </div>
        )}
      </div>

      {/* Bottom Drawer: Serial Monitor & Screen Thumbnail */}
      <SerialConsole
        logs={serialLogs}
        screenshotBase64={screenshotBase64}
        onClear={onClearSerial}
        isOpen={isSerialOpen}
        onToggle={() => setIsSerialOpen(!isSerialOpen)}
        height={serialHeight}
        onResizeHeight={handleResizeSerialHeight}
      />
    </div>
  );
};
