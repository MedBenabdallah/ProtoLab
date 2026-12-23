import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Scale,
  Zap,
  Cpu,
  Layers,
  Radio,
  Terminal,
  Activity
} from 'lucide-react';
import { Template3D } from '../../types/cad';

interface StatusBarProps {
  isSimulating: boolean;
  buildStatus: 'ok' | 'error' | 'pending';
  lintStatus: 'ok' | 'error' | 'idle';
  mechanicalStatus: 'nominal' | 'warning' | 'overload';
  template: Template3D;
  theme?: 'light' | 'dark';
}

export const StatusBar: React.FC<StatusBarProps> = ({
  isSimulating,
  buildStatus,
  lintStatus,
  mechanicalStatus,
  template,
  theme = 'dark'
}) => {
  const isLight = theme === 'light';

  const getTemplateLabel = () => {
    switch (template) {
      case 'smart_barrier':
        return 'Barrière Intelligente';
      case 'robotic_arm_single':
        return 'Bras Robotisé 1-Axe';
      case 'rover_obstacle':
        return 'Rover Labyrinthe (Radar)';
      case 'rover_line_follower':
        return 'Suiveur de Ligne (PID)';
      default:
        return template;
    }
  };

  return (
    <footer
      className={`h-6 w-full flex items-center justify-between px-3 text-[11px] font-mono select-none z-30 transition-colors border-t ${
        isLight
          ? 'bg-[#007acc] text-white border-blue-600'
          : 'bg-[#0066b8] text-white border-[#005a9e]'
      }`}
    >
      {/* Left items: Microcontroller, Compilation & Lint status */}
      <div className="flex items-center space-x-3">
        {/* MCU Target */}
        <div className="flex items-center space-x-1 font-semibold">
          <Cpu className="w-3.5 h-3.5" />
          <span>Arduino Uno (ATmega328P)</span>
        </div>

        <span className="text-white/40">|</span>

        {/* C++ Build Status */}
        <div className="flex items-center space-x-1">
          {buildStatus === 'pending' ? (
            <span className="flex items-center space-x-1 text-amber-200">
              <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" />
              <span>Compilation en cours...</span>
            </span>
          ) : buildStatus === 'error' ? (
            <span className="flex items-center space-x-1 text-red-200 font-bold">
              <AlertTriangle className="w-3 h-3" />
              <span>Erreur Compilation</span>
            </span>
          ) : (
            <span className="flex items-center space-x-1 text-white">
              <CheckCircle2 className="w-3 h-3 text-emerald-300" />
              <span>C++ .ino : Compilé</span>
            </span>
          )}
        </div>

        <span className="text-white/40">|</span>

        {/* Linting */}
        <div className="flex items-center space-x-1">
          <span className={lintStatus === 'error' ? 'text-red-200' : 'text-emerald-300'}>
            {lintStatus === 'error' ? 'Erreurs syntaxe' : '0 Erreurs'}
          </span>
          <span className="text-white/60">/</span>
          <span className="text-amber-200">0 Warnings</span>
        </div>

        <span className="text-white/40">|</span>

        {/* Mechanical CAD Coupling Status */}
        <div className="flex items-center space-x-1">
          <Scale className="w-3 h-3" />
          <span className="uppercase text-[10px] font-bold">
            Mécanique : {mechanicalStatus}
          </span>
        </div>
      </div>

      {/* Right items: Power, Simulation, Active Twin */}
      <div className="flex items-center space-x-3">
        {/* Power estimation */}
        <div className="flex items-center space-x-1 text-white/90">
          <Zap className="w-3 h-3 text-amber-300" />
          <span>5.0V / 85 mA</span>
        </div>

        <span className="text-white/40">|</span>

        {/* Active 3D Mechatronic Twin */}
        <div className="flex items-center space-x-1 font-semibold">
          <Layers className="w-3 h-3 text-cyan-300" />
          <span>{getTemplateLabel()}</span>
        </div>

        <span className="text-white/40">|</span>

        {/* Simulation indicator */}
        <div className="flex items-center space-x-1">
          <span
            className={`w-2 h-2 rounded-full ${
              isSimulating ? 'bg-emerald-300 animate-ping' : 'bg-white/40'
            }`}
          />
          <span className="text-[10px] uppercase font-bold">
            {isSimulating ? 'Simulation Live' : 'Moteur Prêt'}
          </span>
        </div>
      </div>
    </footer>
  );
};
