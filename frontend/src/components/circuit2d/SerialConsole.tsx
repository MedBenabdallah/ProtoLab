import React, { useState, useRef, useEffect } from 'react';
import { Terminal, Image as ImageIcon, Trash2, ArrowDown, ChevronDown, ChevronUp } from 'lucide-react';
import { ResizeHandle } from '../common/ResizeHandle';

interface SerialConsoleProps {
  logs: string[];
  screenshotBase64?: string | null;
  onClear: () => void;
  isOpen: boolean;
  onToggle: () => void;
  height?: number;
  onResizeHeight?: (h: number) => void;
}

export const SerialConsole: React.FC<SerialConsoleProps> = ({
  logs,
  screenshotBase64,
  onClear,
  isOpen,
  onToggle,
  height = 176,
  onResizeHeight
}) => {
  const [autoScroll, setAutoScroll] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  return (
    <div
      style={{ height: isOpen ? `${height}px` : '32px' }}
      className="relative flex-shrink-0 border-t border-slate-200 dark:border-studio-800 bg-white dark:bg-studio-950 flex flex-col transition-[height] duration-75 select-none z-30 shadow-md"
    >
      {/* Top Resize Handle when open */}
      {isOpen && onResizeHeight && (
        <div className="absolute -top-1 left-0 right-0 z-40">
          <ResizeHandle
            direction="row"
            onResize={(delta) => onResizeHeight(Math.max(80, Math.min(500, height - delta)))}
            onReset={() => onResizeHeight(176)}
            tooltip="Ajuster la hauteur de la console série • Double-clic pour réinitialiser"
          />
        </div>
      )}

      {/* Console Tab Header */}
      <div className="h-8 px-3 flex items-center justify-between border-b border-slate-200 dark:border-studio-800/80 bg-slate-100/80 dark:bg-studio-900/90 text-xs">
        <div className="flex items-center space-x-3">
          <button
            onClick={onToggle}
            className="flex items-center space-x-1.5 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-medium"
          >
            <Terminal className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />
            <span>Moniteur Série (115200 bauds)</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-studio-800 text-slate-700 dark:text-slate-400 font-mono">
              {logs.length}
            </span>
            {isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          </button>

          {screenshotBase64 && (
            <div className="flex items-center space-x-1 text-emerald-600 dark:text-emerald-400 text-[11px] font-mono">
              <ImageIcon className="w-3 h-3" />
              <span>Capture Écran Virtuel Active</span>
            </div>
          )}
        </div>

        {isOpen && (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setAutoScroll(!autoScroll)}
              className={`p-1 rounded text-[11px] flex items-center space-x-1 ${
                autoScroll ? 'text-blue-600 dark:text-cyan-400 bg-blue-50 dark:bg-cyan-950/40 font-medium' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title="Défilement automatique"
            >
              <ArrowDown className="w-3 h-3" />
              <span>Auto-scroll</span>
            </button>
            <button
              onClick={onClear}
              className="p-1 rounded text-slate-500 dark:text-slate-400 hover:text-red-500 hover:bg-slate-200 dark:hover:bg-studio-800 transition-colors"
              title="Effacer le moniteur série"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Body: Serial Logs + Optional Screen Preview */}
      {isOpen && (
        <div className="flex-1 flex overflow-hidden font-mono text-xs">
          {/* Text Log Output */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-2.5 space-y-1 bg-slate-50 dark:bg-black/40 text-slate-800 dark:text-slate-300 font-mono text-[11px]"
          >
            {logs.length === 0 ? (
              <div className="text-slate-400 dark:text-slate-600 italic">
                En attente de communication série Arduino (Serial.println)...
              </div>
            ) : (
              logs.map((line, idx) => (
                <div key={idx} className="leading-relaxed">
                  <span className="text-slate-400 dark:text-slate-600 select-none mr-2">
                    {`[${idx + 1}]`}
                  </span>
                  {line.startsWith('{') ? (
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{line}</span>
                  ) : (
                    <span>{line}</span>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Virtual Screen Thumbnail */}
          {screenshotBase64 && (
            <div className="w-48 border-l border-slate-200 dark:border-studio-800 bg-slate-100/50 dark:bg-studio-900/50 p-2 flex flex-col items-center justify-center">
              <span className="text-[10px] text-slate-500 dark:text-slate-400 mb-1 font-sans">
                Aperçu Écran Simulé
              </span>
              <img
                src={`data:image/png;base64,${screenshotBase64}`}
                alt="Aperçu Écran Wokwi"
                className="max-h-24 max-w-full rounded border border-slate-300 dark:border-studio-700 shadow-md"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
