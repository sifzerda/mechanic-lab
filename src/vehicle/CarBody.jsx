// src/vehicle/CarBody.jsx
import { useMemo } from "react";
import { Shape, ExtrudeGeometry } from "three";
import { RoundedBox } from "@react-three/drei";
import { VEHICLE_CONFIG } from "./vehicleConfig";

const BODY_COLOR = "#64748b";
const GLASS_COLOR = "#263746";

const { width, length, wheelbase } = VEHICLE_CONFIG.chassis;

function createBodyGeometry() {
  const shape = new Shape();

  const halfLength = length / 2;
  const archRadius = 0.43;
  const archCenter = -0.19;

  const frontWheel = -wheelbase / 2;
  const rearWheel = wheelbase / 2;

  shape.moveTo(-halfLength, -0.22);
  shape.lineTo(-halfLength, 0.12);
  shape.quadraticCurveTo(-2.25, 0.31, -1.9, 0.35);
  shape.lineTo(-0.9, 0.4);
  shape.lineTo(0.95, 0.4);
  shape.lineTo(2.03, 0.32);
  shape.quadraticCurveTo(halfLength, 0.26, halfLength, 0.1);

  shape.lineTo(halfLength, -0.22);

  // Rear wheel arch.
  shape.lineTo(rearWheel + archRadius, -0.22);
  shape.absarc(
    rearWheel,
    archCenter,
    archRadius,
    0,
    Math.PI,
    false
  );

  shape.lineTo(rearWheel - archRadius, -0.22);

  // Front wheel arch.
  shape.lineTo(frontWheel + archRadius, -0.22);
  shape.absarc(
    frontWheel,
    archCenter,
    archRadius,
    0,
    Math.PI,
    false
  );

  shape.lineTo(frontWheel - archRadius, -0.22);
  shape.lineTo(-halfLength, -0.22);
  shape.closePath();

  return new ExtrudeGeometry(shape, {
    depth: width - 0.08,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 16,
    steps: 1,
  });
}

function createCabinGeometry() {
  const shape = new Shape();

  shape.moveTo(-1.05, 0.36);
  shape.lineTo(-0.53, 0.91);
  shape.quadraticCurveTo(-0.45, 0.97, -0.3, 0.97);
  shape.lineTo(0.54, 0.97);
  shape.quadraticCurveTo(0.65, 0.95, 0.7, 0.86);
  shape.lineTo(1.27, 0.36);
  shape.closePath();

  return new ExtrudeGeometry(shape, {
    depth: 1.44,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 12,
    steps: 1,
  });
}

function BodyPart({ position, size, color = BODY_COLOR, radius = 0.025 }) {
  return (
    <RoundedBox
      args={size}
      position={position}
      radius={radius}
      smoothness={2}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color={color}
        metalness={0.35}
        roughness={0.35}
      />
    </RoundedBox>
  );
}

export default function CarBody() {
  const bodyGeometry = useMemo(createBodyGeometry, []);
  const cabinGeometry = useMemo(createCabinGeometry, []);

  return (
    <group>
      {/* Main body with wheel arches */}
      <mesh
        geometry={bodyGeometry}
        position={[width / 2 - 0.04, 0, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={BODY_COLOR}
          metalness={0.45}
          roughness={0.32}
        />
      </mesh>

      {/* Sloped windscreen and passenger cabin */}
      <mesh
        geometry={cabinGeometry}
        position={[0.72, 0, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        castShadow
      >
        <meshStandardMaterial
          color={GLASS_COLOR}
          metalness={0.15}
          roughness={0.16}
        />
      </mesh>

      {/* Roof */}
      <BodyPart position={[0, 0.99, 0.1]} size={[1.5, 0.1, 1.1]} />

      {/* Window pillars */}
      {[-0.75, 0.75].map((x) => (
        <BodyPart
          key={`pillar-${x}`}
          position={[x, 0.65, 0.08]}
          size={[0.035, 0.58, 0.085]}
        />
      ))}

      {/* Door handles and side trim */}
      {[-1, 1].map((side) => (
        <group key={side}>
          {[-0.25, 0.75].map((z) => (
            <BodyPart
              key={z}
              position={[side * 0.91, 0.26, z]}
              size={[0.035, 0.045, 0.19]}
              color="#a1a1aa"
              radius={0.015}
            />
          ))}

          <BodyPart
            position={[side * 0.91, 0.04, 0]}
            size={[0.035, 0.07, 1.8]}
            color="#475569"
          />

          <BodyPart
            position={[side * 0.97, 0.48, -0.78]}
            size={[0.24, 0.13, 0.23]}
            radius={0.045}
          />
        </group>
      ))}

      {/* Front and rear bumpers */}
      <BodyPart position={[0, -0.08, -2.31]} size={[1.76, 0.22, 0.14]} />
      <BodyPart position={[0, -0.08, 2.31]} size={[1.76, 0.22, 0.14]} />

      {/* Grille */}
      <BodyPart
        position={[0, 0.12, -2.32]}
        size={[0.8, 0.2, 0.045]}
        color="#18181b"
      />

      {[-0.64, 0.64].map((x) => (
        <group key={x}>
          <BodyPart
            position={[x, 0.17, -2.31]}
            size={[0.43, 0.16, 0.07]}
            color="#fef3c7"
          />

          <BodyPart
            position={[x, 0.17, 2.31]}
            size={[0.43, 0.16, 0.07]}
            color="#b91c1c"
          />
        </group>
      ))}

      {/* Number plates */}
      {[-1, 1].map((side) => (
        <BodyPart
          key={`plate-${side}`}
          position={[0, -0.035, side * 2.39]}
          size={[0.43, 0.115, 0.02]}
          color="#e4e4e7"
          radius={0.006}
        />
      ))}

      {/* Exhaust outlet */}
      <mesh position={[0.63, -0.2, 2.34]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.2, 12]} />
        <meshStandardMaterial color="#52525b" metalness={0.8} roughness={0.4} />
      </mesh>
    </group>
  );
}