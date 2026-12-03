// src/environment/terrainConfig.js

export const TERRAIN_CONFIG = {
  width: 200,
  length: 200,
  resolution: 160,

  colors: {
    grass: "#728951",
    asphalt: "#4b4e53",
    gravel: "#9a8b72",
    markings: "#deded8",
  },

  road: {
    width: 14,
    length: 184,
    markingWidth: 0.12,
    markingLength: 3,
    markingSpacing: 7,
  },

  hills: [
    {
      id: "gentle-hill",
      x: 0,
      z: -48,
      height: 4.5,
      radiusX: 40,
      radiusZ: 28,
    },
    {
      id: "steep-hill",
      x: 0,
      z: 65,
      height: 7,
      radiusX: 35,
      radiusZ: 25,
    },
  ],

  testArea: {
    x: 25,
    z: 8,
    width: 36,
    length: 28,
  },

  roughArea: {
    x: -22,
    z: 8,
    width: 28,
    length: 24,
    amplitude: 0.12,
    frequency: 1.4,
  },

  camera: {
    groundClearance: 0.65,
    collisionClearance: 0.35,
  },

  bounds: {
    margin: 3,
    minimumHeight: -10,
  },
};