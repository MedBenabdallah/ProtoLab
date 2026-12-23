import React, { useState, useEffect, useCallback, useRef } from 'react';
import { StudioHeader, ViewMode } from './components/studio/StudioHeader';
import { ActivityBar } from './components/studio/ActivityBar';
import { StatusBar } from './components/studio/StatusBar';
import { PartsDrawer } from './components/drawer/PartsDrawer';
import { CircuitCanvas } from './components/circuit2d/CircuitCanvas';
import { TwinViewport } from './components/twin3d/TwinViewport';
import { CadInspector } from './components/twin3d/CadInspector';
import { ChatPanel } from './components/chat/ChatPanel';
import { CodeStudio, CodeTab } from './components/code/CodeStudio';
import { PricingPage } from './components/pricing/PricingPage';
import { ResizeHandle } from './components/common/ResizeHandle';
import { DiagramData, DiagramPart, WireConnection } from './types/diagram';
import { CadParams, MechanicalStats, Template3D } from './types/cad';
import { computeMechanicalStats } from './utils/cadPhysics';
import { GhostCursorState } from './components/circuit2d/GhostCursorOverlay';
import { McpToolEvent } from './types/telemetry';
import { WSServerMessage } from './types/websocket';
import { useWebSocket } from './hooks/useWebSocket';
import { initWokwiElements } from './utils/wokwiElements';
import { getCatalogPart, getPartSize, getPinAbsolutePosition } from './utils/catalog';

const INITIAL_DIAGRAM: DiagramData = {
  version: 1,
  parts: [{ type: 'wokwi-arduino-uno', id: 'uno', top: 120, left: 100, attrs: {} }],
  connections: []
};

const DEFAULT_INO_SKETCH = `#include <Servo.h>

const int TRIG_PIN = 9;
const int ECHO_PIN = 8;
const int SERVO_PIN = 10;
const int LED_PIN = 13;

Servo barrierServo;
unsigned long lastTelemetryTime = 0;
const unsigned long TELEMETRY_INTERVAL = 200;

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);

  barrierServo.attach(SERVO_PIN);
  barrierServo.write(0);
  digitalWrite(LED_PIN, LOW);
  delay(100);
}

long measureDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH, 30000);
  if (duration == 0) return 400;
  return duration / 58;
}

void loop() {
  long distance = measureDistanceCm();
  int targetAngle = (distance > 0 && distance < 20) ? 90 : 0;
  int ledState = (distance > 0 && distance < 20) ? 1 : 0;

  barrierServo.write(targetAngle);
  digitalWrite(LED_PIN, ledState ? HIGH : LOW);

  unsigned long now = millis();
  if (now - lastTelemetryTime >= TELEMETRY_INTERVAL) {
    lastTelemetryTime = now;
    Serial.print("{\\"dist\\":");
    Serial.print(distance);
    Serial.print(",\\"angle\\":");
    Serial.print(targetAngle);
    Serial.print(",\\"led\\":");
    Serial.print(ledState);
    Serial.print(",\\"estop\\":false}\\n");
  }
  delay(20);
}
`;

