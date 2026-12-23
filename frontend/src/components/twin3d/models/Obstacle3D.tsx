import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';

interface Obstacle3DProps {
  distanceCm: number;
  onDistanceChange?: (newDistCm: number) => void;
}

export const Obstacle3D: React.FC<Obstacle3DProps> = ({ distanceCm, onDistanceChange }) => {
  const meshRef = useRef<THREE.Group>(null);

  // Convert distance in cm (2 to 40 cm) to 3D scene coordinates along Z axis
  // 10 cm ~ 1.0 unit in 3D
  const targetZ = -(distanceCm * 0.12) - 0.8;

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.position.z = THREE.MathUtils.lerp(
        meshRef.current.position.z,
        targetZ,
        0.2
      );
    }
  });

  return (
    <group ref={meshRef} position={[0, 0.4, targetZ]}>
      {/* Obstacle Body (Stylized Vehicle / Test Block) */}
      <mesh castShadow receiveShadow position={[0, 0.25, 0]}>
        <boxGeometry args={[1.2, 0.5, 0.9]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.3} metalness={0.4} />
      </mesh>

      {/* Cabin / Hood */}
      <mesh castShadow position={[0, 0.6, 0]}>
        <boxGeometry args={[0.9, 0.3, 0.6]} />
        <meshStandardMaterial color="#d97706" roughness={0.2} metalness={0.6} />
      </mesh>

      {/* Headlights (Front Face facing the ultrasonic sensor) */}
      <mesh position={[-0.4, 0.25, 0.46]}>
        <circleGeometry args={[0.08, 16]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0.4, 0.25, 0.46]}>
        <circleGeometry args={[0.08, 16]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.8} />
      </mesh>

      {/* Wheels */}
      <mesh position={[-0.65, 0.1, 0.3]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      <mesh position={[0.65, 0.1, 0.3]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      <mesh position={[-0.65, 0.1, -0.3]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      <mesh position={[0.65, 0.1, -0.3]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>

      {/* Floating 3D distance label above the vehicle */}
      <Text
        position={[0, 1.1, 0]}
        fontSize={0.22}
        color="#38bdf8"
        anchorX="center"
        anchorY="middle"
      >
        {`Obstacle : ${Math.round(distanceCm)} cm`}
      </Text>
    </group>
  );
};
