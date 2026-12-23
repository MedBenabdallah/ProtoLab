import React from 'react';
import {
  Play,
  Square,
  Cpu,
  RotateCcw,
  Gauge,
  Clapperboard,
  BadgeDollarSign
} from 'lucide-react';

export type ViewMode = 'circuit2d' | 'split' | 'twin3d';

interface StudioHeaderProps {
  isSimulating: boolean;
  onToggleSimulation: () => void;
  lintStatus: 'ok' | 'error' | 'idle';
  buildStatus: 'ok' | 'error' | 'pending';
  mechanicalStatus: 'nominal' | 'warning' | 'overload';
  onSelectPreset: (presetId: string) => void;
  onResetWorkspace: () => void;
  // Optional legacy props for backwards compatibility with call sites
  viewMode?: ViewMode;
  onViewModeChange?: (mode: ViewMode) => void;
  onTriggerGhostCursorTest?: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  isAutoDemoRunning?: boolean;
  autoDemoSeconds?: number;
  onToggleAutoDemo?: () => void;
  onOpenPricing?: () => void;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  isSimulating,
  onToggleSimulation,
  lintStatus,
  buildStatus,
  mechanicalStatus,
  onSelectPreset,
  onResetWorkspace,
  isAutoDemoRunning = false,
  autoDemoSeconds = 0,
  onToggleAutoDemo,
  onOpenPricing
}) => {
  return (
    <header className="h-14 bg-white dark:bg-studio-900 border-b border-slate-200 dark:border-studio-800 px-4 flex items-center justify-between z-30 select-none transition-colors duration-150 shadow-sm">
      {/* Brand & Clean Title: ProtoLab */}
      <div className="flex items-center space-x-2.5">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 shadow-md shadow-blue-500/20 text-white font-bold text-base">
          <Cpu className="w-5 h-5 text-white" />
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
            Proto<span className="text-blue-600 dark:text-cyan-400">Lab</span>
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-50 dark:bg-cyan-950/80 border border-blue-200 dark:border-cyan-700/60 text-blue-700 dark:text-cyan-400 font-medium font-mono">
            V0
          </span>
        </div>
      </div>

      {/* Status Badges (Lint, Build, Mechanical Coupling) */}
      <div className="hidden md:flex items-center space-x-2 text-[11px] font-mono">
        <div
          className={`flex items-center space-x-1 px-2 py-1 rounded border ${
            lintStatus === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-400'
              : lintStatus === 'error'
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-400'
              : 'bg-slate-100 dark:bg-studio-850 border-slate-200 dark:border-studio-700 text-slate-600 dark:text-slate-400'
          }`}
          title="Statut Wokwi Lint"
        >
          <span className="text-slate-500">Lint:</span>
          <span className="font-semibold">{lintStatus.toUpperCase()}</span>
        </div>

        <div
          className={`flex items-center space-x-1 px-2 py-1 rounded border ${
            buildStatus === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-400'
              : buildStatus === 'pending'
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-400'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-400'
          }`}
          title="Statut Compilation Arduino-CLI"
        >
          <span className="text-slate-500">Build:</span>
          <span className="font-semibold">{buildStatus.toUpperCase()}</span>
        </div>

        <div
          className={`flex items-center space-x-1 px-2 py-1 rounded border ${
            mechanicalStatus === 'nominal'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-400'
              : mechanicalStatus === 'warning'
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-700 dark:text-amber-400'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-400'
          }`}
          title="Couplage Mécatronique (Couple vs Moteur)"
        >
          <Gauge className="w-3 h-3" />
          <span className="text-slate-500">Couple:</span>
          <span className="font-semibold">{mechanicalStatus.toUpperCase()}</span>
        </div>
      </div>

      {/* Right Controls: Pricing, Auto-Demo, Presets, Reset Workspace, Run/Stop Simulation */}
      <div className="flex items-center space-x-2">
        {/* Standalone Pricing Page Link */}
        {onOpenPricing && (
          <button
            onClick={onOpenPricing}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 transition-colors shadow-sm"
            title="Voir la page Tarifs & Business Model (/pricing)"
          >
            <BadgeDollarSign className="w-3.5 h-3.5" />
            <span>Tarifs</span>
          </button>
        )}

        {/* 1-Click 75s Hult Pitch Auto-Demo Button */}
        {onToggleAutoDemo && (
          <button
            onClick={onToggleAutoDemo}
            className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all shadow-sm border ${
              isAutoDemoRunning
                ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-500 animate-pulse shadow-rose-500/25'
                : 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white border-cyan-500/40 shadow-cyan-500/20'
            }`}
            title="Lancer la séquence Auto-Démo de 75 secondes pour enregistrer la vidéo du pitch"
          >
            {isAutoDemoRunning ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span className="font-mono">
                  Stop ({Math.floor(autoDemoSeconds / 60)}:{String(autoDemoSeconds % 60).padStart(2, '0')} / 1:15)
                </span>
              </>
            ) : (
              <>
                <Clapperboard className="w-3.5 h-3.5" />
                <span>Auto-Démo 75s</span>
              </>
            )}
          </button>
        )}

        {/* Preset Selector */}
        <select
          onChange={(e) => e.target.value && onSelectPreset(e.target.value)}
          defaultValue=""
          className="bg-slate-50 dark:bg-studio-950 text-slate-700 dark:text-slate-300 text-xs border border-slate-200 dark:border-studio-800 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-blue-500 dark:focus:border-cyan-500 cursor-pointer shadow-sm"
        >
          <option value="" disabled>
            ⚡ Presets Démo...
          </option>
          <option value="smart_barrier">Preset 1 : Barrière Intelligente (HC-SR04 + Servo)</option>
          <option value="robotic_arm">Preset 2 : Bras Robotisé (Potentiomètre + E-Stop)</option>
          <option value="rover_obstacle">Preset 3 (Étudiant) : Rover Éviteur d'Obstacles (Labyrinthe 3D)</option>
          <option value="rover_line_follower">Preset 4 (Étudiant) : Robot Suiveur de Ligne (Tracé au Curseur & PID)</option>
          <option value="seven_segment_counter">Preset 5 (Étudiant) : Compteur 7 Segments & Bouton Poussoir</option>
        </select>

        {/* Reset Workspace */}
        <button
          onClick={onResetWorkspace}
          className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 bg-slate-50 dark:bg-transparent hover:bg-slate-100 dark:hover:bg-studio-800 border border-slate-200 dark:border-studio-800 transition-colors shadow-sm"
          title="Réinitialiser l'espace de travail"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* Run / Stop Simulation */}
        <button
          onClick={onToggleSimulation}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all shadow-sm ${
            isSimulating
              ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-500/20'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20'
          }`}
        >
          {isSimulating ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Stop Sim</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Run Simulation</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
