import React, { useState, useMemo } from 'react';
import { CatalogPart, ComponentCategory } from '../../types/catalog';
import { getAllCatalogParts } from '../../utils/catalog';
import { PartCard } from './PartCard';
import { ResizeHandle } from '../common/ResizeHandle';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Package,
  Layers,
  Sparkles,
  X
} from 'lucide-react';

interface PartsDrawerProps {
  isOpen: boolean;
  onToggle: () => void;
  highlightedPartType?: string;
  onAddPart?: (partType: string) => void;
  width?: number;
  onResizeWidth?: (newWidth: number) => void;
}

const CATEGORIES: { id: ComponentCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'mcu', label: 'MCU' },
  { id: 'leds', label: 'LEDs' },
  { id: 'displays', label: 'Écrans' },
  { id: 'inputs', label: 'Entrées' },
  { id: 'sensors', label: 'Capteurs' },
  { id: 'actuators', label: 'Moteurs' },
  { id: 'passives', label: 'Passifs' }
];

export const PartsDrawer: React.FC<PartsDrawerProps> = ({
  isOpen,
  onToggle,
  highlightedPartType,
  onAddPart,
  width = 320,
  onResizeWidth
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ComponentCategory | 'all'>('all');

  const allParts = useMemo(() => getAllCatalogParts(), []);

  const filteredParts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return allParts.filter((p) => {
      const matchCat = activeCategory === 'all' || p.category === activeCategory;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [allParts, activeCategory, searchQuery]);

  return (
    <aside
      style={{ width: isOpen ? `${width}px` : '48px' }}
      className="relative flex-shrink-0 flex flex-col bg-white dark:bg-studio-900 border-r border-slate-200 dark:border-studio-800 transition-[width] duration-75 z-20 select-none shadow-sm"
    >
      {/* Top Accent line: Hardware Catalog Signature */}
      <div className="h-[2px] w-full bg-gradient-to-r from-emerald-500 to-teal-400" />

      {/* Header bar / Toggle */}
      <div className="h-12 border-b border-slate-200 dark:border-studio-800 px-3 flex items-center justify-between bg-slate-50/50 dark:bg-studio-900">
        {isOpen ? (
          <div className="flex items-center space-x-2">
            <Package className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Catalogue Composants
            </span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 dark:bg-studio-800 text-slate-600 dark:text-slate-400 font-mono">
              {allParts.length}
            </span>
          </div>
        ) : (
          <Package className="w-5 h-5 text-blue-600 dark:text-cyan-400 mx-auto" />
        )}

        <button
          onClick={onToggle}
          className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-studio-800 transition-colors"
          title={isOpen ? 'Replier le tiroir' : 'Déplier le tiroir de composants'}
        >
          {isOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>

      {isOpen && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Search Box */}
          <div className="p-2.5 border-b border-slate-200 dark:border-studio-800/80">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher parmi 55+ composants..."
                className="w-full bg-slate-50 dark:bg-studio-950 text-slate-800 dark:text-slate-200 text-xs pl-8 pr-7 py-1.5 rounded-md border border-slate-200 dark:border-studio-800 focus:outline-none focus:border-blue-500 dark:focus:border-cyan-500 placeholder-slate-400 dark:placeholder-slate-500 font-sans shadow-inner"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* Category Tabs */}
          <div className="px-2 py-1.5 flex items-center space-x-1 overflow-x-auto border-b border-slate-200 dark:border-studio-800/60 no-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-blue-50 dark:bg-cyan-950 text-blue-700 dark:text-cyan-400 border border-blue-200 dark:border-cyan-800/60 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-studio-850'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Parts List Grid */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {filteredParts.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">
                Aucun composant correspondant à « {searchQuery} »
              </div>
            ) : (
              filteredParts.map((part) => (
                <PartCard
                  key={part.type}
                  part={part}
                  isHighlighted={highlightedPartType === part.type}
                  onSelect={(p) => onAddPart?.(p.type)}
                />
              ))
            )}
          </div>

          {/* Quick Help Footer */}
          <div className="p-2 border-t border-slate-200 dark:border-studio-800 text-[10px] text-slate-500 flex items-center justify-between bg-slate-50 dark:bg-studio-950">
            <span>💡 Glisser sur le canvas 2D</span>
            <span className="font-mono text-blue-600 dark:text-cyan-500/80 font-medium">@wokwi/elements</span>
          </div>
        </div>
      )}

      {/* Resizable Right Handle when open */}
      {isOpen && onResizeWidth && (
        <div className="absolute top-0 -right-1 bottom-0 z-30">
          <ResizeHandle
            direction="col"
            onResize={(delta) => onResizeWidth(Math.max(240, Math.min(520, width + delta)))}
            onReset={() => onResizeWidth(320)}
            tooltip="Ajuster la largeur du tiroir à composants • Double-clic pour réinitialiser"
          />
        </div>
      )}
    </aside>
  );
};
