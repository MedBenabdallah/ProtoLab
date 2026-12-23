import React from 'react';
import { PinInfo } from '../../types/catalog';

interface PinTooltipProps {
  pin: PinInfo;
  partId: string;
  x: number;
  y: number;
}

export const PinTooltip: React.FC<PinTooltipProps> = ({ pin, partId, x, y }) => {
  return (
    <div
      className="absolute pointer-events-none z-50 transform -translate-x-1/2 -translate-y-full mb-2 px-2 py-1 rounded bg-slate-900/95 border border-cyan-500/60 shadow-xl shadow-cyan-950/50 backdrop-blur-sm text-center"
      style={{ left: x, top: y }}
    >
      <div className="flex items-center space-x-1 text-[10px] font-mono text-cyan-300 font-bold whitespace-nowrap">
        <span>{partId}:</span>
        <span className="text-white">{pin.name}</span>
      </div>
      {pin.description && (
        <div className="text-[9px] text-slate-400 font-sans whitespace-nowrap">
          {pin.description}
        </div>
      )}
      {/* Downward triangle arrow */}
      <div className="absolute left-1/2 -bottom-1 -translate-x-1/2 w-2 h-2 bg-slate-900 border-r border-b border-cyan-500/60 transform rotate-45" />
    </div>
  );
};
