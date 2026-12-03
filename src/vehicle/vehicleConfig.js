// src/vehicle/vehicleConfig.js
export const VEHICLE_CONFIG = {
  name: "2.0L Petrol Sedan",

  chassis: {
    mass: 1400,
    width: 1.8,
    length: 4.6,
    height: 1.45,
    wheelbase: 2.7,
    trackWidth: 1.55,
    groundClearance: 0.15,
    dragCoefficient: 0.29,
    frontalArea: 2.2,
  },

  engine: {
    cylinders: 4,
    displacement: 2.0,
    idleRPM: 800,
    redlineRPM: 6500,
    maxTorque: 190,
    maxPower: 110,
    compressionRatio: 10.5,
    inertia: 0.25,
  },

  transmission: {
    ratios: {
      "-1": -3.3,
      0: 0,
      1: 3.6,
      2: 2.1,
      3: 1.4,
      4: 1.0,
      5: 0.8,
    },
    finalDrive: 3.9,
    efficiency: 0.95,
    shiftDuration: 0.3,
    drivetrain: "FWD",
  },

  wheels: {
    radius: 0.32,
    width: 0.205,
    mass: 20,
    pressure: 34,
    friction: 1,
  },

  suspension: {
    restLength: 0.3,
    travel: 0.18,
    stiffness: 30000,
    compressionDamping: 2500,
    reboundDamping: 3500,
  },

  steering: {
    maxAngle: 35,
    response: 5,
  },

  brakes: {
    maxTorque: 1800,
    frontBias: 0.65,
    handbrakeTorque: 2200,
  },

  battery: {
    voltage: 12.6,
    capacityAh: 60,
  },

  fluids: {
    fuel: 55,
    oil: 4.5,
    coolant: 6,
    brake: 0.75,
    transmission: 2.5,
  },

  thermal: {
    ambientTemperature: 20,
    operatingTemperature: 90,
    overheatingTemperature: 110,
  },

  physics: {
    timeStep: 1 / 120,

    spawnPosition: [0, 0.72, 20],

    maxForwardSpeed: 45,
    maxReverseSpeed: 8,

    maxDriveForce: 7200,
    maxReverseForce: 3200,
    maxBrakeForce: 12500,
    maxHandbrakeForce: 9000,

    rollingResistance: 0.015,
    airDensity: 1.225,

    suspensionStiffness: 30,
    suspensionCompression: 4.4,
    suspensionRelaxation: 4.8,
    maxSuspensionForce: 12000,

    frictionSlip: 1.8,
    sideFrictionStiffness: 1.2,

    steeringSpeed: 5,
    highSpeedSteering: 0.3,

    wheelMountHeight: -0.02,

    linearDamping: 0.02,
    angularDamping: 0.25,
  },
};

export const WHEEL_IDS = ["FL", "FR", "RL", "RR"];

export const WHEEL_LABELS = {
  FL: "Front left",
  FR: "Front right",
  RL: "Rear left",
  RR: "Rear right",
};

const { trackWidth, wheelbase } = VEHICLE_CONFIG.chassis;
const { wheelMountHeight } = VEHICLE_CONFIG.physics;

export const WHEEL_POSITIONS = [
  [-trackWidth / 2, wheelMountHeight, -wheelbase / 2],
  [trackWidth / 2, wheelMountHeight, -wheelbase / 2],
  [-trackWidth / 2, wheelMountHeight, wheelbase / 2],
  [trackWidth / 2, wheelMountHeight, wheelbase / 2],
];