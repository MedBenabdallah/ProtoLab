import React from 'react';
import { CatalogPart } from '../../types/catalog';
import {
  Cpu,
  Sun,
  Tv,
  ToggleLeft,
  Activity,
  Cog,
  Zap
} from 'lucide-react';

interface PartCardProps {
  part: CatalogPart;
  isHighlighted?: boolean;
  onSelect?: (part: CatalogPart) => void;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  mcu: <Cpu className="w-4 h-4 text-blue-600 dark:text-cyan-400" />,
  leds: <Sun className="w-4 h-4 text-amber-500 dark:text-yellow-400" />,
  displays: <Tv className="w-4 h-4 text-indigo-600 dark:text-blue-400" />,
  inputs: <ToggleLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
  sensors: <Activity className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
  actuators: <Cog className="w-4 h-4 text-orange-600 dark:text-orange-400" />,
  passives: <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
};

export const PartCard: React.FC<PartCardProps> = ({ part, isHighlighted, onSelect }) => {
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ partType: part.type }));
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onClick={() => onSelect?.(part)}
      className={`group relative flex flex-col p-2.5 rounded-lg border transition-all duration-200 cursor-grab active:cursor-grabbing select-none ${
        isHighlighted
          ? 'bg-purple-50 dark:bg-purple-950/50 border-purple-400 dark:border-purple-500 ring-2 ring-purple-400/50 dark:ring-purple-500/50 scale-[1.02] shadow-md'
          : 'bg-slate-50/80 hover:bg-white dark:bg-studio-900/80 dark:hover:bg-studio-850 border-slate-200 dark:border-studio-800 hover:border-blue-300 dark:hover:border-studio-700 shadow-sm'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center space-x-1.5">
          {CATEGORY_ICONS[part.category] || <Cpu className="w-4 h-4 text-slate-400" />}
          <span className="text-[11px] font-semibold text-slate-900 dark:text-slate-200 truncate max-w-[130px]">
            {part.name}
          </span>
        </div>
        <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-slate-100 dark:bg-studio-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-studio-700/50">
          {part.pinInfo.length} pins
        </span>
      </div>

      {/* Description */}
      <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-tight mb-2">
        {part.description}
      </p>

      {/* Visual Component Preview */}
      <div className="h-14 w-full bg-white dark:bg-studio-950/90 rounded border border-slate-200 dark:border-studio-800/80 flex items-center justify-center overflow-hidden relative shadow-inner">
        <div
          className="pointer-events-none transform origin-center transition-transform group-hover:scale-105"
          style={{
            transform: `scale(${Math.min(0.25, 45 / Math.max(part.width, part.height, 40))})`
          }}
        >
          {React.createElement(part.type, {
            ...part.defaultAttrs,
            style: { display: 'block' }
          })}
        </div>
      </div>

      {/* Footer Tag */}
      <div className="mt-1.5 flex items-center justify-between text-[9px] text-slate-500 font-mono">
        <span className="truncate max-w-[100px]">{part.type}</span>
        <span className="text-blue-600 dark:text-cyan-500 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
          Glisser +
        </span>
      </div>
    </div>
  );
};
