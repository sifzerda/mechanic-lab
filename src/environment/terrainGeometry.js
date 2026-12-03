// src/environment/terrainGeometry.js

import {
  PlaneGeometry,
  BufferGeometry,
  Float32BufferAttribute,
  Color,
} from "three";

import { TERRAIN_CONFIG } from "./terrainConfig";
import { getTerrainHeight, isInsideArea } from "./terrainHeight";

const grass = new Color(TERRAIN_CONFIG.colors.grass);
const gravel = new Color(TERRAIN_CONFIG.colors.gravel);

function getSurfaceColor(x, z, color) {
  if (isInsideArea(x, z, TERRAIN_CONFIG.roughArea)) {
    return color.copy(gravel);
  }

  const variation =
    Math.sin(x * 0.08) *
    Math.sin(z * 0.09) *
    0.035;

  return color.copy(grass).multiplyScalar(1 + variation);
}

export function createTerrainGeometry() {
  const { width, length, resolution } = TERRAIN_CONFIG;

  const geometry = new PlaneGeometry(
    width, length, resolution, resolution
  );

  geometry.rotateX(-Math.PI / 2);

  const positions = geometry.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  const color = new Color();

  for (let index = 0; index < positions.count; index++) {
    const x = positions.getX(index);
    const z = positions.getZ(index);

    positions.setY(index, getTerrainHeight(x, z));

    getSurfaceColor(x, z, color);

    colors[index * 3] = color.r;
    colors[index * 3 + 1] = color.g;
    colors[index * 3 + 2] = color.b;
  }

  geometry.setAttribute(
    "color",
    new Float32BufferAttribute(colors, 3)
  );

  positions.needsUpdate = true;

  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  return geometry;
}

export function createSurfaceGeometry({
  x = 0,
  z = 0,
  width,
  length,
  segmentsX = 8,
  segmentsZ = 120,
  offset = 0.035,
}) {
  const geometry = new PlaneGeometry(
    width, length, segmentsX, segmentsZ
  );

  geometry.rotateX(-Math.PI / 2);
  geometry.translate(x, 0, z);

  const positions = geometry.attributes.position;

  for (let index = 0; index < positions.count; index++) {
    const vx = positions.getX(index);
    const vz = positions.getZ(index);

    positions.setY(
      index,
      getTerrainHeight(vx, vz) + offset
    );
  }

  positions.needsUpdate = true;

  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}

export function createMarkingGeometry(markings) {
  const vertices = [];
  const indices = [];

  for (const marking of markings) {
    const { x, z, width, length } = marking;

    const segments = Math.max(1, Math.ceil(length / 1.25));
    const startIndex = vertices.length / 3;

    for (let index = 0; index <= segments; index++) {
      const vz = z - length / 2 + length * index / segments;

      const left = x - width / 2;
      const right = x + width / 2;

      vertices.push(
        left,
        getTerrainHeight(left, vz) + 0.06,
        vz,

        right,
        getTerrainHeight(right, vz) + 0.06,
        vz
      );

      if (index < segments) {
        const a = startIndex + index * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;

        indices.push(a, c, b, b, c, d);
      }
    }
  }

  const geometry = new BufferGeometry();

  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(vertices, 3)
  );

  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}