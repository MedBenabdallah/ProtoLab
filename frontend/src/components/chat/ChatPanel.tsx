import React, { useState } from 'react';
import { McpToolEvent } from '../../types/telemetry';
import { McpToolCard } from './McpToolCard';
import {
  Send,
  Bot,
  User,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
  RotateCcw
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'agent' | 'system';
  text: string;
  timestamp: string;
}

interface ChatPanelProps {
  messages: ChatMessage[];
  mcpEvents: McpToolEvent[];
  agentStatus: { state: 'idle' | 'thinking' | 'acting' | 'verifying'; message: string };
  onSendPrompt: (prompt: string, presetId?: string) => void;
  width?: number;
  theme?: 'light' | 'dark';
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  mcpEvents,
  agentStatus,
  onSendPrompt,
  width = 320,
  theme = 'light'
}) => {
  const [inputPrompt, setInputPrompt] = useState('');
  const [showMcpTrace, setShowMcpTrace] = useState(true);

  // Inverted Theme Logic:
  // When the app is in 'light' mode, the AI Agent panel adopts a dark, sleek command-center style.
  // When the app is in 'dark' mode, the AI Agent panel adopts a crisp, light, high-visibility style.
  const isPanelDark = theme === 'light';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputPrompt.trim()) return;
    onSendPrompt(inputPrompt);
    setInputPrompt('');
  };

  const isBusy = agentStatus.state !== 'idle';

  return (
    <div
      style={{ width: `${width}px` }}
      className={`h-full flex-shrink-0 flex flex-col border-r select-none z-20 transition-all duration-200 relative ${
        isPanelDark
          ? 'bg-[#090d16] border-slate-800 text-slate-100 shadow-xl'
          : 'bg-[#ffffff] border-slate-200 text-slate-900 shadow-xl'
      }`}
    >
      {/* Top Accent Gradient Bar to make AI Agent Remarquable */}
      <div className="h-[2px] w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400" />

      {/* Header */}
      <div
        className={`h-12 border-b px-3 flex items-center justify-between transition-colors ${
          isPanelDark ? 'bg-[#0f172a] border-slate-800' : 'bg-[#f8fafc] border-slate-200'
        }`}
      >
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-sm shadow-cyan-400/50" />
          <span className={`text-xs font-bold tracking-tight ${isPanelDark ? 'text-white' : 'text-slate-900'}`}>
            Agent Mécatronique IA
          </span>
          <span
            className={`text-[9px] px-1.5 py-0.2 rounded font-mono uppercase tracking-wider ${
              isPanelDark ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-800/60' : 'bg-blue-100 text-blue-800 border border-blue-200'
            }`}
          >
            Copilot
          </span>
        </div>
        <span
          className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-semibold ${
            isBusy
              ? isPanelDark
                ? 'bg-amber-950/80 border-amber-600/80 text-amber-300'
                : 'bg-amber-100 border-amber-300 text-amber-900'
              : isPanelDark
              ? 'bg-emerald-950/80 border-emerald-600/80 text-emerald-300'
              : 'bg-emerald-100 border-emerald-300 text-emerald-900'
          }`}
        >
          {agentStatus.state.toUpperCase()}
        </span>
      </div>

      {/* Quick Demo Prompts Banner */}
      <div
        className={`p-2.5 border-b space-y-1.5 transition-colors ${
          isPanelDark ? 'bg-[#0c1322] border-slate-800/80' : 'bg-[#f1f5f9] border-slate-200'
        }`}
      >
        <div className="text-[10px] font-semibold flex items-center space-x-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span className={isPanelDark ? 'text-slate-300' : 'text-slate-700'}>
            Prompts rapides de démonstration :
          </span>
        </div>
        <button
          onClick={() =>
            onSendPrompt(
              'Crée une barrière automatique intelligente avec Arduino Uno, capteur ultrason HC-SR04, servo moteur, LED d’alerte et bras mécanique 3D de 160 mm.',
              'smart_barrier'
            )
          }
          disabled={isBusy}
          className={`w-full text-left p-2 rounded text-[11px] transition-all disabled:opacity-50 shadow-sm border ${
            isPanelDark
              ? 'bg-[#182338] hover:bg-[#22304d] border-slate-700/80 text-slate-100 hover:border-cyan-500/50'
              : 'bg-white hover:bg-slate-50 border-slate-200/90 text-slate-800 hover:border-blue-400'
          }`}
        >
          🚀 <b>Preset 1 :</b> Barrière auto intelligente (HC-SR04 + Servo + Bras 160mm)
        </button>
        <button
          onClick={() =>
            onSendPrompt(
              'Crée un contrôleur de bras robotisé avec Arduino Uno, potentiomètre, bouton E-Stop, servo et LED d’alarme sur seuil.',
              'robotic_arm'
            )
          }
          disabled={isBusy}
          className={`w-full text-left p-2 rounded text-[11px] transition-all disabled:opacity-50 shadow-sm border ${
            isPanelDark
              ? 'bg-[#182338] hover:bg-[#22304d] border-slate-700/80 text-slate-100 hover:border-cyan-500/50'
              : 'bg-white hover:bg-slate-50 border-slate-200/90 text-slate-800 hover:border-blue-400'
          }`}
        >
          🦾 <b>Preset 2 :</b> Bras robotisé (Potentiomètre + E-Stop + Alarme)
        </button>
        <button
          onClick={() =>
            onSendPrompt(
              'Crée un rover autonome éviteur d’obstacles avec Arduino Uno, télémètre ultrason HC-SR04 monté sur servo radar, buzzer et calcul de traction.',
              'rover_obstacle'
            )
          }
          disabled={isBusy}
          className={`w-full text-left p-2 rounded text-[11px] transition-all disabled:opacity-50 shadow-sm border ${
            isPanelDark
              ? 'bg-[#182338] hover:bg-[#22304d] border-slate-700/80 text-slate-100 hover:border-cyan-500/50'
              : 'bg-white hover:bg-slate-50 border-slate-200/90 text-slate-800 hover:border-blue-400'
          }`}
        >
          🤖 <b>Preset 3 (Étudiant) :</b> Rover Éviteur d’Obstacles (Labyrinthe 3D & Radar)
        </button>
        <button
          onClick={() =>
            onSendPrompt(
              'Crée un robot suiveur de ligne avec Arduino Uno, 2 capteurs infrarouges analogiques, servomoteur de direction, tracé de piste au curseur et contrôle PID.',
              'rover_line_follower'
            )
          }
          disabled={isBusy}
          className={`w-full text-left p-2 rounded text-[11px] transition-all disabled:opacity-50 shadow-sm border ${
            isPanelDark
              ? 'bg-[#182338] hover:bg-[#22304d] border-slate-700/80 text-slate-100 hover:border-cyan-500/50'
              : 'bg-white hover:bg-slate-50 border-slate-200/90 text-slate-800 hover:border-blue-400'
          }`}
        >
          🏎️ <b>Preset 4 (Étudiant) :</b> Robot Suiveur de Ligne (Tracé au Curseur & PID)
        </button>
        <button
          onClick={() =>
            onSendPrompt(
              'Crée un compteur 0 à 9 avec Arduino Uno, un bouton poussoir et un afficheur 7 segments à LED. À chaque clic sur le bouton, incrémente le chiffre.',
              'seven_segment_counter'
            )
          }
          disabled={isBusy}
          className={`w-full text-left p-2 rounded text-[11px] transition-all disabled:opacity-50 shadow-sm border ${
            isPanelDark
              ? 'bg-[#182338] hover:bg-[#22304d] border-slate-700/80 text-slate-100 hover:border-cyan-500/50'
              : 'bg-white hover:bg-slate-50 border-slate-200/90 text-slate-800 hover:border-blue-400'
          }`}
        >
          🔢 <b>Preset 5 (Étudiant) :</b> Compteur 7 Segments & Bouton Poussoir
        </button>
      </div>

      {/* Messages & Live Trace Area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Chat Messages */}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col text-xs leading-relaxed ${
              msg.sender === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`flex items-center space-x-1 text-[10px] mb-1 font-medium ${
                isPanelDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {msg.sender === 'user' ? (
                <>
                  <span>Vous</span>
                  <User className="w-3 h-3" />
                </>
              ) : (
                <>
                  <Bot className={`w-3 h-3 ${isPanelDark ? 'text-cyan-400' : 'text-blue-600'}`} />
                  <span>Agent ProtoLab</span>
                </>
              )}
            </div>
            <div
              className={`p-2.5 rounded-lg max-w-[90%] whitespace-pre-wrap ${
                msg.sender === 'user'
                  ? isPanelDark
                    ? 'bg-blue-900/60 text-blue-100 border border-blue-600/70 shadow-md'
                    : 'bg-blue-100 text-blue-950 border border-blue-300 shadow-sm'
                  : isPanelDark
                  ? 'bg-[#182338] text-slate-100 border border-slate-700/80 shadow-md'
                  : 'bg-white text-slate-900 border border-slate-200 shadow-sm'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {/* Live MCP Trace Section */}
        {mcpEvents.length > 0 && (
          <div
            className={`mt-2 border rounded-lg overflow-hidden ${
              isPanelDark ? 'bg-[#090d16] border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <button
              onClick={() => setShowMcpTrace(!showMcpTrace)}
              className={`w-full px-2.5 py-1.5 flex items-center justify-between text-[11px] font-semibold transition-colors ${
                isPanelDark
                  ? 'bg-[#121c2e] text-slate-200 hover:bg-[#1a2842]'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              <div className="flex items-center space-x-1.5">
                <Layers className={`w-3.5 h-3.5 ${isPanelDark ? 'text-purple-400' : 'text-purple-600'}`} />
                <span>Live MCP Trace ({mcpEvents.length})</span>
              </div>
              {showMcpTrace ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showMcpTrace && (
              <div className="p-2 space-y-1.5 max-h-56 overflow-y-auto">
                {mcpEvents.map((ev) => (
                  <McpToolCard key={ev.callId} event={ev} isPanelDark={isPanelDark} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Input Box */}
      <form
        onSubmit={handleSubmit}
        className={`p-2.5 border-t transition-colors ${
          isPanelDark ? 'bg-[#0f172a] border-slate-800' : 'bg-[#f8fafc] border-slate-200'
        }`}
      >
        <div className="relative">
          <input
            type="text"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder={isBusy ? 'L’agent exécute la tâche...' : 'Demandez un circuit mécatronique...'}
            disabled={isBusy}
            className={`w-full text-xs pl-3 pr-9 py-2.5 rounded-lg border focus:outline-none transition-all shadow-sm ${
              isPanelDark
                ? 'bg-[#090d16] text-white border-slate-700 placeholder-slate-500 focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30'
                : 'bg-white text-slate-900 border-slate-300 placeholder-slate-400 focus:border-blue-600 focus:ring-1 focus:ring-blue-600/30'
            } disabled:opacity-50`}
          />
          <button
            type="submit"
            disabled={isBusy || !inputPrompt.trim()}
            className={`absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-white disabled:opacity-30 transition-all shadow-md ${
              isPanelDark
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 shadow-cyan-500/20'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-blue-500/20'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
};
