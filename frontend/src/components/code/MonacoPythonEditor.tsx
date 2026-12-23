import React from 'react';
import Editor from './monaco';
import { Copy, Check, FileCode, Info } from 'lucide-react';

interface MonacoPythonEditorProps {
  code: string;
  onChange: (newCode: string) => void;
  theme?: 'light' | 'dark';
}

export const MonacoPythonEditor: React.FC<MonacoPythonEditorProps> = ({
  code,
  onChange,
  theme = 'dark'
}) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-white dark:bg-studio-950 font-mono transition-colors duration-150">
      {/* Sub-header Toolbar */}
      <div className="h-9 px-3 border-b border-slate-200 dark:border-studio-800 bg-slate-50 dark:bg-studio-900/90 flex items-center justify-between text-xs">
        <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300">
          <FileCode className="w-3.5 h-3.5 text-amber-500 dark:text-yellow-400" />
          <span className="font-semibold text-slate-900 dark:text-slate-200">main.py</span>
          <span className="text-[10px] text-slate-500">(Traduction MicroPython)</span>
        </div>

        <button
          onClick={handleCopy}
          className="p-1 px-2 rounded text-[11px] bg-slate-100 dark:bg-studio-800 hover:bg-slate-200 dark:hover:bg-studio-700 text-slate-700 dark:text-slate-300 flex items-center space-x-1 border border-slate-200 dark:border-transparent"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copié' : 'Copier'}</span>
        </button>
      </div>

      {/* Didactic Notice Banner */}
      <div className="px-3 py-1 bg-blue-50/60 dark:bg-studio-900/40 border-b border-blue-100 dark:border-studio-800/60 text-[10px] text-slate-600 dark:text-slate-400 flex items-center space-x-1.5 font-sans">
        <Info className="w-3 h-3 text-blue-600 dark:text-cyan-400 shrink-0" />
        <span>
          Sur cible Arduino Uno (AVR ATmega328P), l’exécution en simulation passe par le binaire C++ compilé.
        </span>
      </div>

      {/* Monaco Editor */}
      <div className="flex-1 overflow-hidden">
        <Editor
          height="100%"
          language="python"
          theme={theme === 'light' ? 'light' : 'vs-dark'}
          value={code}
          onChange={(val) => onChange(val || '')}
          options={{
            minimap: { enabled: false },
            fontSize: 12,
            fontFamily: 'JetBrains Mono, Menlo, Monaco, monospace',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 4
          }}
        />
      </div>
    </div>
  );
};
