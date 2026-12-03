// Extends the Stage 3 controller; preserves its suspension, tyre, steering and brake code.
import { VehicleController } from "./VehicleController.js";
import { VEHICLE_CONFIG, WHEEL_IDS } from "./vehicleConfig.js";
import { createEngineState, stepEngine, engineTelemetry, omegaToRPM, rpmToOmega, engineHealth } from "../mechanics/engineSimulation.js";
import { createElectricalState, stepElectrical } from "../mechanics/electricalSimulation.js";
import { createIgnitionState, stepIgnition, ignitionHealth, ignitionTelemetry } from "../mechanics/ignitionSimulation.js";
const { engine, wheels } = VEHICLE_CONFIG;
import { createTransmissionState, stepTransmission } from "../mechanics/transmissionSimulation.js";
import useSettingsStore from "../store/useSettingsStore.js";
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export class EngineVehicleController extends VehicleController {
  constructor(world, rapier, body) {
    super(world, rapier, body);
    this.engineState = createEngineState(engine);
    this.gearState = createTransmissionState();
    this.driveForce = 0;
    this.engineBrakeForce = 0;
    this.fuelAvailable = true;
    this.transmissionFluid = 1;
    this.transmissionData = null;
    this.engineResetEpochs = null;
    this.electrical = createElectricalState();
    this.ignitionState = createIgnitionState();
    this.ignitionSettings = null;
    this.engineState.running = false;
    this.engineState.omega = 0;
    this.runtime = null;
    this.electricalSupply = false;
  }
  syncRuntime(runtime, storeState) {
    this.runtime = runtime;
    runtime.electricalManaged = true;
    this.fuelAvailable = runtime.state.levels.fuel > 0;
    this.transmissionFluid = runtime.state.levels.transmissionFluid;
    const epochs = storeState.resetEpochs ?? {};
    if (this.engineResetEpochs && ["engine", "all"].some(key => (epochs[key] ?? 0) !== (this.engineResetEpochs[key] ?? 0))) {
      this.engineState = createEngineState(engine);
      this.engineState.running = false;
      this.engineState.omega = 0;
      this.electrical.ignition = false;
      this.gearState = createTransmissionState();
      this.driveForce = 0;
      this.engineBrakeForce = 0;
      this.gear = 0;
    }
    if (this.engineResetEpochs && ["ignition", "all"].some(key => (epochs[key] ?? 0) !== (this.engineResetEpochs[key] ?? 0))) this.ignitionState = createIgnitionState();
    this.ignitionSettings = storeState.mechanics.ignition;
    this.engineResetEpochs = epochs;
  }
  calculateDriveForce() { return this.driveForce; }
  updateTemporaryEngine() { /* Stage 6 uses crankshaft integration instead. */ }
  updatePedals(input, dt) {
    if (useSettingsStore.getState().transmissionMode !== "manual") return super.updatePedals(input, dt);
    // W is accelerator in every manual gear; S is always the service brake.
    const brake = Number(input.backward);
    this.brake += (brake - this.brake) * (1 - Math.exp(-14 * dt));
    if (this.brake < 0.001) this.brake = 0;
    const target = input.forward && !input.backward && !input.handbrake ? 1 : 0;
    this.throttle = Math.max(0, this.throttle);
    this.throttle += (target - this.throttle) * (1 - Math.exp(-6 * dt));
  }
  applyWheelControls(input, mechanics, dt) {
    const preferences = useSettingsStore.getState();
    const mode = preferences.transmissionMode;
    const electrical = this.electrical;
    electrical.ignition = input.ignitionOn;
    electrical.headlights = input.headlights;
    electrical.accessories = input.accessories;
    const safeToStart = mode === "manual" ? (this.gearState.gear === 0 || input.clutch) : Math.abs(this.signedSpeed) < 0.5;
    const charge = this.runtime.state.levels.batteryCharge;
    const power = stepElectrical(electrical, mechanics.battery, charge, {
      running: this.engineState.running, rpm: omegaToRPM(this.engineState.omega), startHeld: input.startHeld, safeToStart,
      canFire: this.fuelAvailable && engineHealth(mechanics.engine) * mechanics.engine.torqueMultiplier * ignitionHealth(mechanics.ignition) >= 0.22,
    }, dt, preferences.simulationSpeed, VEHICLE_CONFIG.battery.capacityAh);
    this.runtime.state.levels.batteryCharge = power.charge;
    this.electricalSupply = power.electricalSupply;
    if (this.engineState.running && electrical.ignition && !power.electricalSupply) this.electricalFailure = true;
    if (power.canFire || !electrical.ignition) this.electricalFailure = false;
    if (power.canFire) {
      this.engineState.running = true;
      this.engineState.omega = rpmToOmega(engine.idleRPM);
      this.engineState.stalledReason = null;
      this.electricalSupply = true;
    }
    const demand = input.handbrake || this.brake > 0.05 ? 0 : this.throttle;
    const speed = Math.abs(this.signedSpeed);
    const engineRPM = omegaToRPM(this.engineState.omega);
    const result = stepTransmission(this.gearState, VEHICLE_CONFIG, mechanics.transmission, { speed: this.signedSpeed, demand, rpm: engineRPM, mode, clutch: input.clutch, handbrake: input.handbrake, shiftRequest: input.shiftRequest, shiftDirection: input.shiftDirection, neutral: input.neutral, fluid: this.transmissionFluid }, dt);
    this.gear = this.gearState.gear;
    const { ratio, connected, efficiency } = result;
    const gear = this.gear;
    const throttleMatches = mode === "manual" || Math.abs(demand) < 0.01 || Math.sign(demand) === Math.sign(ratio);
    const path = clamp(mechanics.drivetrain.driveshaftCondition * mechanics.drivetrain.differentialEfficiency, 0, 1);
    const axleCapacity = (1 - mechanics.axles.FL.axleDamage + 1 - mechanics.axles.FR.axleDamage) / 2;
    const engagement = result.engagement * path * clamp(axleCapacity, 0, 1);
    const shaftRPM = omegaToRPM(speed / wheels.radius * Math.abs(ratio));
    this.transmissionData = { mode, gear: this.gear, targetGear: this.gearState.targetGear, shifting: this.gearState.shifting, remaining: this.gearState.remaining, rejected: this.gearState.rejected, ratio, engagement, slipRPM: Math.abs(engineRPM - shaftRPM), shaftRPM, efficiency, fluid: this.transmissionFluid };
    this.ignitionSettings = mechanics.ignition;
    const ignitionFactor = stepIgnition(this.ignitionState, mechanics.ignition, engineRPM, this.engineState.running && this.electricalSupply && this.fuelAvailable && !this.engineState.limiter, dt);
    stepEngine(this.engineState, engine, mechanics.engine, {
      ignitionFactor,
      throttle: throttleMatches || gear === 0 ? Math.abs(demand) : 0,
      shaftOmega: speed / wheels.radius * Math.abs(ratio), engagement: electrical.cranking ? 0 : engagement, fuelAvailable: this.fuelAvailable, externalIgnition: true, electricalSupply: this.electricalSupply,
    }, dt);
    if (electrical.cranking && !this.engineState.running) this.engineState.omega = rpmToOmega(electrical.crankRPM);
    const torque = this.engineState.clutchTorque;
    // The base controller applies individual axle damage and wheel resistance.
    // A negative transferred torque is braking, never reverse propulsion.
    this.driveForce = connected && throttleMatches && this.brake < 0.05 ? Math.max(0, torque) * ratio * efficiency / wheels.radius : 0;
    this.engineBrakeForce = connected && speed > 0.6 ? Math.max(0, -torque) * Math.abs(ratio) * efficiency / wheels.radius : 0;
    if (gear < 0 && speed >= VEHICLE_CONFIG.physics.maxReverseSpeed) this.driveForce = 0;
    super.applyWheelControls(input, mechanics, dt);
    if (this.engineBrakeForce > 0) {
      for (let i = 0; i < 2; i++) {
        const axle = mechanics.axles[WHEEL_IDS[i]];
        this.controller.setWheelEngineForce(i, 0);
        this.controller.setWheelBrake(i, (this.controller.wheelBrake(i) ?? 0) + this.engineBrakeForce * (1 - axle.axleDamage) * dt / 2);
      }
    }
  }
  getTelemetry() {
    const base = super.getTelemetry();
    const engineValues = engineTelemetry(this.engineState);
    return { ...base, ...engineValues, batteryVoltage: this.electrical.voltage, electricalData: { ...this.electrical }, ignitionData: this.ignitionSettings ? ignitionTelemetry(this.ignitionState, this.ignitionSettings) : null, gear: this.gear, transmissionData: this.transmissionData, engineData: { ...engineValues.engineData, driveForce: this.driveForce, engineBrakeForce: this.engineBrakeForce }, warnings: [...(this.engineState.running && this.ignitionSettings && ignitionHealth(this.ignitionSettings) < 0.85 ? [{ id: "ignition-fault", label: "Reduced ignition efficiency / possible misfires" }] : []), ...(this.engineState.stalledReason ? [{ id: "engine-stall", label: this.engineState.stalledReason }] : []), ...(this.electricalFailure ? [{ id: "electrical-failure", label: "Engine stopped: electrical supply lost" }] : []), ...(this.engineState.running && this.electrical.batteryCurrent < -1 ? [{ id: "charging-fault", label: "Battery discharging while engine runs" }] : [])] };
  }
  reset() {
    super.reset();
    // Position reset is not a repair or an engine restart.
    this.gearState = createTransmissionState();
    this.transmissionData = null;
    this.driveForce = 0;
    this.engineBrakeForce = 0;
  }
}
