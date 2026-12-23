import React, { useState, useEffect } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import {
  Play,
  Pause,
  RotateCcw,
  Pencil,
  CheckCircle2,
  AlertTriangle,
  Flag,
  Trophy,
  Zap,
  MousePointer,
  Sparkles
} from 'lucide-react';
import { CadParams, Template3D } from '../../types/cad';
import { SmartBarrier3D } from './models/SmartBarrier3D';
import { RoboticArm3D } from './models/RoboticArm3D';
import { RoverObstacle3D } from './models/RoverObstacle3D';
import { RoverLineFollower3D } from './models/RoverLineFollower3D';
import { SevenSegmentCounter3D } from './models/SevenSegmentCounter3D';
import { Obstacle3D } from './models/Obstacle3D';
import { CadInspector } from './CadInspector';
import { ResizeHandle } from '../common/ResizeHandle';
import { TrackDrawingBoard } from './TrackDrawingBoard';

interface TwinViewportProps {
  cadParams: CadParams;
  onCadParamsChange: (params: CadParams) => void;
  obstacleDistanceCm: number;
  onObstacleDistanceChange: (distCm: number) => void;
  servoAngleDeg: number;
  ledState: number;
  template: Template3D;
  onTemplateChange: (t: Template3D) => void;
  theme?: 'light' | 'dark';
  demoTrigger?: {
    id: number;
    action: 'maze_start' | 'maze_victory' | 'line_slalom' | 'counter_set';
    value?: number;
  } | null;
  showSideCadInspector?: boolean;
  isCadInspectorOpen?: boolean;
  onToggleCadInspector?: () => void;
  onSwitchRightLayoutMode?: () => void;
}

function makeFigure8Points(radius = 3.6, numPoints = 80): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < numPoints; i++) {
    const t = (i / numPoints) * Math.PI * 2;
    const x = radius * Math.sin(t);
    const z = (radius * 0.75) * Math.sin(t * 2);
    points.push(new THREE.Vector3(x, 0.005, z));
  }
  return points;
}

function makeOvalPoints(radiusX = 4.0, radiusZ = 2.8, numPoints = 80): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < numPoints; i++) {
    const t = (i / numPoints) * Math.PI * 2;
    const x = radiusX * Math.cos(t);
    const z = radiusZ * Math.sin(t);
    points.push(new THREE.Vector3(x, 0.005, z));
  }
  return points;
}

function makeSlalomPoints(numPoints = 80): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < numPoints; i++) {
    const t = (i / numPoints) * Math.PI * 2;
    const x = 3.8 * Math.cos(t);
    const z = 2.2 * Math.sin(t) + 1.2 * Math.sin(t * 3);
    points.push(new THREE.Vector3(x, 0.005, z));
  }
  return points;
}

