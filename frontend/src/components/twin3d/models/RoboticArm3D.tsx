import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { CadParams } from '../../../types/cad';

interface RoboticArm3DProps {
  cadParams: CadParams;
  currentAngleDeg: number;
  ledOn: boolean;
}

export const RoboticArm3D: React.FC<RoboticArm3DProps> = ({
  cadParams,
  currentAngleDeg,
  ledOn
}) => {
  const armPivotRef = useRef<THREE.Group>(null);

  const armLength3D = cadParams.armLengthMm * 0.01;
  const armThickness3D = Math.max(0.04, cadParams.armThicknessMm * 0.008);
  const mountHeight3D = cadParams.mountHeightMm * 0.01;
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

  const payloadForceN = ((Math.max(cadParams.payloadGrams, 40) * 9.81) / 1000).toFixed(1);

  return (
    <group position={[0, 0, 0]}>
      {/* Heavy Base Disc */}
      <mesh castShadow receiveShadow position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.9, 1.0, 0.1, 32]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Shoulder Support Pedestal */}
      <mesh castShadow position={[0, mountHeight3D / 2 + 0.1, 0]}>
        <boxGeometry args={[0.5, mountHeight3D, 0.4]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Floating Pill Badge: Épaule Angle (Inspired by design cards) */}
      <Html position={[0, mountHeight3D + 0.5, 0]} center distanceFactor={8}>
        <div className="flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-white/95 text-slate-800 border border-slate-200 shadow-md text-[11px] font-semibold whitespace-nowrap select-none hover:scale-105 transition-transform">
          <span className="w-2 h-2 rounded-full bg-slate-400" />
          <span>Épaule {Math.round(currentAngleDeg)}°</span>
        </div>
      </Html>

      {/* Servo Housing */}
      <mesh castShadow position={[0.28, mountHeight3D + 0.1, 0]}>
        <boxGeometry args={[0.18, 0.35, 0.3]} />
        <meshPhysicalMaterial color="#0284c7" transmission={0.4} opacity={0.9} transparent />
      </mesh>

      {/* Moving Arm Segment */}
      <group ref={armPivotRef} position={[0.38, mountHeight3D + 0.15, 0]}>
        <mesh castShadow position={[armLength3D / 2, 0, 0]}>
          <boxGeometry args={[armLength3D, armThickness3D, 0.12]} />
          <meshStandardMaterial color="#0ea5e9" roughness={0.2} metalness={0.5} />
        </mesh>

        {/* Payload / End Effector Weight */}
        <group position={[armLength3D, 0, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[Math.min(0.25, 0.08 + cadParams.payloadGrams * 0.001), 16, 16]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.2} />
          </mesh>

          {/* Floating Pill Badge: Pince Force (Inspired by design cards) */}
          <Html position={[0.15, 0.25, 0]} center distanceFactor={8}>
            <div className="flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-white/95 text-slate-800 border border-slate-200 shadow-md text-[11px] font-semibold whitespace-nowrap select-none hover:scale-105 transition-transform">
              <span className={`w-2 h-2 rounded-full ${ledOn ? 'bg-red-500 animate-pulse' : 'bg-red-400'}`} />
              <span>Pince {payloadForceN} N</span>
            </div>
          </Html>
        </group>
      </group>

      {/* Alarm LED on base */}
      <mesh position={[0, mountHeight3D + 0.15, 0.22]}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial
          color={ledOn ? '#ef4444' : '#7f1d1d'}
          emissive={ledOn ? '#ef4444' : '#000000'}
          emissiveIntensity={ledOn ? 2.5 : 0}
        />
      </mesh>
    </group>
  );
};
