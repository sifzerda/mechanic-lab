// src/environment/Ground.jsx

import { useEffect, useMemo } from "react";
import { RigidBody, TrimeshCollider } from "@react-three/rapier";

import RoadMarkings from "./RoadMarkings";

import { TERRAIN_CONFIG } from "./terrainConfig";
import {
  createTerrainGeometry,
  createSurfaceGeometry,
} from "./terrainGeometry";

export default function Ground() {
  const terrain = useMemo(createTerrainGeometry, []);

  const colliderArgs = useMemo(() => [
    new Float32Array(terrain.attributes.position.array),
    new Uint32Array(terrain.index.array),
  ], [terrain]);

  const road = useMemo(() => createSurfaceGeometry({
    width: TERRAIN_CONFIG.road.width,
    length: TERRAIN_CONFIG.road.length,
    segmentsX: 16,
    segmentsZ: 184,
    offset: 0.035,
  }), []);

  const testArea = useMemo(() => createSurfaceGeometry({
    ...TERRAIN_CONFIG.testArea,
    segmentsX: 24,
    segmentsZ: 24,
    offset: 0.035,
  }), []);

  useEffect(() => {
    return () => {
      terrain.dispose();
      road.dispose();
      testArea.dispose();
    };
  }, [terrain, road, testArea]);

  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <TrimeshCollider
          args={colliderArgs}
          friction={0.9}
          restitution={0}
        />

        <mesh geometry={terrain} receiveShadow>
          <meshStandardMaterial
            vertexColors
            roughness={1}
            metalness={0}
          />
        </mesh>
      </RigidBody>

      {/* Main asphalt road */}
      <mesh geometry={road} receiveShadow>
        <meshStandardMaterial
          color={TERRAIN_CONFIG.colors.asphalt}
          roughness={0.95}
          metalness={0}
        />
      </mesh>

      {/* Flat testing area */}
      <mesh geometry={testArea} receiveShadow>
        <meshStandardMaterial
          color={TERRAIN_CONFIG.colors.asphalt}
          roughness={0.95}
          metalness={0}
        />
      </mesh>

      <RoadMarkings />
    </>
  );
}