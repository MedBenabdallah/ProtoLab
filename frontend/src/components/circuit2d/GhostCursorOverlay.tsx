import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, MousePointer, Waypoints } from 'lucide-react';

export interface GhostCursorState {
  visible: boolean;
  x: number;
  y: number;
  actionText: string;
  isDragging?: boolean;
  draggedPartType?: string;
  isClicking?: boolean;
  durationMs?: number;
}

interface GhostCursorOverlayProps {
  cursorState: GhostCursorState;
}

export const GhostCursorOverlay: React.FC<GhostCursorOverlayProps> = ({ cursorState }) => {
  if (!cursorState.visible) return null;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-visible z-50">
      <motion.div
        initial={false}
        animate={{
          x: cursorState.x,
          y: cursorState.y
        }}
        transition={{
          type: 'tween',
          ease: [0.22, 1, 0.36, 1],
          duration: (cursorState.durationMs ?? 180) / 1000
        }}
        className="absolute top-0 left-0"
      >
        {/* Pointer SVG Icon */}
        <div className="relative">
          <svg
            className="w-6 h-6 text-purple-400 drop-shadow-[0_2px_10px_rgba(168,85,247,0.7)]"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M3 3l7 18 3-7 7-3L3 3z" />
          </svg>

          {/* Click Ripple Effect */}
          {cursorState.isClicking && (
            <motion.div
              key={`${cursorState.x}-${cursorState.y}`}
              initial={{ scale: 0.25, opacity: 0.95 }}
              animate={{ scale: 2.1, opacity: 0 }}
              transition={{ duration: 0.32, ease: 'easeOut' }}
              className="absolute -top-3 -left-3 w-12 h-12 rounded-full border-2 border-purple-400 bg-purple-500/20"
            />
          )}

          {/* AI Agent Floating Badge */}
          <div className="absolute left-6 top-1 flex flex-col items-start space-y-1">
            <div className="flex items-center space-x-1.5 px-2 py-0.5 rounded-full bg-slate-900/90 border border-purple-500/80 shadow-lg shadow-purple-950/70 backdrop-blur-md">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-ping" />
              <span className="text-[10px] font-bold tracking-wider text-purple-300 font-mono">
                AI AGENT
              </span>
            </div>

            {/* Action Text */}
            {cursorState.actionText && (
              <div className="px-2 py-0.5 rounded bg-slate-950/95 border border-slate-800 text-[10px] font-mono text-cyan-300 whitespace-nowrap shadow-md">
                {cursorState.actionText}
              </div>
            )}

            {/* Mini preview of dragged part if dragging */}
            {cursorState.isDragging && cursorState.draggedPartType && (
              <div className="mt-1 px-2 py-1 rounded bg-purple-950/80 border border-purple-400/60 text-[9px] font-mono text-white shadow-xl flex items-center space-x-1">
                <Sparkles className="w-3 h-3 text-yellow-300 animate-spin" />
                <span>{cursorState.draggedPartType}</span>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