export const App: React.FC = () => {
  // Page Route State: '/' (Studio) | '/pricing' (Standalone Pricing Page)
  const [currentPage, setCurrentPage] = useState<'studio' | 'pricing'>(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname === '/pricing' || window.location.hash === '#/pricing'
        ? 'pricing'
        : 'studio';
    }
    return 'studio';
  });

  useEffect(() => {
    const handlePopState = () => {
      const isPricing =
        window.location.pathname === '/pricing' || window.location.hash === '#/pricing';
      setCurrentPage(isPricing ? 'pricing' : 'studio');
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  const navigateTo = useCallback((page: 'studio' | 'pricing') => {
    setCurrentPage(page);
    const targetPath = page === 'pricing' ? '/pricing' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  }, []);

  // Theme State: 'light' (Educational Trust & Learning, soft on eyes) | 'dark' (Engineering Studio Dark)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('protolab_theme') || localStorage.getItem('stemai_theme');
    return (saved === 'dark' || saved === 'light') ? saved : 'light';
  });

  // Studio View Mode: 'circuit2d' | 'split' | 'twin3d'
  const [viewMode, setViewMode] = useState<ViewMode>('split');

  // Sync theme with HTML document root
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('protolab_theme', next);
  };

  // Parts Drawer state & resizable width
  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const [highlightedPartType, setHighlightedPartType] = useState<string | undefined>();
  const [drawerWidth, setDrawerWidth] = useState<number>(() => {
    const saved = localStorage.getItem('protolab_drawer_width') || localStorage.getItem('stemai_drawer_width');
    return saved ? Math.min(280, parseInt(saved, 10)) : 250;
  });

  // AI Agent Chat Panel state
  const [isChatOpen, setIsChatOpen] = useState(true);

  // Resizable Panel Dimensions with localStorage persistence
  const [chatWidth, setChatWidth] = useState<number>(() => {
    const saved = localStorage.getItem('protolab_chat_width') || localStorage.getItem('stemai_chat_width');
    return saved ? Math.min(340, parseInt(saved, 10)) : 285;
  });

  const [codeStudioWidth, setCodeStudioWidth] = useState<number>(() => {
    const saved = localStorage.getItem('protolab_code_width') || localStorage.getItem('stemai_code_width');
    return saved ? Math.min(440, parseInt(saved, 10)) : 380;
  });

  // Right Inspector Layout Switcher: 'tabbed' (Unified Right Dock: Code + CAO) | 'split3d' (Side-by-Side CAO inside 3D Viewport)
  const [rightLayoutMode, setRightLayoutMode] = useState<'tabbed' | 'split3d'>(() => {
    const saved = localStorage.getItem('protolab_right_layout');
    return saved === 'split3d' || saved === 'tabbed' ? saved : 'tabbed';
  });
  const [isCadInspectorOpen, setIsCadInspectorOpen] = useState(true);

  const [splitPercent, setSplitPercent] = useState<number>(() => {
    const saved = localStorage.getItem('protolab_split_ratio') || localStorage.getItem('stemai_split_ratio');
    return saved ? parseFloat(saved) : 50;
  });

  const splitContainerRef = useRef<HTMLDivElement>(null);
  const splitViewportRef = useRef<HTMLDivElement>(null);

  // Code Studio Panel state
  const [isCodeStudioOpen, setIsCodeStudioOpen] = useState(true);
  const [codeTab, setCodeTab] = useState<CodeTab>('blocks');
  const [cppCode, setCppCode] = useState<string>(DEFAULT_INO_SKETCH);
  const [pythonCode, setPythonCode] = useState<string>('# Code MicroPython en cours de synchronisation...');
  const [isCompiling, setIsCompiling] = useState(false);

  // Hardware Diagram state + ref for synchronous pin lookup during WS animations
  const [diagram, setDiagram] = useState<DiagramData>(INITIAL_DIAGRAM);
  const diagramRef = useRef<DiagramData>(diagram);
  useEffect(() => {
    diagramRef.current = diagram;
  }, [diagram]);

  // Cursor timer cleanup ref so incoming WS actions never collide with stale timeouts
  const cursorTimersRef = useRef<number[]>([]);
  const clearCursorTimers = useCallback(() => {
    cursorTimersRef.current.forEach((id) => window.clearTimeout(id));
    cursorTimersRef.current = [];
  }, []);

  // 3D Parametric CAD State
  const [template3D, setTemplate3D] = useState<Template3D>('smart_barrier');
  const [cadParams, setCadParams] = useState<CadParams>({
    armLengthMm: 160,
    mountHeightMm: 90,
    armThicknessMm: 6,
    payloadGrams: 20
  });

  // 3D Twin Hardware Telemetry
  const [obstacleDistanceCm, setObstacleDistanceCm] = useState(35);
  const [servoAngleDeg, setServoAngleDeg] = useState(0);
  const [ledState, setLedState] = useState(0);

  // AI Ghost Cursor state
  const [cursorState, setCursorState] = useState<GhostCursorState>({
    visible: false,
    x: 0,
    y: 0,
    actionText: '',
    isDragging: false,
    isClicking: false
  });

  // Dynamic animated wire in progress
  const [animatingWire, setAnimatingWire] = useState<{
    from: string;
    to: string;
    color: string;
    progress: number;
  } | null>(null);

  // Status Badges
  const [isSimulating, setIsSimulating] = useState(false);
  const [lintStatus, setLintStatus] = useState<'ok' | 'error' | 'idle'>('ok');
  const [buildStatus, setBuildStatus] = useState<'ok' | 'error' | 'pending'>('ok');

  // Compute live mechanical status for header badge
  const mechStats: MechanicalStats = computeMechanicalStats(cadParams, template3D);
  const mechanicalStatus = mechStats.status;

  // 1-Click 75-second Hult Prize Auto-Demo state
  const [isAutoDemoRunning, setIsAutoDemoRunning] = useState(false);
  const [autoDemoSeconds, setAutoDemoSeconds] = useState(0);
  const [demoTrigger, setDemoTrigger] = useState<{
    id: number;
    action: 'maze_start' | 'maze_victory' | 'line_slalom' | 'counter_set';
    value?: number;
  } | null>(null);
  const demoTimersRef = useRef<number[]>([]);
  const demoIntervalRef = useRef<number | null>(null);

  // Serial Monitor Logs & Screenshot
  const [serialLogs, setSerialLogs] = useState<string[]>([
    'Moniteur série initialisé (115200 bauds).'
  ]);
  const [screenshotBase64, setScreenshotBase64] = useState<string | null>(null);

  // Agent Chat & Live MCP Trace
  const [chatMessages, setChatMessages] = useState<
    Array<{ id: string; sender: 'user' | 'agent' | 'system'; text: string; timestamp: string }>
  >([
    {
      id: 'init-1',
      sender: 'agent',
      text: 'Bonjour ! Je suis votre Agent Mécatronique IA. Je peux concevoir vos circuits 2D, configurer votre CAO 3D paramétrique, générer le code synchronisé en 3 langages (Blockly, C++, Python) et vérifier le tout en simulation fermée Wokwi.',
      timestamp: '12:00'
    }
  ]);

  const [mcpEvents, setMcpEvents] = useState<McpToolEvent[]>([]);

  const [agentStatus, setAgentStatus] = useState<{
    state: 'idle' | 'thinking' | 'acting' | 'verifying';
    message: string;
  }>({
    state: 'idle',
    message: 'Prêt'
  });

  // Handle incoming WebSocket messages from FastAPI backend
  const handleServerMessage = useCallback((msg: WSServerMessage) => {
    switch (msg.type) {
      case 'agent:status':
        setAgentStatus(msg.payload);
        if (msg.payload.state === 'idle') {
          const hideId = window.setTimeout(() => {
            setCursorState((prev) => ({ ...prev, visible: false, isDragging: false, isClicking: false }));
          }, 350);
          cursorTimersRef.current.push(hideId);
        }
        break;

      case 'agent:add_component': {
        clearCursorTimers();
        const { partType, partId, top, left, attrs, delayMs = 400 } = msg.payload as any;
        const partSize = getPartSize(partType, partId);
        const partMeta = getCatalogPart(partType);
        const centerX = left + (partSize.width || partMeta?.width || 60) / 2;
        const centerY = top + (partSize.height || partMeta?.height || 60) / 2;

        // Complete strictly inside delayMs so cursor & component drop never lag behind backend
        const stepBudget = Math.max(240, Math.min(delayMs - 40, 360));
        const dropAt = Math.round(stepBudget * 0.65);

        setHighlightedPartType(partType);
        // Move cursor smoothly toward target placement coordinate while dragging part preview
        setCursorState({
          visible: true,
          x: centerX,
          y: centerY,
          actionText: `Placement ${partId}...`,
          isDragging: true,
          draggedPartType: partType,
          isClicking: false,
          durationMs: dropAt
        });

        const tDrop = window.setTimeout(() => {
          setCursorState({
            visible: true,
            x: centerX,
            y: centerY,
            actionText: `${partId} placé ✓`,
            isDragging: false,
            draggedPartType: undefined,
            isClicking: true,
            durationMs: 60
          });
          setHighlightedPartType(undefined);

          // Add part to diagram immediately on cursor click
          setDiagram((prev) => {
            const exists = prev.parts.some((p) => p.id === partId);
            if (exists) return prev;
            const next = {
              ...prev,
              parts: [...prev.parts, { type: partType, id: partId, top, left, attrs: attrs || {} }]
            };
            diagramRef.current = next;
            return next;
          });
        }, dropAt);

        const tRelease = window.setTimeout(() => {
          setCursorState((prev) => ({ ...prev, isClicking: false }));
        }, stepBudget);

        const tHide = window.setTimeout(() => {
          setCursorState((prev) => ({ ...prev, visible: false }));
        }, stepBudget + 700);

        cursorTimersRef.current.push(tDrop, tRelease, tHide);
        break;
      }

      case 'agent:connect_wire': {
        clearCursorTimers();
        const { fromPart, fromPin, toPart, toPin, color, delayMs = 400 } = msg.payload as any;
        const from = `${fromPart}:${fromPin}`;
        const to = `${toPart}:${toPin}`;

        // Resolve exact canvas coordinates of source & destination pins
        const partsList = diagramRef.current.parts;
        const srcPart = partsList.find((p) => p.id === fromPart);
        const dstPart = partsList.find((p) => p.id === toPart);

        const p1 = srcPart
          ? getPinAbsolutePosition(srcPart.type, fromPin, srcPart.top, srcPart.left, srcPart.rotate || 0, srcPart.id)
          : { x: 220, y: 200 };
        const p2 = dstPart
          ? getPinAbsolutePosition(dstPart.type, toPin, dstPart.top, dstPart.left, dstPart.rotate || 0, dstPart.id)
          : { x: 400, y: 200 };

        const stepBudget = Math.max(240, Math.min(delayMs - 40, 360));
        const glideStartAt = Math.round(stepBudget * 0.28);
        const finishAt = Math.round(stepBudget * 0.88);

        // 1. Snap cursor cleanly onto source pin & click to start wire
        setCursorState({
          visible: true,
          x: p1.x,
          y: p1.y,
          actionText: `${from} → ${to}`,
          isDragging: false,
          isClicking: true,
          durationMs: glideStartAt
        });
        setAnimatingWire({ from, to, color, progress: 0.12 });

        // 2. Glide cursor directly to destination pin in exact sync with wire draw
        const tGlide = window.setTimeout(() => {
          setCursorState({
            visible: true,
            x: p2.x,
            y: p2.y,
            actionText: `${from} → ${to}`,
            isDragging: false,
            isClicking: false,
            durationMs: finishAt - glideStartAt
          });
          setAnimatingWire({ from, to, color, progress: 0.8 });
        }, glideStartAt);

        // 3. Click destination pin & commit permanent wire at exact arrival
        const tFinish = window.setTimeout(() => {
          setAnimatingWire(null);
          setCursorState({
            visible: true,
            x: p2.x,
            y: p2.y,
            actionText: 'Fil connecté ✓',
            isDragging: false,
            isClicking: true,
            durationMs: 60
          });
          setDiagram((prev) => {
            const next = {
              ...prev,
              connections: [...prev.connections, [from, to, color, ['v0']] as WireConnection]
            };
            diagramRef.current = next;
            return next;
          });
        }, finishAt);

        const tHide = window.setTimeout(() => {
          setCursorState((prev) => ({ ...prev, visible: false, isClicking: false }));
        }, stepBudget + 700);

        cursorTimersRef.current.push(tGlide, tFinish, tHide);
        break;
      }

      case 'agent:assembly3d_updated':
        setTemplate3D(msg.payload.template as any);
        setCadParams(msg.payload.params);
        break;

      case 'agent:set_code':
        if (msg.payload.cppCode) setCppCode(msg.payload.cppCode);
        if (msg.payload.pythonCode) setPythonCode(msg.payload.pythonCode);
        break;

      case 'workspace:sync':
        clearCursorTimers();
        setAnimatingWire(null);
        diagramRef.current = msg.payload.diagram;
        setDiagram(msg.payload.diagram);
        if (msg.payload.assembly) {
          setTemplate3D(msg.payload.assembly.template as any);
          setCadParams(msg.payload.assembly.params);
        }
        if (msg.payload.cppCode) setCppCode(msg.payload.cppCode);
        break;

      case 'mcp:tool_start': {
        const newEv: McpToolEvent = {
          callId: msg.payload.callId,
          tool: msg.payload.tool,
          input: msg.payload.input,
          status: 'started',
          timestamp: Date.now()
        };
        setMcpEvents((prev) => {
          if (prev.some((ev) => ev.callId === newEv.callId)) return prev;
          return [newEv, ...prev.slice(0, 30)];
        });
        break;
      }

      case 'mcp:tool_result': {
        setMcpEvents((prev) =>
          prev.map((ev) =>
            ev.callId === msg.payload.callId
              ? {
                  ...ev,
                  result: msg.payload.result,
                  success: msg.payload.success,
                  durationMs: msg.payload.durationMs,
                  status: msg.payload.success ? 'completed' : 'failed'
                }
              : ev
          )
        );
        break;
      }

      case 'hardware:telemetry': {
        const { dist, angle, led } = msg.payload;
        if (dist !== undefined) setObstacleDistanceCm(dist);
        if (angle !== undefined) setServoAngleDeg(angle);
        if (led !== undefined) setLedState(led);
        break;
      }

      case 'sim:serial_output':
        setSerialLogs((prev) => [...prev.slice(-120), msg.payload.text]);
        break;

      case 'sim:screenshot':
        setScreenshotBase64(msg.payload.base64);
        break;

      case 'sim:state':
        setIsSimulating(msg.payload.running);
        if (msg.payload.running) {
          const label = msg.payload.status === 'local_loop' ? 'Télémétrie simulée localement' : 'Simulation Wokwi';
          setSerialLogs((logs) => [...logs, label]);
        }
        break;
    }
  }, [clearCursorTimers]);

  const { isConnected, sendMessage } = useWebSocket({
    onMessage: handleServerMessage
  });

  // Initialize Web Components on mount
  useEffect(() => {
    initWokwiElements();
  }, []);

  // Send obstacle distance update over WebSocket when user slides 3D obstacle
  const handleObstacleDistanceChange = (newDistCm: number) => {
    setObstacleDistanceCm(newDistCm);
    // Coupling: if distance < 20cm, open barrier immediately in local state
    if (newDistCm < 20) {
      setServoAngleDeg(90);
      setLedState(1);
    } else {
      setServoAngleDeg(0);
      setLedState(0);
    }
    // Relay to backend Wokwi simulation
    sendMessage('ui:3d_sensor_update', {
      partId: 'ultrasonic1',
      control: 'distance',
      value: newDistCm
    });
  };

  // Compile code
  const handleCompile = () => {
    setIsCompiling(true);
    setBuildStatus('pending');
    sendMessage('ui:manual_compile', { inoCode: cppCode });
    setTimeout(() => {
      setIsCompiling(false);
      setBuildStatus('ok');
    }, 1000);
  };

  // Toggle simulation
  const handleToggleSimulation = () => {
    const nextState = !isSimulating;
    setIsSimulating(nextState);
    sendMessage('ui:simulation_toggle', { action: nextState ? 'start' : 'stop' });
  };

  // Handle Preset selection
  const handleSelectPreset = (presetId: string) => {
    sendMessage('chat:send_prompt', {
      prompt: `Exécuter ${presetId}`,
      presetId
    });

    let promptText = '';
    if (presetId === 'smart_barrier') {
      promptText =
        'Preset 1 : Crée une barrière automatique intelligente avec Arduino Uno, capteur ultrason HC-SR04, servo moteur, LED d’alerte et bras mécanique 3D de 160 mm.';
      setTemplate3D('smart_barrier');
    } else if (presetId === 'robotic_arm') {
      promptText =
        'Preset 2 : Crée un contrôleur de bras robotisé avec Arduino Uno, potentiomètre, bouton E-Stop, servo et LED d’alarme sur seuil.';
      setTemplate3D('robotic_arm_single');
    } else if (presetId === 'rover_obstacle') {
      promptText =
        'Preset 3 (Étudiant) : Crée un rover autonome éviteur d’obstacles avec Arduino Uno, télémètre ultrason HC-SR04 monté sur servo radar, buzzer et calcul de traction.';
      setTemplate3D('rover_obstacle');
    } else if (presetId === 'rover_line_follower') {
      promptText =
        'Preset 4 (Étudiant) : Crée un robot suiveur de ligne avec Arduino Uno, 2 capteurs infrarouges analogiques, servomoteur de direction et bargraph d’état.';
      setTemplate3D('rover_line_follower');
    } else if (presetId === 'seven_segment_counter') {
      promptText =
        'Preset 5 (Étudiant) : Crée un compteur 0 à 9 avec Arduino Uno, un bouton poussoir et un afficheur 7 segments à LED. À chaque clic sur le bouton, incrémente le chiffre.';
      setTemplate3D('seven_segment_counter');
    }

    setChatMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        sender: 'user',
        text: promptText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  // Reset workspace
  const handleResetWorkspace = () => {
    sendMessage('ui:reset_workspace');
    setDiagram({
      version: 1,
      parts: [{ type: 'wokwi-arduino-uno', id: 'uno', top: 120, left: 100, attrs: {} }],
      connections: []
    });
    setSerialLogs(['Workspace réinitialisé.']);
  };

  // Cleanup helper for 75s Auto-Demo
  const stopAutoDemo = useCallback(() => {
    demoTimersRef.current.forEach((id) => window.clearTimeout(id));
    demoTimersRef.current = [];
    if (demoIntervalRef.current !== null) {
      window.clearInterval(demoIntervalRef.current);
      demoIntervalRef.current = null;
    }
    setHighlightedPartType(undefined);
    setIsAutoDemoRunning(false);
  }, []);

  useEffect(() => {
    return () => stopAutoDemo();
  }, [stopAutoDemo]);

  // Fluid Layout Switchers (prevent panel collisions on <1600px screens)
  const handleToggleChat = () => {
    const next = !isChatOpen;
    setIsChatOpen(next);
    if (next && typeof window !== 'undefined' && window.innerWidth < 1600) {
      setIsDrawerOpen(false);
    }
  };

  const handleToggleDrawer = () => {
    const next = !isDrawerOpen;
    setIsDrawerOpen(next);
    if (next && typeof window !== 'undefined' && window.innerWidth < 1600) {
      setIsChatOpen(false);
    }
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    if (mode === 'split' && typeof window !== 'undefined' && window.innerWidth < 1550) {
      if (isChatOpen && isDrawerOpen) {
        setIsDrawerOpen(false);
      }
      if (isCodeStudioOpen && rightLayoutMode === 'split3d') {
        setIsCadInspectorOpen(false);
      }
    }
  };

  const handleSwitchRightLayoutMode = () => {
    const next = rightLayoutMode === 'tabbed' ? 'split3d' : 'tabbed';
    setRightLayoutMode(next);
    localStorage.setItem('protolab_right_layout', next);
    if (next === 'tabbed') {
      setIsCodeStudioOpen(true);
      setCodeTab('cad');
    } else {
      setIsCadInspectorOpen(true);
      if (viewMode === 'circuit2d') {
        setViewMode('split');
      }
    }
  };

  const handleOpenCad = () => {
    if (rightLayoutMode === 'tabbed') {
      setIsCodeStudioOpen(true);
      setCodeTab('cad');
    } else {
      if (viewMode === 'circuit2d') {
        setViewMode('split');
      }
      setIsCadInspectorOpen((prev) => !prev);
    }
  };

  // 1-Click 75-Second Pitch Video Auto-Demo Choreography
  const startAutoDemo = () => {
    if (isAutoDemoRunning) {
      stopAutoDemo();
      return;
    }

    stopAutoDemo();
    setIsAutoDemoRunning(true);
    setAutoDemoSeconds(0);

    const schedule = (delayMs: number, fn: () => void) => {
      const id = window.setTimeout(fn, delayMs);
      demoTimersRef.current.push(id);
    };

    demoIntervalRef.current = window.setInterval(() => {
      setAutoDemoSeconds((prev) => {
        if (prev >= 75) return 75;
        return prev + 1;
      });
    }, 1000);

    // 0:00 - 0:06 | Stage 1: Clean 2-View Split Overview (2D + 3D ONLY, zero side panels)
    setTheme('light');
    localStorage.setItem('protolab_theme', 'light');
    setRightLayoutMode('tabbed');
    setIsChatOpen(false);
    setIsDrawerOpen(false);
    setIsCodeStudioOpen(false);
    setIsCadInspectorOpen(false);
    setViewMode('split');
    setSplitPercent(50);
    handleResetWorkspace();
    setTemplate3D('smart_barrier');
    setCadParams({ armLengthMm: 160, mountHeightMm: 90, armThicknessMm: 6, payloadGrams: 20 });
    handleObstacleDistanceChange(35);

    // 0:06 - 0:22 | Stage 2: 2D Circuit + Agent IA + Components Drawer -> AI Ghost Cursor builds & wires
    schedule(6000, () => {
      setIsCodeStudioOpen(false);
      setChatWidth(285);
      setDrawerWidth(235);
      setIsChatOpen(true);
      setIsDrawerOpen(true);
      setViewMode('circuit2d');
      setHighlightedPartType('wokwi-hc-sr04');
    });
    schedule(7200, () => setHighlightedPartType('wokwi-servo'));
    schedule(8200, () => {
      setHighlightedPartType(undefined);
      handleSelectPreset('smart_barrier');
    });

    // 0:22 - 0:34 | Stage 3: Close Components & Agent -> Open Code IDE beside wired 2D Circuit
    schedule(22000, () => {
      setIsDrawerOpen(false);
      setIsChatOpen(false);
      setRightLayoutMode('tabbed');
      setCodeStudioWidth(480);
      setIsCodeStudioOpen(true);
      setViewMode('circuit2d');
      setCodeTab('blocks');
      setLintStatus('ok');
      setBuildStatus('ok');
    });
    schedule(26000, () => {
      setCodeTab('cpp');
      setBuildStatus('ok');
    });
    schedule(30000, () => {
      setCodeTab('python');
    });

    // 0:34 - 0:46 | Stage 4: Close Code IDE -> Pure Full-Screen 3D Digital Twin Stage
    schedule(34000, () => {
      setIsChatOpen(false);
      setIsDrawerOpen(false);
      setIsCodeStudioOpen(false);
      setViewMode('twin3d');
      setTemplate3D('rover_obstacle');
      setDemoTrigger({ id: Date.now(), action: 'maze_start' });
    });
    schedule(40000, () => {
      setTemplate3D('rover_line_follower');
      setDemoTrigger({ id: Date.now() + 1, action: 'line_slalom' });
    });

    // 0:46 - 0:58 | Stage 5: 3D Barrier + CAO 3D Inspector ONLY (Torque Overload -> Nominal -> Trigger)
    schedule(46000, () => {
      setIsChatOpen(false);
      setIsDrawerOpen(false);
      setRightLayoutMode('tabbed');
      setCodeStudioWidth(360);
      setIsCodeStudioOpen(true);
      setViewMode('twin3d');
      setCodeTab('cad');
      setTemplate3D('smart_barrier');
      setCadParams({ armLengthMm: 160, mountHeightMm: 90, armThicknessMm: 6, payloadGrams: 20 });
      handleObstacleDistanceChange(35);
    });
    schedule(47800, () => {
      // Trigger dramatic Motor Overload Alert (> 100%)
      setCadParams({ armLengthMm: 275, mountHeightMm: 90, armThicknessMm: 10, payloadGrams: 135 });
    });
    schedule(51500, () => {
      // Recover back to Nominal Green
      setCadParams({ armLengthMm: 160, mountHeightMm: 90, armThicknessMm: 6, payloadGrams: 20 });
    });
    schedule(54000, () => {
      // Slide 3D obstacle inside 20cm threshold -> Barrier lifts 90° + Red Alert LED
      handleObstacleDistanceChange(12);
    });

    // 0:58 - 1:15 | Stage 6: Close CAO Dock -> Full-Screen 3D Climax (7-Segment -> Maze Victory)
    schedule(58000, () => {
      setIsChatOpen(false);
      setIsDrawerOpen(false);
      setIsCodeStudioOpen(false);
      setViewMode('twin3d');
      setTemplate3D('seven_segment_counter');
      setDemoTrigger({ id: Date.now() + 2, action: 'counter_set', value: 0 });
    });
    schedule(59500, () => {
      setDemoTrigger({ id: Date.now() + 3, action: 'counter_set', value: 1 });
    });
    schedule(61000, () => {
      setDemoTrigger({ id: Date.now() + 4, action: 'counter_set', value: 2 });
    });
    schedule(62500, () => {
      setDemoTrigger({ id: Date.now() + 5, action: 'counter_set', value: 3 });
    });
    schedule(64000, () => {
      setViewMode('twin3d');
      setTemplate3D('rover_obstacle');
      setDemoTrigger({ id: Date.now() + 6, action: 'maze_victory' });
    });

    // 1:15 | End cleanly for Slide 6 transition
    schedule(75000, () => {
      stopAutoDemo();
    });
  };

  if (currentPage === 'pricing') {
    return (
      <PricingPage
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onNavigateStudio={() => navigateTo('studio')}
      />
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-50 dark:bg-studio-950 font-sans transition-colors duration-150">
      {/* Top Header */}
      <StudioHeader
        isSimulating={isSimulating}
        onToggleSimulation={handleToggleSimulation}
        lintStatus={lintStatus}
        buildStatus={buildStatus}
        mechanicalStatus={mechanicalStatus}
        onSelectPreset={handleSelectPreset}
        onResetWorkspace={handleResetWorkspace}
        isAutoDemoRunning={isAutoDemoRunning}
        autoDemoSeconds={autoDemoSeconds}
        onToggleAutoDemo={startAutoDemo}
        onOpenPricing={() => navigateTo('pricing')}
      />

      {/* Main Studio Body with VS Code Activity Bar & Workspaces */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* VS Code Left Activity Bar */}
        <ActivityBar
          isChatOpen={isChatOpen}
          onToggleChat={handleToggleChat}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={handleToggleDrawer}
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
          isCodeOpen={isCodeStudioOpen}
          onToggleCode={() => setIsCodeStudioOpen(!isCodeStudioOpen)}
          onOpenCad={handleOpenCad}
          isCadActive={
            rightLayoutMode === 'tabbed'
              ? isCodeStudioOpen && codeTab === 'cad'
              : viewMode !== 'circuit2d' && isCadInspectorOpen
          }
          rightLayoutMode={rightLayoutMode}
          onSwitchRightLayoutMode={handleSwitchRightLayoutMode}
          mcpCount={mcpEvents.length}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onOpenPricing={() => navigateTo('pricing')}
        />

        {/* Left Zone: AI Agent & MCP Trace (Collapsible) */}
        {isChatOpen && (
          <>
            <ChatPanel
              messages={chatMessages}
              mcpEvents={mcpEvents}
              agentStatus={agentStatus}
              onSendPrompt={(prompt, preset) => {
                setChatMessages((prev) => [
                  ...prev,
                  {
                    id: `msg-${Date.now()}`,
                    sender: 'user',
                    text: prompt,
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  }
                ]);
                sendMessage('chat:send_prompt', { prompt, presetId: preset });
              }}
              width={chatWidth}
              theme={theme}
            />

            {/* Resizer Handle between ChatPanel and Center Zone */}
            <ResizeHandle
              direction="col"
              onResize={(delta) => {
                setChatWidth((prev) => {
                  const next = Math.max(220, Math.min(600, prev + delta));
                  localStorage.setItem('protolab_chat_width', next.toString());
                  return next;
                });
              }}
              onReset={() => {
                setChatWidth(320);
                localStorage.setItem('protolab_chat_width', '320');
              }}
              tooltip="Ajuster la largeur de l'Agent IA • Double-clic pour réinitialiser (320px)"
            />
          </>
        )}

        {/* Center Zone: 2D Canvas and/or 3D Twin Viewport based on viewMode */}
        <div ref={splitContainerRef} className="flex-1 min-w-0 flex overflow-hidden relative">
          {/* Parts Drawer (Only shown in 2D or Split mode) */}
          {viewMode !== 'twin3d' && (
            <PartsDrawer
              isOpen={isDrawerOpen}
              onToggle={handleToggleDrawer}
              highlightedPartType={highlightedPartType}
              width={drawerWidth}
              onResizeWidth={(w) => {
                setDrawerWidth(w);
                localStorage.setItem('protolab_drawer_width', w.toString());
              }}
              onAddPart={(partType) => {
                const existingCount = diagram.parts.filter((p) => p.type === partType).length;
                const short = partType.replace('wokwi-', '').replace(/-/g, '_');
                const newId = `${short}${existingCount + 1}`;
                setDiagram({
                  ...diagram,
                  parts: [
                    ...diagram.parts,
                    { type: partType, id: newId, top: 150 + existingCount * 20, left: 350, attrs: {} }
                  ]
                });
              }}
            />
          )}

          {/* Pure 2D Circuit Mode */}
          {viewMode === 'circuit2d' && (
            <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden relative">
              <CircuitCanvas
                diagram={diagram}
                onDiagramChange={setDiagram}
                cursorState={cursorState}
                animatingWire={animatingWire}
                serialLogs={serialLogs}
                screenshotBase64={screenshotBase64}
                onClearSerial={() => setSerialLogs([])}
                isSimulating={isSimulating}
                servoAngleDeg={servoAngleDeg}
                ledState={ledState}
                obstacleDistanceCm={obstacleDistanceCm}
              />
            </div>
          )}

          {/* Pure 3D Twin Mode */}
          {viewMode === 'twin3d' && (
            <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden relative">
              <TwinViewport
                cadParams={cadParams}
                onCadParamsChange={(p) => {
                  setCadParams(p);
                  sendMessage('ui:set_cad_param', { param: 'armLengthMm', value: p.armLengthMm });
                }}
                obstacleDistanceCm={obstacleDistanceCm}
                onObstacleDistanceChange={handleObstacleDistanceChange}
                servoAngleDeg={servoAngleDeg}
                ledState={ledState}
                template={template3D}
                onTemplateChange={setTemplate3D}
                theme={theme}
                demoTrigger={demoTrigger}
                showSideCadInspector={rightLayoutMode === 'split3d'}
                isCadInspectorOpen={isCadInspectorOpen}
                onToggleCadInspector={() => setIsCadInspectorOpen((p) => !p)}
                onSwitchRightLayoutMode={handleSwitchRightLayoutMode}
              />
            </div>
          )}

          {/* Split Mode: Resizable Flex Split inside its own bounded min-w-0 wrapper (never overflows!) */}
          {viewMode === 'split' && (
            <div ref={splitViewportRef} className="flex-1 min-w-0 h-full flex overflow-hidden relative">
              {/* 2D Circuit Canvas Container */}
              <div
                style={{ flex: splitPercent }}
                className="min-w-0 h-full flex flex-col overflow-hidden relative"
              >
                <CircuitCanvas
                  diagram={diagram}
                  onDiagramChange={setDiagram}
                  cursorState={cursorState}
                  animatingWire={animatingWire}
                  serialLogs={serialLogs}
                  screenshotBase64={screenshotBase64}
                  onClearSerial={() => setSerialLogs([])}
                  isSimulating={isSimulating}
                  servoAngleDeg={servoAngleDeg}
                  ledState={ledState}
                  obstacleDistanceCm={obstacleDistanceCm}
                />
              </div>

              {/* Splitter Handle between 2D and 3D */}
              <ResizeHandle
                direction="col"
                onResize={(_delta, e) => {
                  if (splitViewportRef.current) {
                    const rect = splitViewportRef.current.getBoundingClientRect();
                    if (rect.width > 200) {
                      const newPercent = Math.max(20, Math.min(80, ((e.clientX - rect.left) / rect.width) * 100));
                      setSplitPercent(newPercent);
                      localStorage.setItem('protolab_split_ratio', newPercent.toFixed(1));
                    }
                  }
                }}
                onReset={() => {
                  setSplitPercent(50);
                  localStorage.setItem('protolab_split_ratio', '50');
                }}
                tooltip="Ajuster la répartition 2D Circuit / 3D Jumeau • Double-clic pour 50% / 50%"
              />

              {/* 3D Twin Viewport Container */}
              <div
                style={{ flex: 100 - splitPercent }}
                className="min-w-0 h-full flex flex-col overflow-hidden relative"
              >
                <TwinViewport
                  cadParams={cadParams}
                  onCadParamsChange={(p) => {
                    setCadParams(p);
                    sendMessage('ui:set_cad_param', { param: 'armLengthMm', value: p.armLengthMm });
                  }}
                  obstacleDistanceCm={obstacleDistanceCm}
                  onObstacleDistanceChange={handleObstacleDistanceChange}
                  servoAngleDeg={servoAngleDeg}
                  ledState={ledState}
                  template={template3D}
                  onTemplateChange={setTemplate3D}
                  theme={theme}
                  demoTrigger={demoTrigger}
                  showSideCadInspector={rightLayoutMode === 'split3d'}
                  isCadInspectorOpen={isCadInspectorOpen}
                  onToggleCadInspector={() => setIsCadInspectorOpen((p) => !p)}
                  onSwitchRightLayoutMode={handleSwitchRightLayoutMode}
                />
              </div>
            </div>
          )}
        </div>

        {/* Resizer Handle between Center Zone and Code Studio when open */}
        {isCodeStudioOpen && (
          <ResizeHandle
            direction="col"
            onResize={(delta) => {
              setCodeStudioWidth((prev) => {
                const next = Math.max(280, Math.min(850, prev - delta));
                localStorage.setItem('protolab_code_width', next.toString());
                return next;
              });
            }}
            onReset={() => {
              setCodeStudioWidth(380);
              localStorage.setItem('protolab_code_width', '380');
            }}
            tooltip="Ajuster la largeur du Dock IDE & CAO • Double-clic pour réinitialiser (380px)"
          />
        )}

        {/* Right Zone: Unified Studio Dock (Code IDE + Optional Docked Inspecteur CAO) */}
        <CodeStudio
          isOpen={isCodeStudioOpen}
          onToggle={() => setIsCodeStudioOpen(!isCodeStudioOpen)}
          cppCode={cppCode}
          onCppCodeChange={setCppCode}
          pythonCode={pythonCode}
          onPythonCodeChange={setPythonCode}
          onBlocklySync={(newCpp, newPy) => {
            setCppCode(newCpp);
            setPythonCode(newPy);
          }}
          onCompile={handleCompile}
          isCompiling={isCompiling}
          theme={theme}
          width={codeStudioWidth}
          activeTab={codeTab}
          onTabChange={setCodeTab}
          rightLayoutMode={rightLayoutMode}
          onSwitchRightLayoutMode={handleSwitchRightLayoutMode}
          cadInspectorNode={
            <CadInspector
              params={cadParams}
              onChange={(p) => {
                setCadParams(p);
                sendMessage('ui:set_cad_param', { param: 'armLengthMm', value: p.armLengthMm });
              }}
              obstacleDistanceCm={obstacleDistanceCm}
              onObstacleDistanceChange={handleObstacleDistanceChange}
              template={template3D}
              onTemplateChange={setTemplate3D}
              embeddedInDock
              onSwitchLayoutMode={handleSwitchRightLayoutMode}
            />
          }
        />
      </div>

      {/* VS Code Bottom Status Bar */}
      <StatusBar
        isSimulating={isSimulating}
        buildStatus={buildStatus}
        lintStatus={lintStatus}
        mechanicalStatus={mechanicalStatus}
        template={template3D}
        theme={theme}
      />
    </div>
  );
};

export default App;