export const TwinViewport: React.FC<TwinViewportProps> = ({
  cadParams,
  onCadParamsChange,
  obstacleDistanceCm,
  onObstacleDistanceChange,
  servoAngleDeg,
  ledState,
  template,
  onTemplateChange,
  theme = 'dark',
  demoTrigger,
  showSideCadInspector = true,
  isCadInspectorOpen = true,
  onToggleCadInspector,
  onSwitchRightLayoutMode
}) => {
  const isLight = theme === 'light';

  // Resizable CAD Inspector width state with localStorage persistence
  const [cadWidth, setCadWidth] = useState<number>(() => {
    const saved = localStorage.getItem('protolab_cad_width') || localStorage.getItem('stemai_cad_width');
    return saved ? Math.min(340, parseInt(saved, 10)) : 275;
  });

  const handleResizeCadWidth = (delta: number) => {
    setCadWidth((prev) => {
      const next = Math.max(220, Math.min(500, prev - delta));
      localStorage.setItem('protolab_cad_width', next.toString());
      return next;
    });
  };

  // State for Preset 3: Labyrinth Solver
  const [mazeIsPlaying, setMazeIsPlaying] = useState(true);
  const [mazeSpeed, setMazeSpeed] = useState<1 | 2>(1);
  const [mazeResetKey, setMazeResetKey] = useState(0);
  const [mazeInitialWp, setMazeInitialWp] = useState(0);
  const [mazeStats, setMazeStats] = useState({
    state: 'NAVIGATING',
    distanceCm: 120,
    radarAngleDeg: 0,
    stepIndex: 0,
    totalSteps: 7,
    isFinished: false
  });

  // State for Preset 4: Line Follower
  const [isDrawingBoardOpen, setIsDrawingBoardOpen] = useState(false);
  const [isRobotRunning, setIsRobotRunning] = useState(false);
  const [activeTrackPreset, setActiveTrackPreset] = useState<'figure8' | 'oval' | 'slalom' | 'custom'>('figure8');
  const [trackPoints, setTrackPoints] = useState<THREE.Vector3[]>(() => makeFigure8Points());
  const [kpGain, setKpGain] = useState(0.08);
  const [lineStats, setLineStats] = useState({
    errorMm: 0,
    steerAngleDeg: 0,
    kp: 0.08,
    speedL: 4.5,
    speedR: 4.5,
    state: 'CENTERED' as 'CENTERED' | 'TURNING_LEFT' | 'TURNING_RIGHT'
  });

  // State for Preset 5: 7-Segment Counter
  const [counterVal, setCounterVal] = useState(0);

  // React to Auto-Demo sequence triggers from App.tsx
  useEffect(() => {
    if (!demoTrigger) return;
    if (demoTrigger.action === 'maze_start') {
      setMazeInitialWp(0);
      setMazeSpeed(2);
      setMazeIsPlaying(true);
      setMazeResetKey((k) => k + 1);
    } else if (demoTrigger.action === 'maze_victory') {
      setMazeInitialWp(5);
      setMazeSpeed(2);
      setMazeIsPlaying(true);
      setMazeResetKey((k) => k + 1);
    } else if (demoTrigger.action === 'line_slalom') {
      setActiveTrackPreset('slalom');
      setTrackPoints(makeSlalomPoints());
      setIsRobotRunning(true);
    } else if (demoTrigger.action === 'counter_set') {
      setCounterVal(demoTrigger.value ?? 0);
    }
  }, [demoTrigger]);

  const handleSelectTrackPreset = (preset: 'figure8' | 'oval' | 'slalom') => {
    setActiveTrackPreset(preset);
    if (preset === 'figure8') setTrackPoints(makeFigure8Points());
    if (preset === 'oval') setTrackPoints(makeOvalPoints());
    if (preset === 'slalom') setTrackPoints(makeSlalomPoints());
  };

  const handleApplyCustomTrack = (points: THREE.Vector3[], launch: boolean) => {
    setActiveTrackPreset('custom');
    setTrackPoints(points);
    if (launch) {
      setIsRobotRunning(true);
    }
  };

  return (
    <div
      className={`flex-1 min-w-0 flex h-full overflow-hidden relative transition-colors duration-200 ${
        isLight ? 'bg-slate-100/80' : 'bg-[#070a0f]'
      }`}
    >
      {/* 3D WebGL Canvas */}
      <div className="flex-1 min-w-0 relative h-full overflow-hidden">
        <Canvas
          shadows
          camera={{ position: [0, 9.5, 9.5], fov: 48 }}
          className="w-full h-full"
        >
          {/* Lighting */}
          <ambientLight intensity={isLight ? 0.9 : 0.65} />
          <directionalLight
            position={[6, 12, 6]}
            intensity={isLight ? 1.4 : 1.3}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0001}
          />
          <directionalLight position={[-6, 6, -6]} intensity={isLight ? 0.6 : 0.45} />

          {/* Workshop Engineering Grid */}
          <Grid
            renderOrder={-1}
            position={[0, 0, 0]}
            infiniteGrid
            cellSize={0.5}
            cellThickness={0.6}
            cellColor={isLight ? '#cbd5e1' : '#1e293b'}
            sectionSize={2.0}
            sectionThickness={1.2}
            sectionColor={isLight ? '#94a3b8' : '#334155'}
            fadeDistance={30}
          />

          {/* 3D Models according to selected Template */}
          {template === 'smart_barrier' && (
            <>
              <SmartBarrier3D
                cadParams={cadParams}
                currentAngleDeg={servoAngleDeg}
                ledOn={ledState === 1}
              />
              <Obstacle3D
                distanceCm={obstacleDistanceCm}
                onDistanceChange={onObstacleDistanceChange}
              />
            </>
          )}

          {template === 'robotic_arm_single' && (
            <RoboticArm3D
              cadParams={cadParams}
              currentAngleDeg={servoAngleDeg}
              ledOn={ledState === 1}
            />
          )}

          {template === 'rover_obstacle' && (
            <RoverObstacle3D
              key={mazeResetKey}
              cadParams={cadParams}
              currentAngleDeg={servoAngleDeg}
              ledOn={ledState === 1}
              obstacleDistanceCm={obstacleDistanceCm}
              isPlaying={mazeIsPlaying}
              speedMultiplier={mazeSpeed}
              initialWaypointIndex={mazeInitialWp}
              onTelemetryUpdate={setMazeStats}
            />
          )}

          {template === 'rover_line_follower' && (
            <RoverLineFollower3D
              cadParams={cadParams}
              currentAngleDeg={servoAngleDeg}
              ledOn={ledState === 1}
              trackPoints={trackPoints}
              isRunning={isRobotRunning}
              kpGain={kpGain}
              onTelemetryUpdate={setLineStats}
            />
          )}

          {template === 'seven_segment_counter' && (
            <SevenSegmentCounter3D
              cadParams={cadParams}
              count={counterVal}
              onIncrement={() => setCounterVal((c) => (c + 1) % 10)}
              onReset={() => setCounterVal(0)}
            />
          )}

          {/* Camera Controls */}
          <OrbitControls
            makeDefault
            minDistance={2}
            maxDistance={18}
            maxPolarAngle={Math.PI / 2 - 0.05}
          />
        </Canvas>

        {/* -------------------------------------------------------------
            PRESET 3 (Labyrinthe Rover): Interactive Controls & HUD
           ------------------------------------------------------------- */}
        {template === 'rover_obstacle' && (
          <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="flex items-center space-x-2 bg-white/95 dark:bg-studio-900/90 backdrop-blur-md border border-slate-200 dark:border-studio-800 rounded-lg p-1.5 shadow-lg pointer-events-auto">
              <button
                onClick={() => setMazeIsPlaying((p) => !p)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  mazeIsPlaying
                    ? 'bg-amber-500 hover:bg-amber-600 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {mazeIsPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{mazeIsPlaying ? 'Pause' : 'Lancer Résolution'}</span>
              </button>

              <button
                onClick={() => {
                  setMazeInitialWp(0);
                  setMazeResetKey((k) => k + 1);
                  setMazeIsPlaying(true);
                }}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-studio-800 dark:hover:bg-studio-700 text-slate-700 dark:text-slate-200"
                title="Revenir au point DÉPART"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Départ</span>
              </button>

              <button
                onClick={() => setMazeSpeed((s) => (s === 1 ? 2 : 1))}
                className="px-2 py-1.5 rounded-md text-xs font-mono font-bold bg-blue-50 dark:bg-cyan-950/60 border border-blue-200 dark:border-cyan-800 text-blue-700 dark:text-cyan-300"
              >
                {mazeSpeed}x
              </button>
            </div>

            {/* Labyrinth Telemetry HUD */}
            <div className="flex items-center space-x-2 bg-white/95 dark:bg-studio-900/90 backdrop-blur-md border border-slate-200 dark:border-studio-800 rounded-lg px-3 py-1.5 shadow-lg text-[11px] font-mono pointer-events-auto">
              <div className="flex items-center space-x-1.5">
                <span className="text-slate-500 dark:text-slate-400">Mur avant :</span>
                <span
                  className={`font-bold ${
                    mazeStats.distanceCm <= 25 ? 'text-red-500 animate-pulse' : 'text-cyan-500'
                  }`}
                >
                  {mazeStats.distanceCm} cm
                </span>
              </div>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <div className="flex items-center space-x-1.5">
                <span className="text-slate-500 dark:text-slate-400">Radar :</span>
                <span className="font-bold text-blue-600 dark:text-blue-400">{mazeStats.radarAngleDeg}°</span>
              </div>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <div className="flex items-center space-x-1.5">
                <span
                  className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                    mazeStats.isFinished
                      ? 'bg-emerald-500 text-white'
                      : mazeStats.state === 'DETECTING' || mazeStats.state === 'SCANNING'
                      ? 'bg-red-500 text-white'
                      : mazeStats.state === 'TURNING'
                      ? 'bg-amber-500 text-white'
                      : 'bg-blue-600 text-white'
                  }`}
                >
                  {mazeStats.isFinished
                    ? '🏆 ARRIVÉE !'
                    : mazeStats.state === 'DETECTING'
                    ? 'DÉTECTION MUR'
                    : mazeStats.state === 'SCANNING'
                    ? 'SCAN RADAR'
                    : mazeStats.state === 'TURNING'
                    ? 'VIRAGE COULOIR'
                    : 'AVANCE'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* -------------------------------------------------------------
            PRESET 4 (Suiveur de Ligne): Interactive Studio Bar & PID HUD
           ------------------------------------------------------------- */}
        {template === 'rover_line_follower' && (
          <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="flex items-center space-x-1.5 bg-white/95 dark:bg-studio-900/90 backdrop-blur-md border border-slate-200 dark:border-studio-800 rounded-lg p-1.5 shadow-lg pointer-events-auto">
              {/* Button to Open Interactive Drawing Board */}
              <button
                onClick={() => {
                  setIsRobotRunning(false);
                  setIsDrawingBoardOpen(true);
                }}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white shadow-sm transition-all"
                title="Ouvrir le tableau pour dessiner un circuit personnalisé à la souris"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>✏️ Dessiner mon Circuit (Curseur)</span>
              </button>

              <div className="h-4 w-[1px] bg-slate-200 dark:bg-studio-800" />

              {/* Start / Pause Robot circulation */}
              <button
                onClick={() => setIsRobotRunning((r) => !r)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  isRobotRunning
                    ? 'bg-amber-500 hover:bg-amber-600 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {isRobotRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>{isRobotRunning ? 'Stopper' : 'Lancer le Robot'}</span>
              </button>

              <div className="h-4 w-[1px] bg-slate-200 dark:bg-studio-800" />

              {/* Quick Presets */}
              <button
                onClick={() => handleSelectTrackPreset('figure8')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                  activeTrackPreset === 'figure8'
                    ? 'bg-blue-100 dark:bg-cyan-950 text-blue-700 dark:text-cyan-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-studio-800'
                }`}
              >
                Circuit en 8
              </button>
              <button
                onClick={() => handleSelectTrackPreset('oval')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                  activeTrackPreset === 'oval'
                    ? 'bg-blue-100 dark:bg-cyan-950 text-blue-700 dark:text-cyan-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-studio-800'
                }`}
              >
                Ovale
              </button>
              <button
                onClick={() => handleSelectTrackPreset('slalom')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                  activeTrackPreset === 'slalom'
                    ? 'bg-blue-100 dark:bg-cyan-950 text-blue-700 dark:text-cyan-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-studio-800'
                }`}
              >
                Slalom
              </button>
            </div>

            {/* Real-time PID HUD */}
            <div className="flex items-center space-x-2 bg-white/95 dark:bg-studio-900/90 backdrop-blur-md border border-slate-200 dark:border-studio-800 rounded-lg px-3 py-1.5 shadow-lg text-[11px] font-mono pointer-events-auto">
              <div className="flex items-center space-x-1">
                <span className="text-slate-500 dark:text-slate-400">Statut :</span>
                <span
                  className={`font-bold ${
                    isRobotRunning ? 'text-emerald-500' : 'text-amber-500'
                  }`}
                >
                  {isRobotRunning ? 'EN COURSE' : 'À L’ARRÊT'}
                </span>
              </div>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <div className="flex items-center space-x-1">
                <span className="text-slate-500 dark:text-slate-400">Erreur :</span>
                <span
                  className={`font-bold ${
                    Math.abs(lineStats.errorMm) > 20 ? 'text-amber-500' : 'text-emerald-500'
                  }`}
                >
                  {lineStats.errorMm > 0 ? `+${lineStats.errorMm}` : lineStats.errorMm} mm
                </span>
              </div>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <div className="flex items-center space-x-1">
                <span className="text-slate-500 dark:text-slate-400">Braquage :</span>
                <span className="font-bold text-blue-600 dark:text-cyan-400">
                  {lineStats.steerAngleDeg > 0 ? `+${lineStats.steerAngleDeg}` : lineStats.steerAngleDeg}°
                </span>
              </div>
            </div>
          </div>
        )}

        {/* -------------------------------------------------------------
            PRESET 5 (Compteur 7 Segments & Bouton): Interactive Controls & HUD
           ------------------------------------------------------------- */}
        {template === 'seven_segment_counter' && (
          <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="flex items-center space-x-2 bg-white/95 dark:bg-studio-900/90 backdrop-blur-md border border-slate-200 dark:border-studio-800 rounded-lg p-1.5 shadow-lg pointer-events-auto">
              <button
                onClick={() => setCounterVal((c) => (c + 1) % 10)}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-red-600 hover:bg-red-700 text-white shadow-sm transition-all active:scale-95"
                title="Simuler un clic sur le bouton poussoir"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Clic Poussoir (+1)</span>
              </button>

              <button
                onClick={() => setCounterVal(0)}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-studio-800 dark:hover:bg-studio-700 text-slate-700 dark:text-slate-200 transition-colors"
                title="Réinitialiser le compteur à 0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset (0)</span>
              </button>
            </div>

            <div className="flex items-center space-x-2 bg-white/95 dark:bg-studio-900/90 backdrop-blur-md border border-slate-200 dark:border-studio-800 rounded-lg px-3 py-1.5 shadow-lg text-[11px] font-mono pointer-events-auto">
              <div className="flex items-center space-x-1.5">
                <span className="text-slate-500 dark:text-slate-400">Compteur :</span>
                <span className="font-bold text-red-500 text-sm">{counterVal}</span>
              </div>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <div className="flex items-center space-x-1.5">
                <span className="text-slate-500 dark:text-slate-400">Bouton :</span>
                <span className="font-bold text-blue-600 dark:text-cyan-400">D9 (PULLUP)</span>
              </div>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <div className="flex items-center space-x-1.5">
                <span className="text-slate-500 dark:text-slate-400">Segments :</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">D2 - D8</span>
              </div>
            </div>
          </div>
        )}

        {/* Generic 3D Telemetry Badge for Presets 1 & 2 */}
        {template !== 'rover_obstacle' && template !== 'rover_line_follower' && template !== 'seven_segment_counter' && (
          <div className="absolute top-3 left-3 z-10 flex items-center space-x-2 bg-white/90 dark:bg-studio-900/80 backdrop-blur-md border border-slate-200 dark:border-studio-800 rounded-lg px-2.5 py-1.5 text-[11px] font-mono shadow-md">
            <div className="flex items-center space-x-1">
              <span className="text-slate-500 dark:text-slate-400">Angle 3D :</span>
              <span className="text-blue-600 dark:text-cyan-400 font-bold">{Math.round(servoAngleDeg)}°</span>
            </div>
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <div className="flex items-center space-x-1">
              <span className="text-slate-500 dark:text-slate-400">LED 3D :</span>
              <span
                className={`font-bold ${
                  ledState === 1 ? 'text-red-500 animate-pulse' : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {ledState === 1 ? 'ACTIVE' : 'OFF'}
              </span>
            </div>
          </div>
        )}

        {/* Dedicated Track Drawing Board Modal for Preset 4 */}
        <TrackDrawingBoard
          isOpen={isDrawingBoardOpen}
          onClose={() => setIsDrawingBoardOpen(false)}
          onApplyTrack={handleApplyCustomTrack}
          onSelectPreset={handleSelectTrackPreset}
        />
      </div>

      {/* Side CAD Parameter Inspector (Only in Side-by-Side 3D Layout Mode) */}
      {showSideCadInspector && (
        <>
          {isCadInspectorOpen && (
            <ResizeHandle
              direction="col"
              onResize={handleResizeCadWidth}
              onReset={() => {
                setCadWidth(275);
                localStorage.setItem('protolab_cad_width', '275');
              }}
              tooltip="Ajuster la largeur de l'inspecteur CAO • Double-clic pour réinitialiser"
            />
          )}

          <CadInspector
            params={cadParams}
            onChange={onCadParamsChange}
            obstacleDistanceCm={obstacleDistanceCm}
            onObstacleDistanceChange={onObstacleDistanceChange}
            template={template}
            onTemplateChange={onTemplateChange}
            width={cadWidth}
            isOpen={isCadInspectorOpen}
            onToggle={onToggleCadInspector}
            onSwitchLayoutMode={onSwitchRightLayoutMode}
          />
        </>
      )}
    </div>
  );
};
