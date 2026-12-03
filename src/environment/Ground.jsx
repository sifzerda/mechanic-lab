// src/environment/Ground.jsx

import { RigidBody, CuboidCollider } from "@react-three/rapier";

export default function Ground() {
  return (
    <group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[100, 0.25, 100]} position={[0, -0.25, 0]} />

        <mesh position={[0, -0.25, 0]} receiveShadow>
          <boxGeometry args={[200, 0.5, 200]} />
          <meshStandardMaterial color="#657c46" roughness={1} />
        </mesh>
      </RigidBody>

      {/* Asphalt testing surface */}
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 160]} />
        <meshStandardMaterial color="#484b50" roughness={0.95} />
      </mesh>

      {/* Road edges */}
      {[-8.5, 8.5].map((x) => (
        <mesh
          key={x}
          position={[x, 0.01, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.12, 160]} />
          <meshBasicMaterial color="#e4e4e7" />
        </mesh>
      ))}

      {/* Centre markings */}
      {Array.from({ length: 20 }, (_, index) => (
        <mesh
          key={index}
          position={[0, 0.01, -76 + index * 8]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[0.12, 4]} />
          <meshBasicMaterial color="#e4e4e7" />
        </mesh>
      ))}
    </group>
  );
}