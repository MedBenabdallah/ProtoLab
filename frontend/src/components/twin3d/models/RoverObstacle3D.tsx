import React, { useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { CadParams } from '../../../types/cad';

interface RoverObstacle3DProps {
  cadParams: CadParams;
  currentAngleDeg?: number;
  ledOn?: boolean;
  obstacleDistanceCm?: number;
  onTelemetryUpdate?: (stats: {
    state: string;
    distanceCm: number;
    radarAngleDeg: number;
    stepIndex: number;
    totalSteps: number;
    isFinished: boolean;
  }) => void;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  onReset?: () => void;
  speedMultiplier?: number;
  initialWaypointIndex?: number;
}

// 100% Collision-Free Labyrinth Navigation Waypoints
// Corridors are 2.5m wide, rover is 0.72m wide -> Minimum 0.85m clearance from all walls!
const MAZE_WAYPOINTS: Array<{ pos: [number, number]; heading: number }> = [
  { pos: [-3.75, -3.75], heading: Math.PI },      // WP 0: DÉPART (Heading South)
  { pos: [-3.75, 3.5],   heading: Math.PI },      // WP 1: End Corridor 1 -> Wall detected at South -> Scan -> Turn East
  { pos: [-1.25, 3.5],   heading: Math.PI / 2 },  // WP 2: Crossover 1 -> Wall detected at East -> Turn North
  { pos: [-1.25, -3.5],  heading: 0 },            // WP 3: End Corridor 2 -> Wall detected at North -> Turn East
  { pos: [1.25, -3.5],   heading: Math.PI / 2 },  // WP 4: Crossover 2 -> Wall detected at East -> Turn South
  { pos: [1.25, 3.5],    heading: Math.PI },      // WP 5: End Corridor 3 -> Wall detected at South -> Turn East
  { pos: [3.75, 3.5],    heading: Math.PI / 2 },  // WP 6: Crossover 3 -> Wall detected at East -> Turn North
  { pos: [3.75, -3.75],  heading: 0 }             // WP 7: ARRIVÉE (Goal reached!)
];

// Clean Labyrinth Wall Geometry
const MAZE_WALLS = [
  // Outer Enclosure (10.2m x 10.2m)
  { x: 0, z: -4.95, w: 10.2, l: 0.22 }, // North Wall
  { x: 0, z: 4.95, w: 10.2, l: 0.22 },  // South Wall
  { x: -4.95, z: 0, w: 0.22, l: 10.2 }, // West Wall
  { x: 4.95, z: 0, w: 0.22, l: 10.2 },  // East Wall

  // Interior Divider 1: Between Corridor 1 and 2 (leaves 2.6m opening at bottom)
  { x: -2.5, z: -1.35, w: 0.22, l: 7.0 },

  // Interior Divider 2: Between Corridor 2 and 3 (leaves 2.6m opening at top)
  { x: 0.0, z: 1.35, w: 0.22, l: 7.0 },

  // Interior Divider 3: Between Corridor 3 and 4 (leaves 2.6m opening at bottom)
  { x: 2.5, z: -1.35, w: 0.22, l: 7.0 }
];

export const RoverObstacle3D: React.FC<RoverObstacle3DProps> = ({
  cadParams,
  onTelemetryUpdate,
  isPlaying = true,
  speedMultiplier = 1.0,
  initialWaypointIndex = 0
}) => {
  const safeInitIdx = Math.max(0, Math.min(MAZE_WAYPOINTS.length - 2, initialWaypointIndex));
  const roverGroupRef = useRef<THREE.Group>(null);
  const radarPivotRef = useRef<THREE.Group>(null);
  const leftWheelRef = useRef<THREE.Mesh>(null);
  const rightWheelRef = useRef<THREE.Mesh>(null);
  const finishTrophyRef = useRef<THREE.Group>(null);

  // Scaled dimensions from CAD
  const wheelRadius = Math.max(0.24, (cadParams.armLengthMm * 0.5) * 0.0045);
  const chassisWidth = 0.85;
  const chassisLength = 1.15;

  // Rover Autonomous Maze-Solving State Machine
  const [roverState, setRoverState] = useState<'NAVIGATING' | 'DETECTING' | 'SCANNING' | 'TURNING' | 'FINISHED'>('NAVIGATING');
  const [currentDistCm, setCurrentDistCm] = useState(120);
  const [radarAngle, setRadarAngle] = useState(0);

  // Internal mutable state
  const stateRef = useRef({
    currentPos: new THREE.Vector2(MAZE_WAYPOINTS[safeInitIdx].pos[0], MAZE_WAYPOINTS[safeInitIdx].pos[1]),
    headingRad: MAZE_WAYPOINTS[safeInitIdx].heading,
    targetHeadingRad: MAZE_WAYPOINTS[safeInitIdx].heading,
    subStateTimer: 0,
    radarSweepAngle: 0,
    waypointIdx: safeInitIdx,
    state: 'NAVIGATING' as 'NAVIGATING' | 'DETECTING' | 'SCANNING' | 'TURNING' | 'FINISHED',
    distCm: 120,
    wheelAngle: 0
  });

  useFrame((_, delta) => {
    // Spin finish trophy
    if (finishTrophyRef.current) {
      finishTrophyRef.current.rotation.y += delta * 1.5;
    }

    if (!isPlaying) return;

    const s = stateRef.current;
    const clampedDelta = Math.min(delta, 0.05) * speedMultiplier;

    // Finished State
    if (s.state === 'FINISHED') {
      if (roverGroupRef.current) {
        roverGroupRef.current.position.set(s.currentPos.x, wheelRadius, s.currentPos.y);
        roverGroupRef.current.rotation.y = s.headingRad;
      }
      return;
    }

    const targetWp = MAZE_WAYPOINTS[s.waypointIdx + 1];
    if (!targetWp) {
      s.state = 'FINISHED';
      setRoverState('FINISHED');
      onTelemetryUpdate?.({
        state: 'FINISHED',
        distanceCm: 0,
        radarAngleDeg: 0,
        stepIndex: MAZE_WAYPOINTS.length - 1,
        totalSteps: MAZE_WAYPOINTS.length - 1,
        isFinished: true
      });
      return;
    }

    const targetVec = new THREE.Vector2(targetWp.pos[0], targetWp.pos[1]);
    const toTarget = targetVec.clone().sub(s.currentPos);
    const distToWp = toTarget.length();

    // 1. NAVIGATING: Move strictly inside corridor toward next waypoint
    if (s.state === 'NAVIGATING') {
      // Align heading smoothly
      const desiredAngle = Math.atan2(toTarget.x, toTarget.y);
      s.headingRad = desiredAngle;

      // Distance to wall in front of heading
      const wallDistMeters = Math.max(0.2, distToWp);
      s.distCm = Math.min(250, Math.round(wallDistMeters * 50));
      setCurrentDistCm(s.distCm);

      // Move forward along the safe line
      const moveSpeed = 1.6 * clampedDelta;
      const step = Math.min(moveSpeed, distToWp);
      const moveVec = toTarget.clone().normalize().multiplyScalar(step);
      s.currentPos.add(moveVec);

      // Rotate wheels
      s.wheelAngle += step / wheelRadius;
      if (leftWheelRef.current && rightWheelRef.current) {
        leftWheelRef.current.rotation.x = s.wheelAngle;
        rightWheelRef.current.rotation.x = s.wheelAngle;
      }

      // Check if approaching corridor corner / obstacle wall
      if (distToWp <= 0.08) {
        s.currentPos.copy(targetVec); // Snap precisely to waypoint center
        s.distCm = 24;
        setCurrentDistCm(24);
        s.state = 'DETECTING';
        s.subStateTimer = 0;
        setRoverState('DETECTING');
      }
    }

    // 2. DETECTING: Stop before wall, trigger red alert & buzzer
    else if (s.state === 'DETECTING') {
      s.subStateTimer += clampedDelta;
      s.distCm = 24;
      setCurrentDistCm(24);

      if (s.subStateTimer > 0.45) {
        s.state = 'SCANNING';
        s.subStateTimer = 0;
        setRoverState('SCANNING');
      }
    }

    // 3. SCANNING: Radar servo sweeps left & right to inspect corridors
    else if (s.state === 'SCANNING') {
      s.subStateTimer += clampedDelta;
      s.radarSweepAngle = Math.sin(s.subStateTimer * 7) * 55;
      setRadarAngle(Math.round(s.radarSweepAngle));

      if (s.subStateTimer > 1.25) {
        s.radarSweepAngle = 0;
        setRadarAngle(0);

        // Advance to next waypoint
        s.waypointIdx += 1;
        const nextWp = MAZE_WAYPOINTS[s.waypointIdx + 1];
        if (nextWp) {
          const nextTarget = new THREE.Vector2(nextWp.pos[0], nextWp.pos[1]);
          s.targetHeadingRad = Math.atan2(nextTarget.x - s.currentPos.x, nextTarget.y - s.currentPos.y);
          s.state = 'TURNING';
          setRoverState('TURNING');
        } else {
          s.state = 'FINISHED';
          setRoverState('FINISHED');
        }
      }
    }

    // 4. TURNING: Pivot chassis on the spot without moving forward
    else if (s.state === 'TURNING') {
      let angleDiff = s.targetHeadingRad - s.headingRad;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

      const turnStep = Math.sign(angleDiff) * Math.min(Math.abs(angleDiff), clampedDelta * 4.5);
      s.headingRad += turnStep;

      // Differential wheel turning on spot
      const turnDir = Math.sign(angleDiff);
      s.wheelAngle += clampedDelta * 3;
      if (leftWheelRef.current && rightWheelRef.current) {
        leftWheelRef.current.rotation.x = s.wheelAngle * turnDir;
        rightWheelRef.current.rotation.x = -s.wheelAngle * turnDir;
      }

      if (Math.abs(angleDiff) < 0.04) {
        s.headingRad = s.targetHeadingRad;
        s.state = 'NAVIGATING';
        setRoverState('NAVIGATING');
      }
    }

    // Update 3D Rover Transform
    if (roverGroupRef.current) {
      roverGroupRef.current.position.set(s.currentPos.x, wheelRadius, s.currentPos.y);
      roverGroupRef.current.rotation.y = s.headingRad;
    }

    // Update Radar Head Rotation
    if (radarPivotRef.current) {
      const currentRadarRad = (s.radarSweepAngle * Math.PI) / 180;
      radarPivotRef.current.rotation.y = THREE.MathUtils.lerp(
        radarPivotRef.current.rotation.y,
        currentRadarRad,
        0.3
      );
    }

    // Broadcast Telemetry
    onTelemetryUpdate?.({
      state: s.state,
      distanceCm: s.distCm,
      radarAngleDeg: Math.round(s.radarSweepAngle),
      stepIndex: s.waypointIdx,
      totalSteps: MAZE_WAYPOINTS.length - 1,
      isFinished: s.state === 'FINISHED'
    });
  });

  const isDetectingOrScanning = roverState === 'DETECTING' || roverState === 'SCANNING';
  const isFinished = roverState === 'FINISHED';

  return (
    <group position={[0, 0, 0]}>
      {/* =========================================================================
          1. LABYRINTH 3D ARENA (Generous 2.5m corridors - 0 Wall Clipping!)
         ========================================================================= */}
      <group position={[0, 0, 0]}>
        {/* Floor */}
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <planeGeometry args={[10.5, 10.5]} />
          <meshStandardMaterial color="#0b1120" roughness={0.7} metalness={0.2} />
        </mesh>

        {/* Outer Guard Curb Floor Highlight */}
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]}>
          <ringGeometry args={[4.8, 5.1, 4]} />
          <meshStandardMaterial color="#0284c7" roughness={0.4} metalness={0.6} />
        </mesh>

        {/* Labyrinth Solid Walls with Top Neon Edges */}
        {MAZE_WALLS.map((w, idx) => (
          <group key={idx} position={[w.x, 0.4, w.z]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[w.w, 0.8, w.l]} />
              <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
            </mesh>
            {/* Cyan Neon Edge Cap */}
            <mesh position={[0, 0.405, 0]}>
              <boxGeometry args={[w.w * 0.98, 0.04, w.l * 0.98]} />
              <meshStandardMaterial
                color="#0284c7"
                emissive="#0284c7"
                emissiveIntensity={0.65}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}

        {/* DÉPART PLATFORM at [-3.75, -3.75] */}
        <group position={[-3.75, 0, -3.75]}>
          <mesh receiveShadow position={[0, 0.02, 0]}>
            <boxGeometry args={[1.6, 0.04, 1.6]} />
            <meshStandardMaterial
              color="#064e3b"
              emissive="#10b981"
              emissiveIntensity={0.8}
              roughness={0.3}
            />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
            <ringGeometry args={[0.35, 0.65, 32]} />
            <meshBasicMaterial color="#34d399" />
          </mesh>
          <Text
            position={[0, 0.8, 0]}
            fontSize={0.28}
            color="#34d399"
            anchorX="center"
            anchorY="middle"
          >
            🏁 DÉPART
          </Text>
        </group>

        {/* ARRIVÉE PLATFORM at [3.75, -3.75] */}
        <group position={[3.75, 0, -3.75]}>
          <mesh receiveShadow position={[0, 0.02, 0]}>
            <boxGeometry args={[1.6, 0.04, 1.6]} />
            <meshStandardMaterial
              color="#78350f"
              emissive="#f59e0b"
              emissiveIntensity={isFinished ? 2.5 : 1.0}
              roughness={0.2}
            />
          </mesh>
          {/* Finish Arch / Animated Trophy */}
          <group ref={finishTrophyRef} position={[0, 0.6, 0]}>
            <mesh castShadow>
              <octahedronGeometry args={[0.3, 0]} />
              <meshStandardMaterial
                color="#fbbf24"
                emissive="#f59e0b"
                emissiveIntensity={2.0}
                metalness={0.9}
                roughness={0.1}
              />
            </mesh>
          </group>
          <Text
            position={[0, 1.15, 0]}
            fontSize={0.28}
            color="#fbbf24"
            anchorX="center"
            anchorY="middle"
          >
            {isFinished ? '🎉 LABYRINTHE RÉSOLU !' : '🏆 ARRIVÉE'}
          </Text>
        </group>
      </group>

      {/* =========================================================================
          2. THE ROVER VEHICLE (Proportioned to stay comfortably inside corridors)
         ========================================================================= */}
      <group ref={roverGroupRef} position={[-3.75, wheelRadius, -3.75]}>
        {/* Main Chassis Plate */}
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <boxGeometry args={[chassisWidth, 0.08, chassisLength]} />
          <meshPhysicalMaterial
            color="#0f172a"
            roughness={0.2}
            metalness={0.4}
            clearcoat={0.9}
            transparent
            opacity={0.92}
          />
        </mesh>

        {/* Top Deck Plate & Brass Standoffs */}
        <group position={[0, 0.2, 0]}>
          <mesh castShadow position={[0, 0, 0]}>
            <boxGeometry args={[chassisWidth * 0.85, 0.04, chassisLength * 0.8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
          </mesh>
          {[-0.3, 0.3].map((x) =>
            [-0.35, 0.35].map((z) => (
              <mesh key={`${x}-${z}`} position={[x, -0.1, z]}>
                <cylinderGeometry args={[0.02, 0.02, 0.18, 10]} />
                <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
              </mesh>
            ))
          )}
        </group>

        {/* Arduino Uno Board on Deck */}
        <group position={[0, 0.24, 0.05]}>
          <mesh castShadow position={[0, 0, 0]}>
            <boxGeometry args={[0.55, 0.03, 0.75]} />
            <meshStandardMaterial color="#0284c7" roughness={0.3} />
          </mesh>
          <mesh position={[0.06, 0.025, 0.1]}>
            <boxGeometry args={[0.14, 0.03, 0.38]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
          <mesh position={[-0.18, 0.04, -0.32]}>
            <boxGeometry args={[0.12, 0.09, 0.14]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* Battery Pack at Rear */}
        <mesh castShadow position={[0, 0.12, -0.35]}>
          <boxGeometry args={[0.5, 0.16, 0.35]} />
          <meshStandardMaterial color="#18181b" roughness={0.6} />
        </mesh>

        {/* Left Drive Wheel */}
        <mesh
          ref={leftWheelRef}
          castShadow
          position={[-chassisWidth / 2 - 0.06, 0, -0.1]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[wheelRadius, wheelRadius, 0.1, 24]} />
          <meshStandardMaterial color="#111827" roughness={0.85} />
        </mesh>
        <mesh position={[-chassisWidth / 2 - 0.11, 0, -0.1]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[wheelRadius * 0.6, wheelRadius * 0.6, 0.02, 16]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.7} roughness={0.2} />
        </mesh>

        {/* Right Drive Wheel */}
        <mesh
          ref={rightWheelRef}
          castShadow
          position={[chassisWidth / 2 + 0.06, 0, -0.1]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[wheelRadius, wheelRadius, 0.1, 24]} />
          <meshStandardMaterial color="#111827" roughness={0.85} />
        </mesh>
        <mesh position={[chassisWidth / 2 + 0.11, 0, -0.1]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[wheelRadius * 0.6, wheelRadius * 0.6, 0.02, 16]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.7} roughness={0.2} />
        </mesh>

        {/* Front Caster Wheel */}
        <mesh castShadow position={[0, -wheelRadius * 0.45, 0.42]}>
          <sphereGeometry args={[wheelRadius * 0.35, 16, 16]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} />
        </mesh>

        {/* Front Pan Radar Assembly (Mini-Servo SG90 + HC-SR04) */}
        <group position={[0, 0.08, 0.48]}>
          <mesh castShadow position={[0, 0.08, 0]}>
            <boxGeometry args={[0.18, 0.2, 0.15]} />
            <meshPhysicalMaterial color="#2563eb" transparent opacity={0.85} roughness={0.2} />
          </mesh>

          {/* Rotating Radar Head Pivot */}
          <group ref={radarPivotRef} position={[0, 0.2, 0]}>
            <mesh castShadow position={[0, 0.08, 0.04]}>
              <boxGeometry args={[0.5, 0.12, 0.04]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
            <mesh position={[0, 0.13, 0.06]}>
              <boxGeometry args={[0.5, 0.22, 0.02]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.4} />
            </mesh>
            {/* Sonar Transducers */}
            <mesh position={[-0.14, 0.13, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.1, 18]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.15} />
            </mesh>
            <mesh position={[0.14, 0.13, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.1, 18]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.15} />
            </mesh>

            {/* Ultrasonic Radar Cone */}
            <mesh position={[0, 0.13, 0.65]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.38, 1.1, 16, 1, true]} />
              <meshBasicMaterial
                color={isDetectingOrScanning ? '#ef4444' : '#06b6d4'}
                wireframe
                transparent
                opacity={isDetectingOrScanning ? 0.65 : 0.25}
              />
            </mesh>
          </group>
        </group>

        {/* Alert LED Indicator */}
        <mesh position={[0.26, 0.25, -0.15]}>
          <sphereGeometry args={[0.035, 12, 12]} />
          <meshStandardMaterial
            color={isDetectingOrScanning ? '#ef4444' : '#7f1d1d'}
            emissive={isDetectingOrScanning ? '#ef4444' : '#000000'}
            emissiveIntensity={isDetectingOrScanning ? 3.0 : 0}
          />
        </mesh>

        {/* Live Overhead Status Label */}
        <Text
          position={[0, 0.85, 0]}
          fontSize={0.18}
          color={isFinished ? '#10b981' : isDetectingOrScanning ? '#ef4444' : '#38bdf8'}
          anchorX="center"
          anchorY="middle"
        >
          {isFinished
            ? 'ARRIVÉE ATTEINTE !'
            : roverState === 'DETECTING'
            ? `MUR DÉTECTÉ (${currentDistCm} cm)`
            : roverState === 'SCANNING'
            ? `SCAN RADAR (${radarAngle}°)`
            : roverState === 'TURNING'
            ? 'VIRAGE COULOIR'
            : `AVANCE (${currentDistCm} cm)`}
        </Text>
      </group>
    </group>
  );
};
