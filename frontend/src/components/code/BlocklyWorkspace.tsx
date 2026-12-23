import React, { useEffect, useRef } from 'react';
import * as Blockly from 'blockly';
import { registerArduinoBlocks } from '../../blockly/blocks/arduinoBlocks';
import { BLOCKLY_TOOLBOX } from '../../blockly/toolbox';
import { generateCppCode } from '../../blockly/generators/cppGenerator';
import { generatePythonCode } from '../../blockly/generators/pythonGenerator';

interface BlocklyWorkspaceProps {
  onCodeGenerated: (cppCode: string, pythonCode: string) => void;
  initialBlocklyXml?: string;
}

export const BlocklyWorkspace: React.FC<BlocklyWorkspaceProps> = ({
  onCodeGenerated,
  initialBlocklyXml
}) => {
  const blocklyDivRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);

  useEffect(() => {
    registerArduinoBlocks();

    if (!blocklyDivRef.current) return;

    // Inject Blockly workspace with modern dark theme
    const ws = Blockly.inject(blocklyDivRef.current, {
      toolbox: BLOCKLY_TOOLBOX,
      media: import.meta.env.BASE_URL + 'blockly-media/',
      scrollbars: true,
      trashcan: true,
      grid: {
        spacing: 20,
        length: 3,
        colour: '#1e293b',
        snap: true
      },
      zoom: {
        controls: true,
        wheel: true,
        startScale: 0.9,
        maxScale: 2,
        minScale: 0.5,
        scaleSpeed: 1.1
      },
      theme: Blockly.Theme.defineTheme('studioDark', {
        name: 'studioDark',
        base: Blockly.Themes.Classic,
        componentStyles: {
          workspaceBackgroundColour: '#090d16',
          toolboxBackgroundColour: '#0f1420',
          toolboxForegroundColour: '#e2e8f0',
          flyoutBackgroundColour: '#0b101b',
          flyoutForegroundColour: '#94a3b8',
          flyoutOpacity: 0.95,
          scrollbarColour: '#28334f',
          insertionMarkerColour: '#38bdf8',
          cursorColour: '#38bdf8'
        }
      })
    });

    workspaceRef.current = ws;

    // Add default initial block if empty
    if (ws.getAllBlocks(false).length === 0) {
      const mainBlock = ws.newBlock('arduino_setup_loop');
      mainBlock.initSvg();
      mainBlock.render();
      mainBlock.moveBy(40, 40);

      // Add delay block inside loop
      const delayBlock = ws.newBlock('arduino_delay');
      delayBlock.initSvg();
      delayBlock.render();
      if (delayBlock.previousConnection) {
        mainBlock.getInput('LOOP')?.connection?.connect(delayBlock.previousConnection);
      }
    }

    // Trigger initial code generation
    const cpp = generateCppCode(ws);
    const py = generatePythonCode(ws);
    onCodeGenerated(cpp, py);

    // Listen for workspace changes to sync C++ and Python
    const changeListener = () => {
      const newCpp = generateCppCode(ws);
      const newPy = generatePythonCode(ws);
      onCodeGenerated(newCpp, newPy);
    };

    ws.addChangeListener(changeListener);

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      Blockly.svgResize(ws);
    });
    resizeObserver.observe(blocklyDivRef.current);

    return () => {
      resizeObserver.disconnect();
      ws.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden bg-studio-950">
      <div ref={blocklyDivRef} className="flex-1 w-full h-full" />
    </div>
  );
};
