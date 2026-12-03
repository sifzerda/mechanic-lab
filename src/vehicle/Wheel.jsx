// src/vehicle/Wheel.jsx

import { memo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { VEHICLE_CONFIG, WHEEL_POSITIONS } from "./vehicleConfig";

const { radius, width } = VEHICLE_CONFIG.wheels;
const { restLength } = VEHICLE_CONFIG.suspension;

function Wheel({ index, controllerRef }) {
  const suspensionRef = useRef(null);
  const steeringRef = useRef(null);
  const rotationRef = useRef(null);

  const [x, y, z] = WHEEL_POSITIONS[index];

  useFrame(() => {
    const vehicle = controllerRef.current?.controller;

    if (!vehicle) return;

    const length = vehicle.wheelSuspensionLength(index) ?? restLength;
    const steering = vehicle.wheelSteering(index) ?? 0;
    const rotation = vehicle.wheelRotation(index) ?? 0;

    suspensionRef.current.position.y = y - length;
    steeringRef.current.rotation.y = steering;
    rotationRef.current.rotation.x = -rotation;
  });

  return (
    <group ref={suspensionRef} position={[x, y - restLength, z]}>
      <group ref={steeringRef}>
        <group ref={rotationRef}>
          {/* Tyre */}
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[radius, radius, width, 32]} />
            <meshStandardMaterial color="#171717" roughness={0.95} />
          </mesh>

          {/* Wheel rim */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[radius * 0.66, radius * 0.66, width + 0.008, 24]} />
            <meshStandardMaterial color="#a1a1aa" metalness={0.8} roughness={0.3} />
          </mesh>

          {/* Hub and spokes */}
          {[-1, 1].map((side) => (
            <group key={side} position={[side * (width / 2 + 0.007), 0, 0]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.075, 0.075, 0.025, 16]} />
                <meshStandardMaterial color="#52525b" metalness={0.6} />
              </mesh>

              {Array.from({ length: 5 }, (_, spoke) => (
                <group key={spoke} rotation={[spoke * Math.PI * 2 / 5, 0, 0]}>
                  <mesh position={[0, radius * 0.37, 0]}>
                    <boxGeometry args={[0.02, radius * 0.32, 0.045]} />
                    <meshStandardMaterial color="#d4d4d8" metalness={0.7} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

export default memo(Wheel);