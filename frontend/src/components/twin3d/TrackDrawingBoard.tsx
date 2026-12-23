import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { Play, RotateCcw, Check, X, Pencil, Sparkles } from 'lucide-react';

interface TrackDrawingBoardProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyTrack: (points: THREE.Vector3[], launchRobot: boolean) => void;
  onSelectPreset: (preset: 'figure8' | 'oval' | 'slalom') => void;
}

export const TrackDrawingBoard: React.FC<TrackDrawingBoardProps> = ({
  isOpen,
  onClose,
  onApplyTrack,
  onSelectPreset
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [points, setPoints] = useState<Array<{ x: number; y: number }>>([]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear and draw white competition arena canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle arena grid
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 1;
    const step = 28;
    for (let x = 0; x < canvas.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Center reference cross
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.moveTo(0, canvas.height / 2);
    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw active black track line (high contrast for IR line sensors)
    if (points.length > 1) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
      ctx.shadowBlur = 4;

      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Start Marker (Green)
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(points[0].x, points[0].y, 7, 0, Math.PI * 2);
      ctx.fill();

      // End Marker (Amber)
      const last = points[points.length - 1];
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(last.x, last.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [isOpen, points]);

  if (!isOpen) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setIsDrawing(true);
    setPoints([{ x, y }]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setPoints((prev) => {
      const last = prev[prev.length - 1];
      if (last) {
        const dist = Math.hypot(x - last.x, y - last.y);
        if (dist < 8) return prev; // Avoid duplicate points
      }
      return [...prev, { x, y }];
    });
  };

  const handlePointerUp = () => {
    setIsDrawing(false);
  };

  // Convert 2D canvas coordinates to 3D world coordinates
  const convertTo3DPoints = (): THREE.Vector3[] => {
    const canvas = canvasRef.current;
    if (!canvas || points.length < 4) return [];

    const w = canvas.width;
    const h = canvas.height;
    const scaleArena = 8.5; // Arena diameter in meters

    return points.map((p) => {
      const normX = (p.x / w - 0.5) * scaleArena;
      const normZ = (p.y / h - 0.5) * scaleArena;
      return new THREE.Vector3(normX, 0.005, normZ);
    });
  };

  const handleApplyAndLaunch = () => {
    const pts3D = convertTo3DPoints();
    if (pts3D.length >= 4) {
      onApplyTrack(pts3D, true);
      onClose();
    }
  };

  const handleClear = () => {
    setPoints([]);
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-studio-900 border border-slate-200 dark:border-studio-800 rounded-xl shadow-2xl p-4 max-w-lg w-full space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-studio-800 pb-2.5">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded-lg bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Dessinateur de Piste Interactif
              </h3>
              <p className="text-[11px] text-slate-500">
                Tracez votre circuit avec la souris. Le robot s'élancera dessus avec le contrôle PID !
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Presets Bar */}
        <div className="flex items-center justify-between text-xs bg-slate-50 dark:bg-studio-950 p-2 rounded-lg border border-slate-200 dark:border-studio-800">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center space-x-1">
            <Sparkles className="w-3.5 h-3.5 text-cyan-500" />
            <span>Circuits types :</span>
          </span>
          <div className="flex space-x-1.5">
            <button
              onClick={() => {
                onSelectPreset('figure8');
                onClose();
              }}
              className="px-2 py-1 rounded text-[11px] font-medium bg-white dark:bg-studio-800 border border-slate-200 dark:border-studio-700 hover:bg-slate-100 dark:hover:bg-studio-700 text-slate-700 dark:text-slate-200"
            >
              Circuit en 8
            </button>
            <button
              onClick={() => {
                onSelectPreset('oval');
                onClose();
              }}
              className="px-2 py-1 rounded text-[11px] font-medium bg-white dark:bg-studio-800 border border-slate-200 dark:border-studio-700 hover:bg-slate-100 dark:hover:bg-studio-700 text-slate-700 dark:text-slate-200"
            >
              Ovale
            </button>
            <button
              onClick={() => {
                onSelectPreset('slalom');
                onClose();
              }}
              className="px-2 py-1 rounded text-[11px] font-medium bg-white dark:bg-studio-800 border border-slate-200 dark:border-studio-700 hover:bg-slate-100 dark:hover:bg-studio-700 text-slate-700 dark:text-slate-200"
            >
              Slalom
            </button>
          </div>
        </div>

        {/* Interactive Drawing HTML5 Canvas (White Arena Canvas) */}
        <div className="relative border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden flex justify-center bg-white shadow-inner">
          <canvas
            ref={canvasRef}
            width={440}
            height={320}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="cursor-crosshair touch-none bg-white"
          />
          {points.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-slate-400 space-y-1">
              <Pencil className="w-7 h-7 text-cyan-600/60 animate-pulse" />
              <span className="text-xs font-semibold text-slate-600">
                Cliquez et glissez ici pour dessiner
              </span>
              <span className="text-[10px] text-slate-400">
                (Faites une boucle fermée pour un circuit continu)
              </span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center space-x-2 text-[11px] text-slate-500 font-mono">
            <span>Points : {points.length}</span>
            {points.length >= 4 && (
              <span className="text-emerald-500 font-bold flex items-center space-x-0.5">
                <Check className="w-3.5 h-3.5" />
                <span>Tracé prêt</span>
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleClear}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-studio-800 dark:hover:bg-studio-700 text-slate-700 dark:text-slate-300 flex items-center space-x-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Effacer</span>
            </button>

            <button
              onClick={handleApplyAndLaunch}
              disabled={points.length < 4}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white shadow-md flex items-center space-x-1.5 transition-all"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Lancer le Robot sur mon Circuit</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
