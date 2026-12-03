// src/vehicle/Car.jsx

import { RigidBody, CuboidCollider } from "@react-three/rapier";
import { VEHICLE_CONFIG } from "./vehicleConfig";

const BODY_COLOR = "#64748b";

function BodySection({ position, size, color = BODY_COLOR, metalness = 0.35, roughness = 0.35 }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        metalness={metalness}
        roughness={roughness}
      />
    </mesh>
  );
}

function Wheel({ position }) {
  const { radius, width } = VEHICLE_CONFIG.wheels;

  return (
    <group position={position} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, width, 32]} />
        <meshStandardMaterial color="#171717" roughness={0.95} />
      </mesh>

      <mesh>
        <cylinderGeometry args={[radius * 0.6, radius * 0.6, width + 0.01, 24]} />
        <meshStandardMaterial color="#a1a1aa" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

export default function Car() {
  const { width, length, trackWidth, wheelbase } = VEHICLE_CONFIG.chassis;

  const wheelPositions = [
    [-trackWidth / 2, -0.15, -wheelbase / 2],
    [trackWidth / 2, -0.15, -wheelbase / 2],
    [-trackWidth / 2, -0.15, wheelbase / 2],
    [trackWidth / 2, -0.15, wheelbase / 2],
  ];

  return (
    <RigidBody type="fixed" colliders={false} position={[0, 0.47, 0]}>
      <CuboidCollider args={[width / 2, 0.25, length / 2]} />

      <BodySection
        position={[0, 0.05, 0]}
        size={[width, 0.5, length]}
      />

      {/* Passenger cabin */}
      <BodySection
        position={[0, 0.57, 0.15]}
        size={[1.58, 0.54, 2.3]}
        color="#263442"
        metalness={0.1}
        roughness={0.18}
      />

      {/* Roof */}
      <BodySection
        position={[0, 0.89, 0.15]}
        size={[1.62, 0.12, 2.35]}
      />

      {/* Bonnet */}
      <BodySection position={[0, 0.33, -1.55]} size={[1.76, 0.15, 1.35]} />

      {/* Boot */}
      <BodySection position={[0, 0.33, 1.7]} size={[1.76, 0.15, 1.05]} />

      {/* Bumpers */}
      <BodySection position={[0, -0.05, -2.32]} size={[1.78, 0.22, 0.15]} color="#27272a" />
      <BodySection position={[0, -0.05, 2.32]} size={[1.78, 0.22, 0.15]} color="#27272a" />

      {/* Front headlights */}
      <BodySection position={[-0.65, 0.18, -2.31]} size={[0.4, 0.18, 0.08]} color="#fff4cf" />
      <BodySection position={[0.65, 0.18, -2.31]} size={[0.4, 0.18, 0.08]} color="#fff4cf" />

      {/* Rear lights */}
      <BodySection position={[-0.65, 0.18, 2.31]} size={[0.4, 0.18, 0.08]} color="#b91c1c" />
      <BodySection position={[0.65, 0.18, 2.31]} size={[0.4, 0.18, 0.08]} color="#b91c1c" />

      {wheelPositions.map((position, index) => (
        <Wheel key={index} position={position} />
      ))}
    </RigidBody>
  );
}