import React, { useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { CadParams } from '../../../types/cad';

interface SevenSegmentCounter3DProps {
  cadParams: CadParams;
  count?: number;
  onIncrement?: () => void;
  onReset?: () => void;
}

// 7-segment bitmask mapping for digits 0-9
const DIGIT_SEGMENTS: Record<number, string[]> = {
  0: ['A', 'B', 'C', 'D', 'E', 'F'],
  1: ['B', 'C'],
  2: ['A', 'B', 'G', 'E', 'D'],
  3: ['A', 'B', 'G', 'C', 'D'],
  4: ['F', 'G', 'B', 'C'],
  5: ['A', 'F', 'G', 'C', 'D'],
  6: ['A', 'F', 'E', 'D', 'C', 'G'],
  7: ['A', 'B', 'C'],
  8: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
  9: ['A', 'B', 'C', 'D', 'F', 'G']
};

export const SevenSegmentCounter3D: React.FC<SevenSegmentCounter3DProps> = ({
  cadParams,
  count: externalCount,
  onIncrement,
  onReset
}) => {
  // Local state for interactive clicking in 3D
  const [internalCount, setInternalCount] = useState(0);
  const activeCount = externalCount !== undefined ? externalCount : internalCount;

  const [isPressed, setIsPressed] = useState(false);
  const buttonPlungerRef = useRef<THREE.Mesh>(null);
  const rippleRingRef = useRef<THREE.Mesh>(null);
  const clickAnimTimer = useRef(0);

  // Trigger plunger press animation whenever externalCount changes (> 0)
  useEffect(() => {
    if (externalCount !== undefined && externalCount > 0) {
      setIsPressed(true);
      clickAnimTimer.current = 0.28;
    }
  }, [externalCount]);

  const handleClick = () => {
    setIsPressed(true);
    clickAnimTimer.current = 0.25; // Duration of press animation
    const nextVal = (activeCount + 1) % 10;
    setInternalCount(nextVal);
    onIncrement?.();
  };

  useFrame((_, delta) => {
    // Button push physical animation
    if (clickAnimTimer.current > 0) {
      clickAnimTimer.current -= delta;
      if (buttonPlungerRef.current) {
        buttonPlungerRef.current.position.y = THREE.MathUtils.lerp(
          buttonPlungerRef.current.position.y,
          0.04,
          0.4
        );
      }
      if (rippleRingRef.current) {
        rippleRingRef.current.scale.addScalar(delta * 4);
        (rippleRingRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(
          0,
          clickAnimTimer.current * 4
        );
      }
    } else {
      setIsPressed(false);
      if (buttonPlungerRef.current) {
        buttonPlungerRef.current.position.y = THREE.MathUtils.lerp(
          buttonPlungerRef.current.position.y,
          0.12,
          0.2
        );
      }
      if (rippleRingRef.current) {
        rippleRingRef.current.scale.set(1, 1, 1);
        (rippleRingRef.current.material as THREE.MeshBasicMaterial).opacity = 0;
      }
    }
  });

  const activeSegments = DIGIT_SEGMENTS[activeCount % 10] || DIGIT_SEGMENTS[0];

  // Helper function to create segment geometry and glowing material
  const isSegmentActive = (seg: string) => activeSegments.includes(seg);

  return (
    <group position={[0, 0, 0]}>
      {/* =========================================================================
          1. MAIN LAB BENCH PLATE & BREADBOARD
         ========================================================================= */}
      <mesh receiveShadow position={[0, -0.05, 0]}>
        <boxGeometry args={[6.5, 0.1, 4.2]} />
        <meshPhysicalMaterial
          color="#0f172a"
          roughness={0.25}
          metalness={0.3}
          clearcoat={0.7}
        />
      </mesh>

      {/* Rubber Feet */}
      {[-2.8, 2.8].map((x) =>
        [-1.8, 1.8].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, -0.12, z]}>
            <cylinderGeometry args={[0.15, 0.15, 0.05, 16]} />
            <meshStandardMaterial color="#18181b" roughness={0.9} />
          </mesh>
        ))
      )}

      {/* Breadboard Base on Right */}
      <mesh receiveShadow position={[1.4, 0.04, 0]}>
        <boxGeometry args={[3.2, 0.08, 3.4]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>

      {/* =========================================================================
          2. ARDUINO UNO BOARD ON LEFT
         ========================================================================= */}
      <group position={[-1.6, 0.08, 0]}>
        {/* PCB */}
        <mesh castShadow position={[0, 0.02, 0]}>
          <boxGeometry args={[2.0, 0.04, 2.7]} />
          <meshStandardMaterial color="#0284c7" roughness={0.3} />
        </mesh>
        {/* Brass Standoffs */}
        {[-0.85, 0.85].map((x) =>
          [-1.15, 1.15].map((z) => (
            <mesh key={`${x}-${z}`} position={[x, -0.04, z]}>
              <cylinderGeometry args={[0.06, 0.06, 0.08, 12]} />
              <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
            </mesh>
          ))
        )}
        {/* ATmega328P DIP Chip */}
        <mesh position={[0.2, 0.06, 0.3]}>
          <boxGeometry args={[0.35, 0.06, 1.1]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
        {/* USB Connector */}
        <mesh position={[-0.7, 0.12, -1.25]}>
          <boxGeometry args={[0.42, 0.22, 0.45]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* DC Barrel Jack */}
        <mesh position={[0.65, 0.14, -1.25]}>
          <boxGeometry args={[0.38, 0.24, 0.45]} />
          <meshStandardMaterial color="#18181b" roughness={0.6} />
        </mesh>
        {/* Female Header Strips (Digital & Power) */}
        <mesh position={[-0.85, 0.08, 0.1]}>
          <boxGeometry args={[0.12, 0.09, 1.8]} />
          <meshStandardMaterial color="#18181b" />
        </mesh>
        <mesh position={[0.85, 0.08, 0.1]}>
          <boxGeometry args={[0.12, 0.09, 1.8]} />
          <meshStandardMaterial color="#18181b" />
        </mesh>
        {/* Power LED (Green) */}
        <mesh position={[-0.3, 0.05, -0.2]}>
          <sphereGeometry args={[0.035, 10, 10]} />
          <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={2.0} />
        </mesh>
        <Text
          position={[0, 0.06, -0.7]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.16}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
        >
          ARDUINO UNO
        </Text>
      </group>

      {/* =========================================================================
          3. THE 7-SEGMENT DISPLAY MODULE
         ========================================================================= */}
      <group position={[1.4, 0.14, -0.4]}>
        {/* Black Epoxy Housing Package */}
        <mesh castShadow receiveShadow position={[0, 0.45, 0]}>
          <boxGeometry args={[1.35, 1.9, 0.4]} />
          <meshStandardMaterial color="#18181b" roughness={0.5} />
        </mesh>
        {/* Display Face Inset */}
        <mesh position={[0, 0.45, 0.205]}>
          <planeGeometry args={[1.2, 1.75]} />
          <meshStandardMaterial color="#090d16" roughness={0.8} />
        </mesh>

        {/* 7 SEGMENTS (A, B, C, D, E, F, G) + DP */}
        <group position={[0, 0.45, 0.22]}>
          {/* Segment A (Top horizontal) */}
          <mesh position={[0, 0.6, 0]}>
            <boxGeometry args={[0.62, 0.1, 0.02]} />
            <meshStandardMaterial
              color={isSegmentActive('A') ? '#ef4444' : '#27272a'}
              emissive={isSegmentActive('A') ? '#ef4444' : '#000000'}
              emissiveIntensity={isSegmentActive('A') ? 3.5 : 0}
            />
          </mesh>

          {/* Segment B (Top-Right vertical) */}
          <mesh position={[0.34, 0.32, 0]}>
            <boxGeometry args={[0.1, 0.52, 0.02]} />
            <meshStandardMaterial
              color={isSegmentActive('B') ? '#ef4444' : '#27272a'}
              emissive={isSegmentActive('B') ? '#ef4444' : '#000000'}
              emissiveIntensity={isSegmentActive('B') ? 3.5 : 0}
            />
          </mesh>

          {/* Segment C (Bottom-Right vertical) */}
          <mesh position={[0.34, -0.28, 0]}>
            <boxGeometry args={[0.1, 0.52, 0.02]} />
            <meshStandardMaterial
              color={isSegmentActive('C') ? '#ef4444' : '#27272a'}
              emissive={isSegmentActive('C') ? '#ef4444' : '#000000'}
              emissiveIntensity={isSegmentActive('C') ? 3.5 : 0}
            />
          </mesh>

          {/* Segment D (Bottom horizontal) */}
          <mesh position={[0, -0.6, 0]}>
            <boxGeometry args={[0.62, 0.1, 0.02]} />
            <meshStandardMaterial
              color={isSegmentActive('D') ? '#ef4444' : '#27272a'}
              emissive={isSegmentActive('D') ? '#ef4444' : '#000000'}
              emissiveIntensity={isSegmentActive('D') ? 3.5 : 0}
            />
          </mesh>

          {/* Segment E (Bottom-Left vertical) */}
          <mesh position={[-0.34, -0.28, 0]}>
            <boxGeometry args={[0.1, 0.52, 0.02]} />
            <meshStandardMaterial
              color={isSegmentActive('E') ? '#ef4444' : '#27272a'}
              emissive={isSegmentActive('E') ? '#ef4444' : '#000000'}
              emissiveIntensity={isSegmentActive('E') ? 3.5 : 0}
            />
          </mesh>

          {/* Segment F (Top-Left vertical) */}
          <mesh position={[-0.34, 0.32, 0]}>
            <boxGeometry args={[0.1, 0.52, 0.02]} />
            <meshStandardMaterial
              color={isSegmentActive('F') ? '#ef4444' : '#27272a'}
              emissive={isSegmentActive('F') ? '#ef4444' : '#000000'}
              emissiveIntensity={isSegmentActive('F') ? 3.5 : 0}
            />
          </mesh>

          {/* Segment G (Center horizontal) */}
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.62, 0.1, 0.02]} />
            <meshStandardMaterial
              color={isSegmentActive('G') ? '#ef4444' : '#27272a'}
              emissive={isSegmentActive('G') ? '#ef4444' : '#000000'}
              emissiveIntensity={isSegmentActive('G') ? 3.5 : 0}
            />
          </mesh>

          {/* Decimal Point (DP) */}
          <mesh position={[0.48, -0.6, 0]}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshStandardMaterial
              color={isPressed ? '#ef4444' : '#27272a'}
              emissive={isPressed ? '#ef4444' : '#000000'}
              emissiveIntensity={isPressed ? 3.0 : 0}
            />
          </mesh>
        </group>

        {/* 3D Label above display */}
        <Text
          position={[0, 1.6, 0]}
          fontSize={0.22}
          color="#38bdf8"
          anchorX="center"
          anchorY="middle"
        >
          {`AFFICHEUR : ${activeCount}`}
        </Text>
      </group>

      {/* =========================================================================
          4. THE INTERACTIVE TACTILE PUSHBUTTON
         ========================================================================= */}
      <group position={[1.4, 0.08, 0.95]}>
        {/* Switch Square Metallic Base */}
        <mesh castShadow position={[0, 0.04, 0]}>
          <boxGeometry args={[0.65, 0.08, 0.65]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* 4 Metallic Solder Legs */}
        {[-0.32, 0.32].map((x) =>
          [-0.2, 0.2].map((z) => (
            <mesh key={`${x}-${z}`} position={[x, -0.03, z]}>
              <boxGeometry args={[0.06, 0.06, 0.08]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} />
            </mesh>
          ))
        )}

        {/* Clickable Plunger Actuator with Animation */}
        <mesh
          ref={buttonPlungerRef}
          castShadow
          position={[0, 0.12, 0]}
          onClick={handleClick}
          onPointerDown={() => setIsPressed(true)}
        >
          <cylinderGeometry args={[0.22, 0.24, 0.16, 24]} />
          <meshStandardMaterial
            color={isPressed ? '#dc2626' : '#ef4444'}
            roughness={0.3}
            metalness={0.2}
          />
        </mesh>

        {/* Ripple Ring on Click */}
        <mesh
          ref={rippleRingRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.09, 0]}
        >
          <ringGeometry args={[0.25, 0.35, 32]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0} />
        </mesh>

        {/* Floating Instruction Text */}
        <Text
          position={[0, 0.45, 0]}
          fontSize={0.18}
          color={isPressed ? '#f87171' : '#f59e0b'}
          anchorX="center"
          anchorY="middle"
        >
          {isPressed ? 'CLIC REÇU ! (++1)' : '👆 CLIQUEZ LE BOUTON'}
        </Text>
      </group>

      {/* =========================================================================
          5. RESISTOR & COLORFUL WIRING LOOPS
         ========================================================================= */}
      {/* 220 Ohm Resistor for Common Cathode */}
      <group position={[2.4, 0.09, 0.2]}>
        <mesh position={[0, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.05, 0.35, 16]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
        </mesh>
        {/* Color Bands (Red-Red-Brown-Gold) */}
        <mesh position={[-0.08, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.052, 0.052, 0.04, 16]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
        <mesh position={[-0.02, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.052, 0.052, 0.04, 16]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
        <mesh position={[0.04, 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.052, 0.052, 0.04, 16]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
      </group>

      {/* Jumper Wires Bundles (Decorative 3D Beziers) */}
      {[
        { color: '#ef4444', p1: [-0.75, 0.12, 0.1], p2: [0.9, 0.15, -0.4] },
        { color: '#f59e0b', p1: [-0.75, 0.12, 0.3], p2: [1.0, 0.15, -0.3] },
        { color: '#10b981', p1: [-0.75, 0.12, 0.5], p2: [1.1, 0.15, -0.2] },
        { color: '#06b6d4', p1: [-0.75, 0.12, 0.7], p2: [1.2, 0.15, -0.1] },
        { color: '#8b5cf6', p1: [-0.75, 0.12, 0.9], p2: [1.1, 0.15, 0.8] },
        { color: '#18181b', p1: [0.75, 0.12, -0.5], p2: [2.3, 0.12, 0.2] }
      ].map((w, idx) => (
        <group key={idx}>
          {/* Wire path represented with simple curve connector */}
          <mesh position={[(w.p1[0] + w.p2[0]) / 2, 0.25, (w.p1[2] + w.p2[2]) / 2]}>
            <boxGeometry args={[0.03, 0.03, 0.03]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
