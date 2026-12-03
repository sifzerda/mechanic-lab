// src/environment/RoadMarkings.jsx

import { useEffect, useMemo } from "react";

import { TERRAIN_CONFIG } from "./terrainConfig";
import { createMarkingGeometry } from "./terrainGeometry";

function createRoadMarkings() {
  const { road } = TERRAIN_CONFIG;

  const markings = [
    {
      x: -road.width / 2 + 0.35,
      z: 0,
      width: road.markingWidth,
      length: road.length,
    },
    {
      x: road.width / 2 - 0.35,
      z: 0,
      width: road.markingWidth,
      length: road.length,
    },
  ];

  for (
    let z = -road.length / 2 + road.markingSpacing;
    z < road.length / 2 - road.markingSpacing;
    z += road.markingSpacing
  ) {
    markings.push({
      x: 0,
      z,
      width: road.markingWidth,
      length: road.markingLength,
    });
  }

  return markings;
}

export default function RoadMarkings() {
  const geometry = useMemo(
    () => createMarkingGeometry(createRoadMarkings()),
    []
  );

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial
        color={TERRAIN_CONFIG.colors.markings}
        polygonOffset
        polygonOffsetFactor={-1}
        polygonOffsetUnits={-1}
      />
    </mesh>
  );
}