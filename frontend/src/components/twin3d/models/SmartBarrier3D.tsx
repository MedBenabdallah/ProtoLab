import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { CadParams } from '../../../types/cad';

interface SmartBarrier3DProps {
  cadParams: CadParams;
  currentAngleDeg: number; // 0 (closed) to 90 (open)
  ledOn: boolean;
}

export const SmartBarrier3D: React.FC<SmartBarrier3DProps> = ({
  cadParams,
  currentAngleDeg,
  ledOn
}) => {
  const armPivotRef = useRef<THREE.Group>(null);
  const ledLightRef = useRef<THREE.PointLight>(null);

  // Scaled 3D dimensions
  // 100 mm = 1.0 unit in Three.js
  const armLength3D = cadParams.armLengthMm * 0.01;
  const armThickness3D = Math.max(0.04, cadParams.armThicknessMm * 0.008);
  const mountHeight3D = cadParams.mountHeightMm * 0.01;

  // Convert angle in degrees to radians (rotation around Z or X)
  const targetRotationZ = (currentAngleDeg * Math.PI) / 180;

  useFrame(() => {
    if (armPivotRef.current) {
      armPivotRef.current.rotation.z = THREE.MathUtils.lerp(
        armPivotRef.current.rotation.z,
        targetRotationZ,
        0.18
      );
    }
  });

  return (
    <group position={[-1.2, 0, 0]}>
      {/* Heavy Base Footing */}
      <mesh castShadow receiveShadow position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.7, 0.8, 0.1, 32]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Main Support Column (Mount Height) */}
      <mesh castShadow receiveShadow position={[0, mountHeight3D / 2 + 0.1, 0]}>
        <cylinderGeometry args={[0.2, 0.22, mountHeight3D, 24]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Control Box / Housing on top */}
      <mesh castShadow position={[0, mountHeight3D + 0.2, 0]}>
        <boxGeometry args={[0.8, 0.6, 0.6]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>

      {/* SG90 Micro-Servo Body (Translucent Blue Body) */}
      <mesh castShadow position={[0.42, mountHeight3D + 0.2, 0]}>
        <boxGeometry args={[0.15, 0.35, 0.3]} />
        <meshPhysicalMaterial
          color="#2563eb"
          transparent
          opacity={0.85}
          roughness={0.2}
          transmission={0.4}
        />
      </mesh>

      {/* Servo Output Hub */}
      <mesh position={[0.52, mountHeight3D + 0.25, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.07, 0.06, 16]} />
        <meshStandardMaterial color="#ffffff" metalness={0.5} roughness={0.2} />
      </mesh>

      {/* Articulated Arm Pivot Assembly */}
      <group ref={armPivotRef} position={[0.56, mountHeight3D + 0.25, 0]}>
        {/* Main Barrier Beam */}
        <mesh castShadow position={[armLength3D / 2, 0, 0]}>
          <boxGeometry args={[armLength3D, armThickness3D, 0.08]} />
          <meshStandardMaterial color="#ef4444" roughness={0.3} />
        </mesh>

        {/* Hazard Stripes along the Arm */}
        {Array.from({ length: Math.floor(armLength3D / 0.3) }).map((_, i) => (
          <mesh key={i} position={[0.2 + i * 0.3, 0, 0.042]}>
            <planeGeometry args={[0.12, armThickness3D * 0.95]} />
            <meshStandardMaterial color="#ffffff" roughness={0.3} />
          </mesh>
        ))}

        {/* End Cap */}
        <mesh position={[armLength3D, 0, 0]}>
          <boxGeometry args={[0.08, armThickness3D * 1.1, 0.09]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>

        {/* Floating Pill Badge: Bras Angle */}
        <Html position={[armLength3D / 2, 0.28, 0]} center distanceFactor={8}>
          <div className="flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-white/95 text-slate-800 border border-slate-200 shadow-md text-[11px] font-semibold whitespace-nowrap select-none hover:scale-105 transition-transform">
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            <span>Bras {Math.round(currentAngleDeg)}°</span>
          </div>
        </Html>
      </group>

      {/* Ultrasonic Sensor HC-SR04 Mounted Facing Obstacle */}
      <group position={[0, mountHeight3D + 0.2, -0.32]}>
        {/* PCB Board */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.6, 0.28, 0.04]} />
          <meshStandardMaterial color="#1e40af" roughness={0.4} />
        </mesh>
        {/* Sonar Transducer 1 (Trig) */}
        <mesh position={[-0.18, 0, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.14, 24]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} />
        </mesh>
        {/* Sonar Transducer 2 (Echo) */}
        <mesh position={[0.18, 0, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.14, 24]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} />
        </mesh>
      </group>

      {/* Alert LED (3D Emissive Mesh + PointLight) */}
      <group position={[0, mountHeight3D + 0.54, 0]}>
        {/* LED Base / Bezel */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.09, 0.08, 16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} />
        </mesh>
        {/* 5mm LED Bulb */}
        <mesh position={[0, 0.08, 0]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshStandardMaterial
            color={ledOn ? '#ff2222' : '#7f1d1d'}
            emissive={ledOn ? '#ff0000' : '#220000'}
            emissiveIntensity={ledOn ? 2.5 : 0.1}
            roughness={0.1}
          />
        </mesh>

        {/* Alert LED Floating Badge (Inspired by image) */}
        <Html position={[0, 0.35, 0]} center distanceFactor={8}>
          <div className="flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-white/95 text-slate-800 border border-slate-200 shadow-md text-[11px] font-semibold whitespace-nowrap select-none hover:scale-105 transition-transform">
            <span className={`w-2 h-2 rounded-full ${ledOn ? 'bg-red-500 animate-pulse' : 'bg-red-950/60'}`} />
            <span>LED {ledOn ? '15 mA' : '0 mA'}</span>
          </div>
        </Html>

        {/* Dynamic Light Casting when active */}
        {ledOn && (
          <pointLight
            ref={ledLightRef}
            color="#ef4444"
            intensity={3.5}
            distance={4}
            position={[0, 0.2, 0]}
          />
        )}
      </group>
    </group>
  );
};
