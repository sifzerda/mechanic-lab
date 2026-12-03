// src/environment/terrainHeight.js

import { TERRAIN_CONFIG } from "./terrainConfig";

export function getHillHeight(x, z, hill) {
  const dx = (x - hill.x) / hill.radiusX;
  const dz = (z - hill.z) / hill.radiusZ;

  const distance = Math.sqrt(dx * dx + dz * dz);

  if (distance >= 1) return 0;

  return hill.height * (Math.cos(distance * Math.PI) + 1) / 2;
}

function smoothstep(min, max, value) {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));

  return t * t * (3 - 2 * t);
}

export function isInsideArea(x, z, area) {
  return (
    Math.abs(x - area.x) <= area.width / 2 &&
    Math.abs(z - area.z) <= area.length / 2
  );
}

export function getRoughHeight(x, z) {
  const area = TERRAIN_CONFIG.roughArea;

  const dx = Math.abs(x - area.x) / (area.width / 2);
  const dz = Math.abs(z - area.z) / (area.length / 2);

  if (dx >= 1 || dz >= 1) return 0;

  const edgeFade =
    (1 - smoothstep(0.65, 1, dx)) *
    (1 - smoothstep(0.65, 1, dz));

  const frequency = area.frequency;

  const bumps =
    Math.sin(x * frequency) * 0.45 +
    Math.sin(z * frequency * 0.8) * 0.35 +
    Math.sin((x + z) * frequency * 0.6) * 0.2;

  return bumps * area.amplitude * edgeFade;
}

export function getTerrainHeight(x, z) {
  let height = 0;

  for (const hill of TERRAIN_CONFIG.hills) {
    height += getHillHeight(x, z, hill);
  }

  height += getRoughHeight(x, z);

  return height;
}

export function getTerrainGradient(x, z, distance = 0.1) {
  const left = getTerrainHeight(x - distance, z);
  const right = getTerrainHeight(x + distance, z);

  const back = getTerrainHeight(x, z - distance);
  const front = getTerrainHeight(x, z + distance);

  return {
    x: (right - left) / (distance * 2),
    z: (front - back) / (distance * 2),
  };
}

export function getTerrainSlope(x, z) {
  const gradient = getTerrainGradient(x, z);

  return Math.atan(Math.hypot(gradient.x, gradient.z));
}