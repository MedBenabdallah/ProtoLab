import React from 'react';
import { CadParams, MechanicalStats, Template3D } from '../../types/cad';
import { computeMechanicalStats } from '../../utils/cadPhysics';
import {
  Sliders,
  Scale,
  Gauge,
  AlertTriangle,
  CheckCircle2,
  MoveHorizontal,
  ChevronRight,
  ChevronLeft,
  PanelRight,
  Columns2
} from 'lucide-react';

interface CadInspectorProps {
  params: CadParams;
  onChange: (updated: CadParams) => void;
  obstacleDistanceCm: number;
  onObstacleDistanceChange: (distCm: number) => void;
  template: Template3D;
  onTemplateChange?: (t: Template3D) => void;
  width?: number;
  isOpen?: boolean;
  onToggle?: () => void;
  embeddedInDock?: boolean;
  onSwitchLayoutMode?: () => void;
}

export const CadInspector: React.FC<CadInspectorProps> = ({
  params,
  onChange,
  obstacleDistanceCm,
  onObstacleDistanceChange,
  template,
  onTemplateChange,
  width = 275,
  isOpen = true,
  onToggle,
  embeddedInDock = false,
  onSwitchLayoutMode
}) => {
  const isRover = template === 'rover_obstacle' || template === 'rover_line_follower';
  const isSevenSeg = template === 'seven_segment_counter';
  const stats: MechanicalStats = computeMechanicalStats(params, template);

  const handleSliderChange = (key: keyof CadParams, value: number) => {
    onChange({
      ...params,
      [key]: value
    });
  };

  if (!embeddedInDock && !isOpen) {
    return (
      <div
        className="w-9 h-full flex-shrink-0 flex flex-col items-center py-2 bg-white dark:bg-studio-900 border-l border-slate-200 dark:border-studio-800 select-none z-20"
        title="Déplier l'Inspecteur CAO Paramétrique"
      >
        <button
          onClick={onToggle}
          className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-studio-800 transition-colors"
          title="Déplier l'Inspecteur CAO Paramétrique"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <Sliders className="w-4 h-4 text-amber-500 mt-3" />
        <span
          style={{ writingMode: 'vertical-rl' }}
          className="mt-3 text-[10px] font-mono font-semibold tracking-wider text-slate-500 dark:text-slate-400 rotate-180"
        >
          CAO 3D
        </span>
      </div>
    );
  }

  return (
    <div
      style={embeddedInDock ? { width: '100%' } : { width: `${width}px` }}
      className={`h-full flex-shrink-0 flex flex-col bg-white dark:bg-studio-900 text-xs select-none z-20 transition-colors duration-150 overflow-hidden ${
        embeddedInDock ? '' : 'border-l border-slate-200 dark:border-studio-800 shadow-sm'
      }`}
    >
      {/* Top Accent line: Mechanical Engineering Signature */}
      {!embeddedInDock && <div className="h-[2px] w-full bg-gradient-to-r from-amber-500 to-orange-500" />}

      {/* Header */}
      <div className="h-11 border-b border-slate-200 dark:border-studio-800 px-3 flex items-center justify-between bg-slate-50/50 dark:bg-studio-900 flex-shrink-0">
        <div className="flex items-center space-x-1.5 min-w-0">
          <Sliders className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
          <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
            Inspecteur CAO 3D
          </span>
        </div>
        <div className="flex items-center space-x-1 flex-shrink-0">
          {onSwitchLayoutMode && (
            <button
              onClick={onSwitchLayoutMode}
              className="flex items-center space-x-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors"
              title={
                embeddedInDock
                  ? 'Détacher l’Inspecteur CAO à côté de la vue 3D'
                  : 'Intégrer l’Inspecteur CAO dans le Dock IDE à droite (zéro collision)'
              }
            >
              {embeddedInDock ? <Columns2 className="w-3 h-3" /> : <PanelRight className="w-3 h-3" />}
              <span>{embeddedInDock ? 'Sur 3D' : 'Dock IDE'}</span>
            </button>
          )}
          {!embeddedInDock && onToggle && (
            <button
              onClick={onToggle}
              className="p-1 rounded text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-studio-800 transition-colors"
              title="Replier l'Inspecteur CAO"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Template Selector (4 Templates: 2 Industry + 2 Student Rovers) */}
        <div>
          <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1.5 block">
            Gabarit Mécatronique 3D
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => onTemplateChange?.('smart_barrier')}
              className={`p-1.5 rounded border text-[11px] font-medium transition-colors ${
                template === 'smart_barrier'
                  ? 'bg-blue-50 dark:bg-cyan-950 border-blue-300 dark:border-cyan-700 text-blue-700 dark:text-cyan-300 font-semibold'
                  : 'bg-slate-50 dark:bg-studio-950 border-slate-200 dark:border-studio-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Barrière Auto
            </button>
            <button
              onClick={() => onTemplateChange?.('robotic_arm_single')}
              className={`p-1.5 rounded border text-[11px] font-medium transition-colors ${
                template === 'robotic_arm_single'
                  ? 'bg-blue-50 dark:bg-cyan-950 border-blue-300 dark:border-cyan-700 text-blue-700 dark:text-cyan-300 font-semibold'
                  : 'bg-slate-50 dark:bg-studio-950 border-slate-200 dark:border-studio-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Bras 1-Axe
            </button>
            <button
              onClick={() => onTemplateChange?.('rover_obstacle')}
              className={`p-1.5 rounded border text-[11px] font-medium transition-colors ${
                template === 'rover_obstacle'
                  ? 'bg-blue-50 dark:bg-cyan-950 border-blue-300 dark:border-cyan-700 text-blue-700 dark:text-cyan-300 font-semibold'
                  : 'bg-slate-50 dark:bg-studio-950 border-slate-200 dark:border-studio-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Rover Radar
            </button>
            <button
              onClick={() => onTemplateChange?.('rover_line_follower')}
              className={`p-1.5 rounded border text-[11px] font-medium transition-colors ${
                template === 'rover_line_follower'
                  ? 'bg-blue-50 dark:bg-cyan-950 border-blue-300 dark:border-cyan-700 text-blue-700 dark:text-cyan-300 font-semibold'
                  : 'bg-slate-50 dark:bg-studio-950 border-slate-200 dark:border-studio-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Suiveur Ligne
            </button>
            <button
              onClick={() => onTemplateChange?.('seven_segment_counter')}
              className={`col-span-2 p-1.5 rounded border text-[11px] font-medium transition-colors ${
                template === 'seven_segment_counter'
                  ? 'bg-blue-50 dark:bg-cyan-950 border-blue-300 dark:border-cyan-700 text-blue-700 dark:text-cyan-300 font-semibold'
                  : 'bg-slate-50 dark:bg-studio-950 border-slate-200 dark:border-studio-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Compteur 7-Seg & Bouton
            </button>
          </div>
        </div>

        {/* 3D Obstacle Distance Slider (Bidirectional 3D -> Electronic test) */}
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-studio-950 border border-blue-100 dark:border-cyan-900/40 space-y-1.5 shadow-sm">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-blue-700 dark:text-cyan-300 font-semibold flex items-center space-x-1">
              <MoveHorizontal className="w-3.5 h-3.5" />
              <span>Position Obstacle 3D</span>
            </span>
            <span className="font-mono text-blue-600 dark:text-cyan-400 font-bold">
              {Math.round(obstacleDistanceCm)} cm
            </span>
          </div>
          <input
            type="range"
            min="2"
            max="40"
            step="1"
            value={obstacleDistanceCm}
            onChange={(e) => onObstacleDistanceChange(Number(e.target.value))}
            className="w-full accent-blue-600 dark:accent-cyan-400 h-1.5 bg-slate-200 dark:bg-studio-800 rounded-lg cursor-pointer"
          />
          <div className="flex justify-between text-[9px] text-slate-500 font-mono">
            <span>2 cm (Déclenchement)</span>
            <span className="text-amber-600 dark:text-amber-400">Seuil: 20 cm</span>
            <span>40 cm (Repos)</span>
          </div>
        </div>

        {/* CAD Sliders */}
        <div className="space-y-3">
          {/* Arm Length / Wheel Diameter */}
          <div>
            <div className="flex justify-between text-slate-700 dark:text-slate-300 mb-1">
              <span>{isRover ? 'Diamètre roues / Voie :' : 'Longueur du bras :'}</span>
              <span className="font-mono text-blue-600 dark:text-cyan-400 font-semibold">{params.armLengthMm} mm</span>
            </div>
            <input
              type="range"
              min="60"
              max="300"
              step="5"
              value={params.armLengthMm}
              onChange={(e) => handleSliderChange('armLengthMm', Number(e.target.value))}
              className="w-full accent-blue-600 dark:accent-cyan-400 h-1.5 bg-slate-200 dark:bg-studio-950 rounded cursor-pointer"
            />
          </div>

          {/* Mount Height / Ground Clearance */}
          <div>
            <div className="flex justify-between text-slate-700 dark:text-slate-300 mb-1">
              <span>{isRover ? 'Garde au sol châssis :' : 'Hauteur du support :'}</span>
              <span className="font-mono text-blue-600 dark:text-cyan-400 font-semibold">{params.mountHeightMm} mm</span>
            </div>
            <input
              type="range"
              min="40"
              max="150"
              step="5"
              value={params.mountHeightMm}
              onChange={(e) => handleSliderChange('mountHeightMm', Number(e.target.value))}
              className="w-full accent-blue-600 dark:accent-cyan-400 h-1.5 bg-slate-200 dark:bg-studio-950 rounded cursor-pointer"
            />
          </div>

          {/* Arm Thickness / Chassis Thickness */}
          <div>
            <div className="flex justify-between text-slate-700 dark:text-slate-300 mb-1">
              <span>{isRover ? 'Épaisseur du châssis :' : 'Épaisseur du profilé :'}</span>
              <span className="font-mono text-blue-600 dark:text-cyan-400 font-semibold">{params.armThicknessMm} mm</span>
            </div>
            <input
              type="range"
              min="3"
              max="15"
              step="1"
              value={params.armThicknessMm}
              onChange={(e) => handleSliderChange('armThicknessMm', Number(e.target.value))}
              className="w-full accent-blue-600 dark:accent-cyan-400 h-1.5 bg-slate-200 dark:bg-studio-950 rounded cursor-pointer"
            />
          </div>

          {/* Payload / Battery Mass */}
          <div>
            <div className="flex justify-between text-slate-700 dark:text-slate-300 mb-1">
              <span>{isRover ? 'Masse batterie & charge :' : 'Charge en bout de bras :'}</span>
              <span className="font-mono text-blue-600 dark:text-cyan-400 font-semibold">{params.payloadGrams} g</span>
            </div>
            <input
              type="range"
              min="0"
              max="150"
              step="5"
              value={params.payloadGrams}
              onChange={(e) => handleSliderChange('payloadGrams', Number(e.target.value))}
              className="w-full accent-blue-600 dark:accent-cyan-400 h-1.5 bg-slate-200 dark:bg-studio-950 rounded cursor-pointer"
            />
          </div>
        </div>

        {/* Real-time Physical / Torque Estimator */}
        <div className="border border-slate-200 dark:border-studio-800 rounded-lg p-3 bg-slate-50/70 dark:bg-studio-950/80 space-y-2 shadow-sm">
          <div className="flex items-center justify-between text-slate-800 dark:text-slate-300 font-semibold">
            <span className="flex items-center space-x-1.5">
              <Scale className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>Bilan Mécanique & Couple</span>
            </span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono uppercase ${
                stats.status === 'nominal'
                  ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                  : stats.status === 'warning'
                  ? 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                  : 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'
              }`}
            >
              {stats.status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
            <div className="bg-white dark:bg-studio-900 p-1.5 rounded border border-slate-200 dark:border-studio-800">
              <div className="text-[10px] text-slate-500">
                {isRover ? 'Masse Châssis' : isSevenSeg ? 'Masse Module' : 'Masse estimée'}
              </div>
              <div className="text-slate-800 dark:text-slate-200 font-bold">{stats.totalMassGrams} g</div>
            </div>
            <div className="bg-white dark:bg-studio-900 p-1.5 rounded border border-slate-200 dark:border-studio-800">
              <div className="text-[10px] text-slate-500">
                {isRover ? 'Couple Traction' : isSevenSeg ? 'Force Clic' : 'Couple requis'}
              </div>
              <div className="text-slate-800 dark:text-slate-200 font-bold">{stats.requiredTorqueNm} N·m</div>
            </div>
          </div>

          {/* Progress bar vs Max SG90 Torque */}
          <div className="space-y-1 pt-1">
            <div className="flex justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
              <span>{isSevenSeg ? 'Charge Bus 5V Arduino (max 200mA) :' : 'Charge moteur SG90 (max 0.176 N·m) :'}</span>
              <span className="font-bold">{stats.torqueRatioPercent}%</span>
            </div>
            <div className="w-full h-2 bg-slate-200 dark:bg-studio-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  stats.status === 'nominal'
                    ? 'bg-emerald-500'
                    : stats.status === 'warning'
                    ? 'bg-amber-500'
                    : 'bg-red-500'
                }`}
                style={{ width: `${Math.min(stats.torqueRatioPercent, 100)}%` }}
              />
            </div>
          </div>

          {/* AI Recommendation Alert */}
          {stats.recommendation && (
            <div
              className={`mt-2 p-2 rounded text-[10px] leading-relaxed flex items-start space-x-1.5 ${
                stats.status === 'nominal'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50'
                  : stats.status === 'warning'
                  ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50'
                  : 'bg-red-50 dark:bg-red-950/50 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800/60'
              }`}
            >
              {stats.status === 'nominal' ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              )}
              <span>{stats.recommendation}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
