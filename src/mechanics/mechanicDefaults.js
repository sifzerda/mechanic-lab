// src/mechanics/mechanicDefaults.js

import { WHEEL_IDS } from "../vehicle/vehicleConfig";
import { CHASSIS_DEFAULTS } from "../vehicle/dynamicsConfig";

const createWheelSettings = (settings) => Object.fromEntries(WHEEL_IDS.map((id) => [id, { ...settings }]));

export function createMechanicDefaults() {
  return {
    chassis: { ...CHASSIS_DEFAULTS },
    engine: {
      torqueMultiplier: 1,
      compression: 1,
      frictionMultiplier: 1,
      damage: 0,
    },

    battery: {
      initialCharge: 1,
      condition: 1,
      starterEfficiency: 1,
      alternatorEfficiency: 1,
      parasiticDrain: 0,
    },

    ignition: {
      cylinder1: 1,
      cylinder2: 1,
      cylinder3: 1,
      cylinder4: 1,
      timingOffset: 0,
    },

    transmission: {
      clutchEfficiency: 1,
      efficiency: 1,
      shiftDelay: 0.3,
      fluidLeak: 0,
    },

    drivetrain: {
      differentialEfficiency: 1,
      driveshaftCondition: 1,
      cvJointCondition: 1,
    },

    tyres: createWheelSettings({
      initialPressure: 34,
      tread: 1,
      gripMultiplier: 1,
      puncture: 0,
    }),

    axles: createWheelSettings({
      bearingCondition: 1,
      axleDamage: 0,
      imbalance: 0,
      rimDamage: 0,
    }),

    suspension: createWheelSettings({
      stiffnessMultiplier: 1,
      dampingMultiplier: 1,
      travelMultiplier: 1,
      springDamage: 0,
    }),

    steering: {
      assistance: 1,
      backlash: 0,
      toeOffset: 0,
      maxAngle: 35,
    },

    brakes: createWheelSettings({
      efficiency: 1,
      padCondition: 1,
      caliperSeizure: 0,
    }),

    cooling: {
      initialCoolant: 1,
      radiatorEfficiency: 1,
      pumpEfficiency: 1,
      fanEfficiency: 1,
      coolantLeak: 0,
    },

    lubrication: {
      initialOil: 1,
      pumpEfficiency: 1,
      oilLeak: 0,
    },

    fuel: {
      initialFuel: 1,
      pumpEfficiency: 1,
      injectorEfficiency: 1,
      fuelLeak: 0,
    },

    intake: {
      airRestriction: 0,
      vacuumLeak: 0,
      exhaustRestriction: 0,
      exhaustLeak: 0,
    },

    hydraulics: {
      initialBrakeFluid: 1,
      brakeFluidLeak: 0,
      brakePressure: 1,
    },
  };
}