// src/vehicle/CarBody.jsx

import { VEHICLE_CONFIG } from "./vehicleConfig";

const BODY_COLOR = "#64748b";

function BodySection({ position, size, color = BODY_COLOR, metalness = 0.35, roughness = 0.35 }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />
    </mesh>
  );
}

export default function CarBody() {
  const { width, length } = VEHICLE_CONFIG.chassis;

  return (
    <group>
      {/* Main body */}
      <BodySection position={[0, 0.05, 0]} size={[width, 0.5, length]} />

      {/* Passenger cabin */}
      <BodySection
        position={[0, 0.57, 0.15]}
        size={[1.58, 0.54, 2.3]}
        color="#263442"
        metalness={0.1}
        roughness={0.18}
      />

      {/* Roof */}
      <BodySection position={[0, 0.89, 0.15]} size={[1.62, 0.12, 2.35]} />

      {/* Bonnet */}
      <BodySection position={[0, 0.33, -1.55]} size={[1.76, 0.15, 1.35]} />

      {/* Boot */}
      <BodySection position={[0, 0.33, 1.7]} size={[1.76, 0.15, 1.05]} />

      {/* Bumpers */}
      <BodySection position={[0, -0.05, -2.32]} size={[1.78, 0.22, 0.15]} color="#27272a" />
      <BodySection position={[0, -0.05, 2.32]} size={[1.78, 0.22, 0.15]} color="#27272a" />

      {/* Front grille */}
      <BodySection position={[0, 0.13, -2.36]} size={[0.75, 0.19, 0.06]} color="#18181b" />

      {/* Headlights */}
      {[-0.65, 0.65].map((x) => (
        <BodySection
          key={`headlight-${x}`}
          position={[x, 0.18, -2.36]}
          size={[0.4, 0.18, 0.08]}
          color="#fff4cf"
        />
      ))}

      {/* Rear lights */}
      {[-0.65, 0.65].map((x) => (
        <BodySection
          key={`rear-light-${x}`}
          position={[x, 0.18, 2.36]}
          size={[0.4, 0.18, 0.08]}
          color="#b91c1c"
        />
      ))}

      {/* Side mirrors */}
      {[-1, 1].map((side) => (
        <BodySection
          key={`mirror-${side}`}
          position={[side * 0.98, 0.52, -0.75]}
          size={[0.24, 0.13, 0.24]}
        />
      ))}

      {/* Number plate */}
      <BodySection
        position={[0, 0.06, 2.41]}
        size={[0.45, 0.13, 0.02]}
        color="#e4e4e7"
      />
    </group>
  );
}