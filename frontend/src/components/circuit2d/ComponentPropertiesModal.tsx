import React from 'react';
import { DiagramPart } from '../../types/diagram';
import { getCatalogPart } from '../../utils/catalog';
import { X, Cpu, Zap, Activity, RotateCw, Trash2, Sliders, Info, CheckCircle2 } from 'lucide-react';

interface ComponentPropertiesModalProps {
  part: DiagramPart | null;
  onClose: () => void;
  onUpdateAttrs?: (partId: string, attrs: Record<string, string>) => void;
  onRotate?: (partId: string) => void;
  onDelete?: (partId: string) => void;
  isSimulating?: boolean;
}

export const ComponentPropertiesModal: React.FC<ComponentPropertiesModalProps> = ({
  part,
  onClose,
  onUpdateAttrs,
  onRotate,
  onDelete,
  isSimulating = false
}) => {
  if (!part) return null;

  const catalog = getCatalogPart(part.type);

  // Electrical characteristics based on component
  const getSpecs = () => {
    switch (part.type) {
      case 'wokwi-led':
        return {
          voltage: '2.0V - 3.2V',
          current: '15 mA - 20 mA',
          power: '45 mW',
          role: 'Indicateur optique d’alerte',
          category: 'Actionneur / Optoélectronique'
        };
      case 'wokwi-servo':
        return {
          voltage: '4.8V - 6.0V',
          current: '100 mA (repos) / 550 mA (charge)',
          power: '0.176 N·m (Couple maxi)',
          role: 'Positionnement angulaire asservi (PWM 50Hz)',
          category: 'Actionneur mécanique'
        };
      case 'wokwi-hc-sr04':
        return {
          voltage: '5.0V DC',
          current: '15 mA',
          power: 'Portée : 2 cm à 400 cm (Angle 15°)',
          role: 'Mesure de distance ultrasonique (Temps de vol)',
          category: 'Capteur télémétrique'
        };
      case 'wokwi-resistor':
        return {
          voltage: 'Chute de tension selon circuit',
          current: 'Limité par la loi d’Ohm (U = R·I)',
          power: '0.25 W (1/4 Watt)',
          role: 'Limitation de courant et protection des composants',
          category: 'Composant passif'
        };
      case 'wokwi-arduino-uno':
        return {
          voltage: '7V-12V (VIN) / 5V régulé',
          current: '500 mA (USB max)',
          power: 'Microcontrôleur ATmega328P @ 16 MHz',
          role: 'Cœur de commande et d’asservissement temps réel',
          category: 'Unité de contrôle MCU'
        };
      case 'wokwi-photoresistor-sensor':
        return {
          voltage: '3.3V - 5.0V',
          current: '5 mA',
          power: 'Sortie analogique AO + seuil digital DO',
          role: 'Détection de réflectance optique (suivi de ligne)',
          category: 'Capteur optique analogique'
        };
      default:
        return {
          voltage: '5.0V standard',
          current: '10 mA',
          power: 'Conforme standard Wokwi',
          role: 'Composant mécatronique',
          category: 'Périphérique'
        };
    }
  };

  const specs = getSpecs();

  return (
    <div className="absolute right-4 top-14 z-40 w-84 bg-white/95 dark:bg-studio-900/95 backdrop-blur-md border border-slate-200 dark:border-studio-800 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-right-4 duration-150">
      {/* Header (KNIME Node Style) */}
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 dark:bg-studio-950 border-b border-slate-200 dark:border-studio-800">
        <div className="flex items-center space-x-2">
          <div className="p-1 rounded-md bg-cyan-100 dark:bg-cyan-950/80 text-cyan-600 dark:text-cyan-400">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
              {catalog?.name || part.type}
            </h4>
            <span className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400 font-semibold">
              ID : {part.id}
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Body Specs */}
      <div className="p-3.5 space-y-3 text-xs">
        {/* Category & Status */}
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-500">{specs.category}</span>
          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3" />
            <span>{isSimulating ? 'Connecté (Live)' : 'Prêt (Nominal)'}</span>
          </span>
        </div>

        {/* Electrical Characteristics Card */}
        <div className="bg-slate-50 dark:bg-studio-950/60 rounded-lg p-2.5 border border-slate-200 dark:border-studio-800/80 space-y-1.5 font-mono text-[11px]">
          <div className="flex justify-between">
            <span className="text-slate-500">Tension (U) :</span>
            <span className="text-slate-800 dark:text-slate-200 font-bold">{specs.voltage}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Courant (I) :</span>
            <span className="text-cyan-600 dark:text-cyan-400 font-bold">{specs.current}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Puissance / Note :</span>
            <span className="text-amber-600 dark:text-amber-400 font-bold">{specs.power}</span>
          </div>
        </div>

        {/* Functional Role */}
        <div className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 bg-blue-50/50 dark:bg-studio-950/40 p-2 rounded border border-blue-100/50 dark:border-studio-800/50 flex items-start space-x-1.5">
          <Info className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
          <span>{specs.role}</span>
        </div>

        {/* Connected Pins list */}
        {catalog && catalog.pinInfo.length > 0 && (
          <div className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Broches d'E/S ({catalog.pinInfo.length}) :
            </span>
            <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto pt-0.5">
              {catalog.pinInfo.map((p) => (
                <span
                  key={p.name}
                  className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white dark:bg-studio-800 border border-slate-200 dark:border-studio-700 text-slate-700 dark:text-slate-300"
                >
                  {p.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Actions toolbar */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-studio-800">
          <button
            onClick={() => onRotate?.(part.id)}
            className="flex items-center space-x-1 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-studio-800 dark:hover:bg-studio-700 text-slate-700 dark:text-slate-200 transition-colors"
          >
            <RotateCw className="w-3 h-3" />
            <span>Pivoter 90°</span>
          </button>

          <button
            onClick={() => {
              onDelete?.(part.id);
              onClose();
            }}
            className="flex items-center space-x-1 px-2.5 py-1 rounded-md text-xs font-medium bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            <span>Supprimer</span>
          </button>
        </div>
      </div>
    </div>
  );
};
