import React from 'react';
import {
  Bot,
  Box,
  Cpu,
  Layers,
  Code2,
  Columns,
  BoxSelect,
  Sparkles,
  Settings,
  Sun,
  Moon,
  Sliders,
  PanelRight,
  Columns2,
  BadgeDollarSign
} from 'lucide-react';
import { ViewMode } from './StudioHeader';

interface ActivityBarProps {
  isChatOpen: boolean;
  onToggleChat: () => void;
  isDrawerOpen: boolean;
  onToggleDrawer: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  isCodeOpen: boolean;
  onToggleCode: () => void;
  onOpenCad?: () => void;
  isCadActive?: boolean;
  rightLayoutMode?: 'tabbed' | 'split3d';
  onSwitchRightLayoutMode?: () => void;
  mcpCount?: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenPricing?: () => void;
}

export const ActivityBar: React.FC<ActivityBarProps> = ({
  isChatOpen,
  onToggleChat,
  isDrawerOpen,
  onToggleDrawer,
  viewMode,
  onViewModeChange,
  isCodeOpen,
  onToggleCode,
  onOpenCad,
  isCadActive = false,
  rightLayoutMode = 'tabbed',
  onSwitchRightLayoutMode,
  mcpCount = 0,
  theme,
  onToggleTheme,
  onOpenPricing
}) => {
  const isLight = theme === 'light';

  return (
    <aside
      className={`w-12 h-full flex flex-col justify-between items-center py-2 select-none border-r z-30 transition-colors ${
        isLight
          ? 'bg-[#f1f5f9] border-slate-200 text-slate-600'
          : 'bg-[#0b1120] border-studio-800 text-slate-400'
      }`}
    >
      {/* Top Group: Primary Navigation (VS Code / KNIME Style) */}
      <div className="flex flex-col items-center space-y-1 w-full">
        {/* AI Agent Panel Toggle */}
        <button
          onClick={onToggleChat}
          className={`relative w-10 h-10 flex items-center justify-center rounded-lg transition-colors group ${
            isChatOpen
              ? isLight
                ? 'bg-blue-100 text-blue-700 font-bold'
                : 'bg-studio-800 text-cyan-400 font-bold'
              : 'hover:bg-slate-200 dark:hover:bg-studio-800/60'
          }`}
          title="Agent IA & MCP Orchestrateur (Ouvrir / Fermer)"
        >
          {isChatOpen && (
            <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-blue-600 dark:bg-cyan-400 rounded-r" />
          )}
          <Bot className="w-5 h-5" />
          {mcpCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          )}
        </button>

        {/* KNIME Node Repository / Parts Drawer */}
        <button
          onClick={onToggleDrawer}
          className={`relative w-10 h-10 flex items-center justify-center rounded-lg transition-colors group ${
            isDrawerOpen
              ? isLight
                ? 'bg-blue-100 text-blue-700'
                : 'bg-studio-800 text-cyan-400'
              : 'hover:bg-slate-200 dark:hover:bg-studio-800/60'
          }`}
          title="Catalogue de Composants (KNIME Node Repository)"
        >
          {isDrawerOpen && (
            <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-blue-600 dark:bg-cyan-400 rounded-r" />
          )}
          <Box className="w-5 h-5" />
        </button>

        <div className="w-6 h-[1px] bg-slate-300 dark:bg-studio-800 my-1" />

        {/* 2D Circuit Canvas View */}
        <button
          onClick={() => onViewModeChange('circuit2d')}
          className={`relative w-10 h-10 flex items-center justify-center rounded-lg transition-colors ${
            viewMode === 'circuit2d'
              ? isLight
                ? 'bg-blue-100 text-blue-700'
                : 'bg-studio-800 text-cyan-400'
              : 'hover:bg-slate-200 dark:hover:bg-studio-800/60'
          }`}
          title="Vue 2D Circuit Hardware (Tinkercad / Wokwi)"
        >
          {viewMode === 'circuit2d' && (
            <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-blue-600 dark:bg-cyan-400 rounded-r" />
          )}
          <Cpu className="w-5 h-5" />
        </button>

        {/* Split View (2D + 3D) */}
        <button
          onClick={() => onViewModeChange('split')}
          className={`relative w-10 h-10 flex items-center justify-center rounded-lg transition-colors ${
            viewMode === 'split'
              ? isLight
                ? 'bg-blue-100 text-blue-700'
                : 'bg-studio-800 text-cyan-400'
              : 'hover:bg-slate-200 dark:hover:bg-studio-800/60'
          }`}
          title="Vue Couplée Split (2D Câblage + 3D Jumeau Numérique)"
        >
          {viewMode === 'split' && (
            <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-blue-600 dark:bg-cyan-400 rounded-r" />
          )}
          <Columns className="w-5 h-5" />
        </button>

        {/* 3D Twin Viewport */}
        <button
          onClick={() => onViewModeChange('twin3d')}
          className={`relative w-10 h-10 flex items-center justify-center rounded-lg transition-colors ${
            viewMode === 'twin3d'
              ? isLight
                ? 'bg-blue-100 text-blue-700'
                : 'bg-studio-800 text-cyan-400'
              : 'hover:bg-slate-200 dark:hover:bg-studio-800/60'
          }`}
          title="Vue Jumeau 3D Mécatronique (Three.js & CAO)"
        >
          {viewMode === 'twin3d' && (
            <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-blue-600 dark:bg-cyan-400 rounded-r" />
          )}
          <BoxSelect className="w-5 h-5" />
        </button>

        <div className="w-6 h-[1px] bg-slate-300 dark:bg-studio-800 my-1" />

        {/* Code Studio Panel Toggle */}
        <button
          onClick={onToggleCode}
          className={`relative w-10 h-10 flex items-center justify-center rounded-lg transition-colors ${
            isCodeOpen
              ? isLight
                ? 'bg-blue-100 text-blue-700'
                : 'bg-studio-800 text-cyan-400'
              : 'hover:bg-slate-200 dark:hover:bg-studio-800/60'
          }`}
          title="Code Studio (C++ / MicroPython / Blockly)"
        >
          {isCodeOpen && !isCadActive && (
            <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-blue-600 dark:bg-cyan-400 rounded-r" />
          )}
          <Code2 className="w-5 h-5" />
        </button>

        {/* CAD 3D Parametric Inspector Button */}
        {onOpenCad && (
          <button
            onClick={onOpenCad}
            className={`relative w-10 h-10 flex items-center justify-center rounded-lg transition-colors ${
              isCadActive
                ? isLight
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-studio-800 text-amber-400'
                : 'hover:bg-slate-200 dark:hover:bg-studio-800/60'
            }`}
            title="Inspecteur CAO 3D Paramétrique"
          >
            {isCadActive && (
              <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-amber-500 rounded-r" />
            )}
            <Sliders className="w-5 h-5" />
          </button>
        )}

        {/* Layout Mode Switcher: Unified Right Dock vs Side-by-Side 3D CAO */}
        {onSwitchRightLayoutMode && (
          <button
            onClick={onSwitchRightLayoutMode}
            className={`relative w-10 h-10 flex items-center justify-center rounded-lg transition-colors ${
              rightLayoutMode === 'tabbed'
                ? 'hover:bg-slate-200 dark:hover:bg-studio-800/60 text-cyan-600 dark:text-cyan-400'
                : 'hover:bg-slate-200 dark:hover:bg-studio-800/60 text-amber-600 dark:text-amber-400'
            }`}
            title={
              rightLayoutMode === 'tabbed'
                ? 'Layout Actif : Dock Unifié (Zéro Collision) — Cliquer pour Détacher CAO sur 3D'
                : 'Layout Actif : Côte-à-Côte 3D — Cliquer pour Intégrer CAO dans Dock IDE'
            }
          >
            {rightLayoutMode === 'tabbed' ? (
              <PanelRight className="w-4 h-4" />
            ) : (
              <Columns2 className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Bottom Group: Pricing, Settings & Theme */}
      <div className="flex flex-col items-center space-y-1 w-full">
        {/* Pricing Page Shortcut */}
        {onOpenPricing && (
          <button
            onClick={onOpenPricing}
            className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-950/60 transition-colors text-emerald-600 dark:text-emerald-400"
            title="Page Tarifs & Business Model (/pricing)"
          >
            <BadgeDollarSign className="w-4 h-4" />
          </button>
        )}

        {/* Toggle Theme Button */}
        <button
          onClick={onToggleTheme}
          className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-slate-200 dark:hover:bg-studio-800/60 transition-colors text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
          title={isLight ? 'Activer Mode Sombre' : 'Activer Mode Clair'}
        >
          {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  );
};
