import { create } from "zustand";
import { VEHICLE_CONFIG, WHEEL_IDS } from "../vehicle/vehicleConfig.js";

function createWheelTelemetry() {
  return { contact: false, suspensionLength: VEHICLE_CONFIG.suspension.restLength, compression: 0, load: 0, longitudinalForce: 0, lateralForce: 0, steering: 0 };
}

function createTelemetry() {
  return {
    speed: 0, rpm: 0, gear: 0, throttle: 0, brake: 0, engineRunning: false,
    mass: VEHICLE_CONFIG.chassis.mass, frontLoadPercent: 0, rearLoadPercent: 0,
    wheelData: WHEEL_IDS.map(createWheelTelemetry),
    engineTemperature: VEHICLE_CONFIG.thermal.ambientTemperature,
    batteryVoltage: VEHICLE_CONFIG.battery.voltage, batteryCharge: 100, oilPressure: 0,
    fuelLevel: 100, oilLevel: 100, coolantLevel: 100, brakeFluidLevel: 100, transmissionFluidLevel: 100,
    tyrePressures: Object.fromEntries(WHEEL_IDS.map((id) => [id, VEHICLE_CONFIG.wheels.pressure])),
    mechanicalRuntime: null, fuelData: null, intakeData: null, damageData: null, coolingData: null, lubricationData: null, brakeData: [null,null,null,null], hydraulicData: null, steeringData: null, engineData: null, transmissionData: null, electricalData: null, ignitionData: null, drivetrainData: null, tyreData: [null,null,null,null], suspensionData: [null,null,null,null], axleData: [null,null,null,null], warnings: [],
  };
}

const useTelemetryStore = create((set) => ({
  ...createTelemetry(),
  updateTelemetry: (values) => set(values),
  resetTelemetry: () => set(createTelemetry()),
}));
export default useTelemetryStore;
