import React from 'react';
import { DiagramPart } from '../../types/diagram';

interface ComponentPillBadgeProps {
  part: DiagramPart;
  isSimulating?: boolean;
  servoAngleDeg?: number;
  ledState?: number;
  obstacleDistanceCm?: number;
  onClickProperties?: () => void;
}

export const ComponentPillBadge: React.FC<ComponentPillBadgeProps> = ({
  part,
  isSimulating = false,
  servoAngleDeg = 90,
  ledState = 0,
  obstacleDistanceCm = 35,
  onClickProperties
}) => {
  // Determine badge information based on component type and simulation state
  let dotColor = 'bg-slate-400';
  let label = part.id;
  let value = '';

  switch (part.type) {
    case 'wokwi-led': {
      const isLit = ledState === 1 || isSimulating;
      dotColor = isLit ? 'bg-red-500 animate-pulse shadow-sm shadow-red-500/50' : 'bg-red-950/60';
      label = 'LED';
      value = isLit ? '15 mA' : '0 mA';
      break;
    }
    case 'wokwi-servo': {
      dotColor = 'bg-amber-500';
      label = 'Servo';
      value = `${Math.round(servoAngleDeg)}°`;
      break;
    }
    case 'wokwi-hc-sr04': {
      dotColor = 'bg-blue-500';
      label = 'HC-SR04';
      value = `${Math.round(obstacleDistanceCm)} cm`;
      break;
    }
    case 'wokwi-resistor': {
      dotColor = 'bg-amber-600';
      label = 'R';
      value = `${part.attrs?.value || '220'} Ω`;
      break;
    }
    case 'wokwi-arduino-uno': {
      dotColor = 'bg-emerald-500';
      label = 'Uno';
      value = '5.0V';
      break;
    }
    case 'wokwi-photoresistor-sensor': {
      dotColor = 'bg-purple-500';
      label = 'IR Optique';
      value = isSimulating ? '820 mV' : 'Prêt';
      break;
    }
    case 'wokwi-buzzer': {
      dotColor = 'bg-cyan-500';
      label = 'Buzzer';
      value = isSimulating && ledState === 1 ? '1.0 kHz' : '0 Hz';
      break;
    }
    case 'wokwi-pushbutton': {
      dotColor = 'bg-indigo-500';
      label = 'Bouton';
      value = 'Relâché';
      break;
    }
    case 'wokwi-potentiometer': {
      dotColor = 'bg-cyan-600';
      label = 'Potar';
      value = '512 / 1024';
      break;
    }
    default: {
      dotColor = 'bg-cyan-400';
      label = part.id;
      value = 'OK';
      break;
    }
  }

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onClickProperties?.();
      }}
      className="absolute -top-7 left-1/2 -translate-x-1/2 flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-white/95 dark:bg-studio-900/95 border border-slate-200 dark:border-studio-700 shadow-md backdrop-blur-sm cursor-pointer hover:scale-105 hover:border-cyan-500 transition-all z-30 select-none group"
      title="Cliquer pour afficher les caractéristiques & propriétés"
    >
      {/* Indicator Dot (inspired by the design cards) */}
      <span className={`w-2 h-2 rounded-full ${dotColor} shrink-0`} />

      {/* Label and Value */}
      <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
        {label} <span className="font-mono text-slate-900 dark:text-white font-bold">{value}</span>
      </span>
    </div>
  );
};
