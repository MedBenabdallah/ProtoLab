import React from 'react';
import { McpToolEvent } from '../../types/telemetry';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Cpu,
  Cable,
  Box,
  FileCode,
  Play,
  RotateCcw,
  Sparkles,
  ChevronRight
} from 'lucide-react';

interface McpToolCardProps {
  event: McpToolEvent;
  isPanelDark?: boolean;
}

const TOOL_ICONS: Record<string, (isDark: boolean) => React.ReactNode> = {
  list_available_parts: (isDark) => <Cpu className={`w-3.5 h-3.5 ${isDark ? 'text-cyan-400' : 'text-blue-600'}`} />,
  reset_workspace: (isDark) => <RotateCcw className={`w-3.5 h-3.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />,
  add_component: (isDark) => <Box className={`w-3.5 h-3.5 ${isDark ? 'text-purple-400' : 'text-purple-600'}`} />,
  connect_wire: (isDark) => <Cable className={`w-3.5 h-3.5 ${isDark ? 'text-blue-400' : 'text-indigo-600'}`} />,
  configure_3d_assembly: (isDark) => <Box className={`w-3.5 h-3.5 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />,
  set_program_blocks: (isDark) => <FileCode className={`w-3.5 h-3.5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />,
  compile_and_lint: (isDark) => <Play className={`w-3.5 h-3.5 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} />,
  wokwi_start_simulation: (isDark) => <Play className={`w-3.5 h-3.5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />,
  wokwi_set_control: (isDark) => <Sparkles className={`w-3.5 h-3.5 ${isDark ? 'text-cyan-400' : 'text-blue-600'}`} />,
  wokwi_read_serial: (isDark) => <FileCode className={`w-3.5 h-3.5 ${isDark ? 'text-blue-400' : 'text-indigo-600'}`} />,
  wokwi_stop_simulation: (isDark) => <CheckCircle2 className={`w-3.5 h-3.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
};

export const McpToolCard: React.FC<McpToolCardProps> = ({ event, isPanelDark = false }) => {
  const isPending = event.status === 'started';
  const isSuccess = event.status === 'completed' && event.success !== false;
  const isFailed = event.status === 'failed' || event.success === false;

  const renderIcon = () => {
    const fn = TOOL_ICONS[event.tool];
    if (fn) return fn(isPanelDark);
    return <Cpu className={`w-3.5 h-3.5 ${isPanelDark ? 'text-slate-400' : 'text-slate-500'}`} />;
  };

  return (
    <div
      className={`p-2 rounded-lg border text-xs font-mono transition-all duration-200 ${
        isPanelDark
          ? isPending
            ? 'bg-blue-950/70 border-cyan-500/60 text-cyan-200 shadow-sm'
            : isSuccess
            ? 'bg-slate-800/90 border-slate-700/80 text-slate-100 shadow-sm'
            : 'bg-red-950/60 border-red-700/70 text-red-200'
          : isPending
          ? 'bg-blue-50/90 border-blue-300 text-blue-900 shadow-sm'
          : isSuccess
          ? 'bg-white border-slate-200 text-slate-800 shadow-sm'
          : 'bg-red-50 border-red-200 text-red-900'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-1.5 truncate">
          {renderIcon()}
          <span className={`font-semibold truncate ${isPanelDark ? 'text-slate-100' : 'text-slate-800'}`}>
            {event.tool}
          </span>
        </div>

        <div className="flex items-center space-x-1">
          {isPending && (
            <Loader2 className={`w-3 h-3 animate-spin ${isPanelDark ? 'text-cyan-400' : 'text-blue-600'}`} />
          )}
          {isSuccess && (
            <CheckCircle2 className={`w-3 h-3 ${isPanelDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
          )}
          {isFailed && <XCircle className="w-3 h-3 text-red-500" />}
          {event.durationMs !== undefined && (
            <span className={`text-[10px] font-mono ${isPanelDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {event.durationMs}ms
            </span>
          )}
        </div>
      </div>

      {/* Input arguments summary */}
      {event.input && Object.keys(event.input).length > 0 && (
        <div
          className={`mt-1 text-[10px] rounded p-1 overflow-x-auto truncate ${
            isPanelDark
              ? 'bg-black/50 text-slate-300 border border-slate-800/60'
              : 'bg-slate-100 text-slate-700 border border-slate-200/60'
          }`}
        >
          {JSON.stringify(event.input)}
        </div>
      )}

      {/* Error or auto-correction alert */}
      {isFailed && (
        <div
          className={`mt-1 text-[10px] rounded p-1 border ${
            isPanelDark
              ? 'text-red-300 bg-red-950/70 border-red-800/70'
              : 'text-red-700 bg-red-100/90 border-red-300'
          }`}
        >
          ⚠️ Auto-correction en cours par l'agent...
        </div>
      )}
    </div>
  );
};
