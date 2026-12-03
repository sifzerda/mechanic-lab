// src/vehicle/dynamicsConfig.js

export const DYNAMICS_CONFIG = {
  mass: {
    frontWeightBias: 0.6,
    centerOfMassHeight: -0.05,
    inertiaScale: {
      x: 0.85,
      y: 1,
      z: 0.85,
    },
  },

  steering: {
    ackermann: 1,
    response: 5,
    returnResponse: 7,
    minimumHighSpeedAngle: 0.25,
    speedSensitivity: 30,
  },

  antiRoll: {
    frontStiffness: 6500,
    rearStiffness: 4500,
    maximumForce: 3000,
  },

  controls: {
    throttleResponse: 4,
    throttleRelease: 8,
    brakeResponse: 14,
    brakeRelease: 18,
    directionChangeSpeed: 0.35,
  },

  camera: {
    distance: 8.5,
    height: 3.8,
    lookAhead: 2.5,
    smoothing: 5,
  },

  telemetry: {
    interval: 0.1,
  },
};

export const CHASSIS_DEFAULTS = {
  massMultiplier: 1,
  frontWeightBias: DYNAMICS_CONFIG.mass.frontWeightBias,
  centerOfMassHeight: DYNAMICS_CONFIG.mass.centerOfMassHeight,
  ackermann: DYNAMICS_CONFIG.steering.ackermann,
  frontAntiRoll: 1,
  rearAntiRoll: 1,
};