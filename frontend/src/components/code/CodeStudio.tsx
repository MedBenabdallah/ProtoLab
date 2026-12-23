import React, { lazy, Suspense, useState } from 'react';
import { BlocklyWorkspace } from './BlocklyWorkspace';
const MonacoCppEditor = lazy(() => import('./MonacoCppEditor').then(module => ({ default: module.MonacoCppEditor })));
const MonacoPythonEditor = lazy(() => import('./MonacoPythonEditor').then(module => ({ default: module.MonacoPythonEditor })));
import {
  LayoutGrid,
  FileCode,
  ChevronRight,
  ChevronLeft,
  Sliders,
  Columns2,
  PanelRight
} from 'lucide-react';

export type CodeTab = 'blocks' | 'cpp' | 'python' | 'cad';

interface CodeStudioProps {
  isOpen: boolean;
  onToggle: () => void;
  cppCode: string;
  onCppCodeChange: (code: string) => void;
  pythonCode: string;
  onPythonCodeChange: (code: string) => void;
  onBlocklySync: (cpp: string, python: string) => void;
  onCompile: () => void;
  isCompiling: boolean;
  theme?: 'light' | 'dark';
  width?: number;
  activeTab?: CodeTab;
  onTabChange?: (tab: CodeTab) => void;
  rightLayoutMode?: 'tabbed' | 'split3d';
  onSwitchRightLayoutMode?: () => void;
  cadInspectorNode?: React.ReactNode;
}

export const CodeStudio: React.FC<CodeStudioProps> = ({
  isOpen,
  onToggle,
  cppCode,
  onCppCodeChange,
  pythonCode,
  onPythonCodeChange,
  onBlocklySync,
  onCompile,
  isCompiling,
  theme = 'dark',
  width = 400,
  activeTab: controlledTab,
  onTabChange,
  rightLayoutMode = 'tabbed',
  onSwitchRightLayoutMode,
  cadInspectorNode
}) => {
  const [internalTab, setInternalTab] = useState<CodeTab>('blocks');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab: CodeTab) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  // Fallback safely if layout switched to split3d while 'cad' tab was selected
  const effectiveTab: CodeTab =
    rightLayoutMode === 'split3d' && activeTab === 'cad' ? 'blocks' : activeTab;

  return (
    <aside
      style={{ width: isOpen ? `${width}px` : '40px' }}
      className="relative flex-shrink-0 flex flex-col bg-white dark:bg-studio-900 border-l border-slate-200 dark:border-studio-800 transition-[width] duration-75 z-20 select-none shadow-sm overflow-hidden"
    >
      {/* Top Accent line: Embedded Software IDE Signature */}
      <div className="h-[2px] w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-amber-500" />

      {/* Header bar / Tab Switcher */}
      <div className="h-12 border-b border-slate-200 dark:border-studio-800 px-2 flex items-center justify-between bg-slate-50/50 dark:bg-studio-900 flex-shrink-0">
        {isOpen ? (
          <div className="flex items-center space-x-1 min-w-0 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveTab('blocks')}
              className={`flex items-center space-x-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                effectiveTab === 'blocks'
                  ? 'bg-blue-50 dark:bg-cyan-950 text-blue-700 dark:text-cyan-400 border border-blue-200 dark:border-cyan-800/80 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Blocs</span>
            </button>

            <button
              onClick={() => setActiveTab('cpp')}
              className={`flex items-center space-x-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                effectiveTab === 'cpp'
                  ? 'bg-blue-50 dark:bg-cyan-950 text-blue-700 dark:text-cyan-400 border border-blue-200 dark:border-cyan-800/80 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>C++</span>
            </button>

            <button
              onClick={() => setActiveTab('python')}
              className={`flex items-center space-x-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                effectiveTab === 'python'
                  ? 'bg-blue-50 dark:bg-cyan-950 text-blue-700 dark:text-cyan-400 border border-blue-200 dark:border-cyan-800/80 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <span>Python</span>
            </button>

            {rightLayoutMode === 'tabbed' && cadInspectorNode && (
              <button
                onClick={() => setActiveTab('cad')}
                className={`flex items-center space-x-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  effectiveTab === 'cad'
                    ? 'bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700/80 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-300'
                }`}
                title="Inspecteur CAO Paramétrique intégré"
              >
                <Sliders className="w-3.5 h-3.5 text-amber-500" />
                <span>CAO 3D</span>
              </button>
            )}
          </div>
        ) : (
          <FileCode className="w-5 h-5 text-blue-600 dark:text-cyan-400 mx-auto" />
        )}

        <div className="flex items-center space-x-1 flex-shrink-0 ml-1">
          {isOpen && onSwitchRightLayoutMode && (
            <button
              onClick={onSwitchRightLayoutMode}
              className="flex items-center space-x-1 px-1.5 py-1 rounded text-[10px] font-medium bg-slate-100 dark:bg-studio-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-cyan-400 border border-slate-200 dark:border-studio-700 transition-colors"
              title={
                rightLayoutMode === 'tabbed'
                  ? 'Mode Côte-à-Côte : Détacher l’Inspecteur CAO à côté de la vue 3D'
                  : 'Mode Onglets Dock : Intégrer l’Inspecteur CAO dans le panneau de droite'
              }
            >
              {rightLayoutMode === 'tabbed' ? (
                <>
                  <Columns2 className="w-3 h-3" />
                  <span className="hidden xl:inline">Sur 3D</span>
                </>
              ) : (
                <>
                  <PanelRight className="w-3 h-3" />
                  <span className="hidden xl:inline">Dock CAO</span>
                </>
              )}
            </button>
          )}

          <button
            onClick={onToggle}
            className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-studio-800 transition-colors"
            title={isOpen ? 'Replier le panneau de droite' : 'Déplier le panneau Code & CAO'}
          >
            {isOpen ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Tab Body */}
      {isOpen && (
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {effectiveTab === 'blocks' && (
            <BlocklyWorkspace onCodeGenerated={onBlocklySync} />
          )}

          {(effectiveTab === 'cpp' || effectiveTab === 'python') && (
            <Suspense fallback={<div className="p-3 text-xs">Chargement de l’éditeur…</div>}>
              {effectiveTab === 'cpp' ? (
                <MonacoCppEditor
                  code={cppCode}
                  onChange={onCppCodeChange}
                  onCompile={onCompile}
                  isCompiling={isCompiling}
                  theme={theme}
                />
              ) : (
                <MonacoPythonEditor code={pythonCode} onChange={onPythonCodeChange} theme={theme} />
              )}
            </Suspense>
          )}

          {effectiveTab === 'cad' && rightLayoutMode === 'tabbed' && cadInspectorNode}
        </div>
      )}
    </aside>
  );
};
