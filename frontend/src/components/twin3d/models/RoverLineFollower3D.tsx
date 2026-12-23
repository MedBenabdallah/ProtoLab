import React, { useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { CadParams } from '../../../types/cad';

interface RoverLineFollower3DProps {
  cadParams: CadParams;
  currentAngleDeg?: number;
  ledOn?: boolean;
  trackPoints: THREE.Vector3[];
  isRunning: boolean;
  onTelemetryUpdate?: (stats: {
    errorMm: number;
    steerAngleDeg: number;
    kp: number;
    speedL: number;
    speedR: number;
    state: 'CENTERED' | 'TURNING_LEFT' | 'TURNING_RIGHT';
  }) => void;
  speedMultiplier?: number;
  kpGain?: number;
}

export const RoverLineFollower3D: React.FC<RoverLineFollower3DProps> = ({
  cadParams,
  trackPoints,
  isRunning = false,
  onTelemetryUpdate,
  speedMultiplier = 1.0,
  kpGain = 0.08
}) => {
  const roverGroupRef = useRef<THREE.Group>(null);
  const leftWheelRef = useRef<THREE.Mesh>(null);
  const rightWheelRef = useRef<THREE.Mesh>(null);

  // Scaled dimensions from CAD
  const wheelRadius = Math.max(0.24, (cadParams.armLengthMm * 0.5) * 0.0045);
  const chassisWidth = 0.95;
  const chassisLength = 1.3;

  // Safe valid points for CatmullRomCurve3 (minimum 4 points)
  const validPoints = useMemo(() => {
    if (trackPoints && trackPoints.length >= 4) {
      return trackPoints;
    }
    // Default fallback Oval
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      pts.push(new THREE.Vector3(3.8 * Math.cos(a), 0.005, 2.8 * Math.sin(a)));
    }
    return pts;
  }, [trackPoints]);

  // Smooth closed curve
  const trackCurve = useMemo(() => {
    return new THREE.CatmullRomCurve3(validPoints, true, 'centripetal', 0.5);
  }, [validPoints]);

  // Track Tube Mesh Geometry (Black Vinyl with high contrast)
  const trackGeometry = useMemo(() => {
    return new THREE.TubeGeometry(trackCurve, 160, 0.16, 8, true);
  }, [trackCurve]);

  // Simulation Runtime State
  const simRef = useRef({
    curveT: 0,
    wheelAngle: 0,
    steerAngleDeg: 0,
    errorMm: 0,
    prevErrorMm: 0
  });

  const [displayStats, setDisplayStats] = useState({
    errorMm: 0,
    steerAngleDeg: 0,
    state: 'CENTERED' as 'CENTERED' | 'TURNING_LEFT' | 'TURNING_RIGHT'
  });

  useFrame((_, delta) => {
    const s = simRef.current;
    const clampedDelta = Math.min(delta, 0.05) * speedMultiplier;

    // Current position on curve
    const currentPoint = trackCurve.getPointAt(s.curveT);
    const tangent = trackCurve.getTangentAt(s.curveT).normalize();
    const headingAngle = Math.atan2(tangent.x, tangent.z);

    // If robot is STOPPED, park at the current point / start line
    if (!isRunning) {
      if (roverGroupRef.current) {
        roverGroupRef.current.position.set(currentPoint.x, wheelRadius, currentPoint.z);
        roverGroupRef.current.rotation.y = headingAngle;
        roverGroupRef.current.rotation.z = 0;
      }
      return;
    }

    // Advance Rover along the Track Spline
    const speed = 0.14 * clampedDelta;
    s.curveT = (s.curveT + speed) % 1.0;

    // Lookahead point for PID steering
    const lookaheadT = (s.curveT + 0.035) % 1.0;
    const lookaheadTangent = trackCurve.getTangentAt(lookaheadT).normalize();
    const futureAngle = Math.atan2(lookaheadTangent.x, lookaheadTangent.z);

    // Curvature Error
    let angleDiff = futureAngle - headingAngle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

    const errorMm = angleDiff * 80;
    s.errorMm = Math.round(errorMm);

    // PID Steering Controller
    const P = errorMm * (kpGain * 12);
    const D = (errorMm - s.prevErrorMm) * 3.5;
    s.prevErrorMm = errorMm;

    const rawSteerDeg = THREE.MathUtils.clamp(P + D, -40, 40);
    s.steerAngleDeg = THREE.MathUtils.lerp(s.steerAngleDeg, rawSteerDeg, clampedDelta * 10);

    const state: 'CENTERED' | 'TURNING_LEFT' | 'TURNING_RIGHT' =
      Math.abs(s.steerAngleDeg) < 8
        ? 'CENTERED'
        : s.steerAngleDeg < -8
        ? 'TURNING_LEFT'
        : 'TURNING_RIGHT';

    // Differential Wheel Rotation
    const vBase = 4.5;
    const vDiff = (s.steerAngleDeg / 40) * 2.0;
    const vL = vBase - vDiff;
    const vR = vBase + vDiff;

    s.wheelAngle += clampedDelta * vBase;
    if (leftWheelRef.current && rightWheelRef.current) {
      leftWheelRef.current.rotation.x += clampedDelta * vL;
      rightWheelRef.current.rotation.x += clampedDelta * vR;
    }

    // Update Rover in 3D
    if (roverGroupRef.current) {
      roverGroupRef.current.position.set(currentPoint.x, wheelRadius, currentPoint.z);
      roverGroupRef.current.rotation.y = headingAngle;
      roverGroupRef.current.rotation.z = THREE.MathUtils.lerp(
        roverGroupRef.current.rotation.z,
        -(s.steerAngleDeg * Math.PI) / 180 * 0.15,
        0.15
      );
    }

    setDisplayStats({
      errorMm: s.errorMm,
      steerAngleDeg: Math.round(s.steerAngleDeg),
      state
    });

    onTelemetryUpdate?.({
      errorMm: s.errorMm,
      steerAngleDeg: Math.round(s.steerAngleDeg),
      kp: kpGain,
      speedL: parseFloat(vL.toFixed(1)),
      speedR: parseFloat(vR.toFixed(1)),
      state
    });
  });

  const isLeft = displayStats.state === 'TURNING_LEFT';
  const isRight = displayStats.state === 'TURNING_RIGHT';
  const isCentered = displayStats.state === 'CENTERED';

  const startPoint = validPoints[0] || new THREE.Vector3(0, 0, 0);

  return (
    <group position={[0, 0, 0]}>
      {/* 3D Track Floor (Clean White Competition Arena) */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} metalness={0.05} />
      </mesh>

      {/* Subtle Grid Guide Overlay on White Arena */}
      <gridHelper args={[12, 24, '#94a3b8', '#e2e8f0']} position={[0, 0.001, 0]} />

      {/* Active Track Tube (The Drawn Path) */}
      <mesh geometry={trackGeometry} castShadow receiveShadow position={[0, 0.01, 0]}>
        <meshStandardMaterial color="#18181b" roughness={0.9} metalness={0.1} />
      </mesh>

      {/* Start / Finish Marker */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[startPoint.x, 0.02, startPoint.z]}>
        <planeGeometry args={[0.5, 0.2]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.3} />
      </mesh>
      <Text
        position={[startPoint.x, 0.6, startPoint.z]}
        fontSize={0.22}
        color="#f59e0b"
        anchorX="center"
        anchorY="middle"
      >
        🏁 DÉPART
      </Text>

      {/* Smart Rover Vehicle */}
      <group ref={roverGroupRef} position={[startPoint.x, wheelRadius, startPoint.z]}>
        {/* Chassis Body */}
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <boxGeometry args={[chassisWidth, 0.08, chassisLength]} />
          <meshPhysicalMaterial
            color="#0284c7"
            roughness={0.25}
            metalness={0.4}
            clearcoat={0.9}
          />
        </mesh>

        {/* Electronics Canopy */}
        <mesh castShadow position={[0, 0.16, -0.1]}>
          <boxGeometry args={[chassisWidth * 0.82, 0.2, chassisLength * 0.7]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.6} />
        </mesh>

        {/* Left Wheel */}
        <mesh
          ref={leftWheelRef}
          castShadow
          position={[-chassisWidth / 2 - 0.06, 0, -0.15]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[wheelRadius, wheelRadius, 0.1, 24]} />
          <meshStandardMaterial color="#111827" roughness={0.85} />
        </mesh>
        <mesh position={[-chassisWidth / 2 - 0.11, 0, -0.15]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[wheelRadius * 0.55, wheelRadius * 0.55, 0.02, 16]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.7} roughness={0.2} />
        </mesh>

        {/* Right Wheel */}
        <mesh
          ref={rightWheelRef}
          castShadow
          position={[chassisWidth / 2 + 0.06, 0, -0.15]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[wheelRadius, wheelRadius, 0.1, 24]} />
          <meshStandardMaterial color="#111827" roughness={0.85} />
        </mesh>
        <mesh position={[chassisWidth / 2 + 0.11, 0, -0.15]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[wheelRadius * 0.55, wheelRadius * 0.55, 0.02, 16]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.7} roughness={0.2} />
        </mesh>

        {/* Front Caster Ball */}
        <mesh castShadow position={[0, -wheelRadius * 0.45, 0.45]}>
          <sphereGeometry args={[wheelRadius * 0.35, 16, 16]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} />
        </mesh>

        {/* Front Dual Infrared Line Track Sensors */}
        <group position={[0, -0.06, 0.55]}>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.5, 0.03, 0.08]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>

          {/* Left IR Sensor */}
          <group position={[-0.18, -0.035, 0]}>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.07, 0.05, 0.07]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
            <mesh position={[0, -0.03, 0]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshBasicMaterial color={isLeft ? '#ef4444' : '#64748b'} />
            </mesh>
          </group>

          {/* Right IR Sensor */}
          <group position={[0.18, -0.035, 0]}>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.07, 0.05, 0.07]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
            <mesh position={[0, -0.03, 0]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <meshBasicMaterial color={isRight ? '#ef4444' : '#64748b'} />
            </mesh>
          </group>
        </group>

        {/* Top Canopy LED Array */}
        <group position={[0, 0.28, 0.08]}>
          {/* Left LED */}
          <mesh position={[-0.18, 0, 0]}>
            <sphereGeometry args={[0.035, 12, 12]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive={isLeft ? '#f59e0b' : '#000000'}
              emissiveIntensity={isLeft ? 3.0 : 0}
            />
          </mesh>
          {/* Center LED */}
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[0.04, 12, 12]} />
            <meshStandardMaterial
              color="#10b981"
              emissive={isCentered && isRunning ? '#10b981' : '#000000'}
              emissiveIntensity={isCentered && isRunning ? 3.0 : 0}
            />
          </mesh>
          {/* Right LED */}
          <mesh position={[0.18, 0, 0]}>
            <sphereGeometry args={[0.035, 12, 12]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive={isRight ? '#f59e0b' : '#000000'}
              emissiveIntensity={isRight ? 3.0 : 0}
            />
          </mesh>

          {/* Dynamic 3D Heading Label */}
          <Text
            position={[0, 0.22, 0]}
            fontSize={0.17}
            color={!isRunning ? '#f59e0b' : isCentered ? '#10b981' : '#f59e0b'}
            anchorX="center"
            anchorY="middle"
          >
            {!isRunning
              ? 'ROBOT EN ATTENTE (Prêt)'
              : isCentered
              ? 'ALIGNÉ (PID 0°)'
              : isLeft
              ? `VIRAGE GAUCHE (${displayStats.steerAngleDeg}°)`
              : `VIRAGE DROIT (+${displayStats.steerAngleDeg}°)`}
          </Text>
        </group>
      </group>
    </group>
  );
};
