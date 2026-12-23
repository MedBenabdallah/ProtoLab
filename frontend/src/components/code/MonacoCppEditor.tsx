import React from 'react';
import Editor from './monaco';
import { Play, Copy, Check, FileCode } from 'lucide-react';

interface MonacoCppEditorProps {
  code: string;
  onChange: (newCode: string) => void;
  onCompile: () => void;
  isCompiling: boolean;
  theme?: 'light' | 'dark';
}

export const MonacoCppEditor: React.FC<MonacoCppEditorProps> = ({
  code,
  onChange,
  onCompile,
  isCompiling,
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
          <FileCode className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />
          <span className="font-semibold text-slate-900 dark:text-slate-200">sketch.ino</span>
          <span className="text-[10px] text-slate-500">(C++ compilable Arduino AVR)</span>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleCopy}
            className="p-1 px-2 rounded text-[11px] bg-slate-100 dark:bg-studio-800 hover:bg-slate-200 dark:hover:bg-studio-700 text-slate-700 dark:text-slate-300 flex items-center space-x-1 border border-slate-200 dark:border-transparent"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copié' : 'Copier'}</span>
          </button>

          <button
            onClick={onCompile}
            disabled={isCompiling}
            className="p-1 px-2.5 rounded text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center space-x-1 disabled:opacity-50 transition-colors shadow-sm"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>{isCompiling ? 'Compilation...' : 'Compiler (arduino-cli)'}</span>
          </button>
        </div>
      </div>

      {/* Monaco Editor */}
      <div className="flex-1 overflow-hidden">
        <Editor
          height="100%"
          language="cpp"
          theme={theme === 'light' ? 'light' : 'vs-dark'}
          value={code}
          onChange={(val) => onChange(val || '')}
          options={{
            minimap: { enabled: false },
            fontSize: 12,
            fontFamily: 'JetBrains Mono, Menlo, Monaco, monospace',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2
          }}
        />
      </div>
    </div>
  );
};
