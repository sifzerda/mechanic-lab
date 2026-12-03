import { createDamageState, stepDamage } from "../mechanics/secondaryDamage.js";
import { intakeEffects } from "../mechanics/intakeSimulation.js";
import { createFuelState, stepFuel } from "../mechanics/fuelSimulation.js";
import { createLubricationState, stepLubrication } from "../mechanics/lubricationSimulation.js";
import { createCoolingState, stepCooling, thermalTorqueFactor } from "../mechanics/coolingSimulation.js";
import { createBrakeState, hydraulicPressure, stepBrake } from "../mechanics/brakeSimulation.js";
import { createSteeringState, stepSteering } from "../mechanics/steeringSimulation.js";
import { createSuspensionState, stepSuspension } from "../mechanics/suspensionSimulation.js";
import { Vector3, Quaternion } from "three";
import { createAxleState, stepAxle } from "../mechanics/axleSimulation.js";
import { createTyreState, stepTyre, surfaceAt } from "../mechanics/tyreSimulation.js";
// Extends the Stage 3 controller; preserves its suspension, tyre, steering and brake code.
import { VehicleController } from "./VehicleController.js";
import { VEHICLE_CONFIG, WHEEL_IDS } from "./vehicleConfig.js";
import { createEngineState, stepEngine, engineTelemetry, omegaToRPM, rpmToOmega, engineHealth } from "../mechanics/engineSimulation.js";
import { createElectricalState, stepElectrical } from "../mechanics/electricalSimulation.js";
import { createIgnitionState, stepIgnition, ignitionHealth, ignitionTelemetry } from "../mechanics/ignitionSimulation.js";
import { createDrivetrainState, drivetrainHealth, stepDrivetrain } from "../mechanics/drivetrainSimulation.js";
const { engine, wheels } = VEHICLE_CONFIG;
import { createTransmissionState, stepTransmission } from "../mechanics/transmissionSimulation.js";
import useSettingsStore from "../store/useSettingsStore.js";
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export class EngineVehicleController extends VehicleController {
  constructor(world, rapier, body) {
    super(world, rapier, body);
    this.engineState = createEngineState(engine);
    this.coolingState = createCoolingState();
    this.lubricationState = createLubricationState();
    this.fuelState = createFuelState();
    this.damageState = createDamageState();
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
    this.drivetrainState = createDrivetrainState();
    this.tyreStates = WHEEL_IDS.map(() => createTyreState());
    this.axleStates = WHEEL_IDS.map(() => createAxleState());
    this.axleImpulse = new Vector3();
    this.suspensionStates = WHEEL_IDS.map(() => createSuspensionState());
    this.suspensionImpulse = new Vector3();
    this.steeringState = createSteeringState();
    this.brakeStates = WHEEL_IDS.map(() => createBrakeState());
    this.hydraulicData = null;
    this.seizureAngles = [0,0,0,0];
    this.tyreVectors = { forward: new Vector3(), side: new Vector3(), velocity: new Vector3(), rotation: new Quaternion() };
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
    if (this.engineResetEpochs && ["drivetrain", "all"].some(key => (epochs[key] ?? 0) !== (this.engineResetEpochs[key] ?? 0))) this.drivetrainState = createDrivetrainState();
    if (this.engineResetEpochs) WHEEL_IDS.forEach((id,i) => {
      if (["all", "tyres", `tyres:${id}`].some(key => (epochs[key] ?? 0) !== (this.engineResetEpochs[key] ?? 0))) this.tyreStates[i] = createTyreState(storeState.mechanics.tyres[id].tread);
    });
    if (this.engineResetEpochs) WHEEL_IDS.forEach((id,i) => {
      if (["all", "axles", `axles:${id}`].some(key => (epochs[key] ?? 0) !== (this.engineResetEpochs[key] ?? 0))) this.axleStates[i] = createAxleState(storeState.mechanics.axles[id].bearingCondition);
    });
    if (this.engineResetEpochs) WHEEL_IDS.forEach((id,i) => {
      if (["all", "suspension", `suspension:${id}`].some(key => (epochs[key] ?? 0) !== (this.engineResetEpochs[key] ?? 0))) this.suspensionStates[i] = createSuspensionState();
    });
    if (this.engineResetEpochs && ["steering", "all"].some(key => (epochs[key] ?? 0) !== (this.engineResetEpochs[key] ?? 0))) this.steeringState = createSteeringState();
    if (this.engineResetEpochs) WHEEL_IDS.forEach((id,i) => {
      if (["all", "brakes", `brakes:${id}`].some(key => (epochs[key] ?? 0) !== (this.engineResetEpochs[key] ?? 0))) this.brakeStates[i] = createBrakeState();
    });
    if (this.engineResetEpochs && ["cooling", "all"].some(key => (epochs[key] ?? 0) !== (this.engineResetEpochs[key] ?? 0))) this.coolingState = createCoolingState();
    if (this.engineResetEpochs && ["lubrication", "all"].some(key => (epochs[key] ?? 0) !== (this.engineResetEpochs[key] ?? 0))) this.lubricationState = createLubricationState();
    if (this.engineResetEpochs && ["fuel", "all"].some(key => (epochs[key] ?? 0) !== (this.engineResetEpochs[key] ?? 0))) this.fuelState = createFuelState();
    if (this.engineResetEpochs && ["all","engine"].some(key => (epochs[key] ?? 0) !== (this.engineResetEpochs[key] ?? 0))) this.damageState.engine = 0;
    if (this.engineResetEpochs && ["all","cooling"].some(key => (epochs[key] ?? 0) !== (this.engineResetEpochs[key] ?? 0))) this.damageState.cooling = 0;
    this.ignitionSettings = storeState.mechanics.ignition;
    this.engineResetEpochs = epochs;
  }
  calculateDriveForce() { return 0; } // Base controller supplies steering and service brakes only.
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
  updateTyres(mechanics, dt, scale) {
    const v = this.controller, q = this.body.rotation(), vectors = this.tyreVectors;
    vectors.rotation.set(q.x,q.y,q.z,q.w);
    WHEEL_IDS.forEach((id,i) => {
      const contact = v.wheelIsInContact(i), point = contact ? v.wheelContactPoint(i) : null;
      const velocity = point && this.body.velocityAtPoint ? this.body.velocityAtPoint(point) : this.body.linvel();
      vectors.velocity.set(velocity.x,velocity.y,velocity.z);
      const angle = v.wheelSteering(i) ?? 0;
      vectors.forward.set(-Math.sin(angle),0,-Math.cos(angle)).applyQuaternion(vectors.rotation);
      vectors.side.set(Math.cos(angle),0,-Math.sin(angle)).applyQuaternion(vectors.rotation);
      const longitudinalSpeed = vectors.velocity.dot(vectors.forward), lateralSpeed = vectors.velocity.dot(vectors.side);
      const oldRadius = this.tyreStates[i].data?.radius ?? wheels.radius;
      const spin = i < 2 ? this.drivetrainState.spin[i] : 0;
      const serviceBrake = (this.brakeStates[i].data?.force ?? 0) / Math.max(1, (this.tyreStates[i].data?.load ?? 3500) * (this.tyreStates[i].data?.grip ?? 1));
      const locked = Math.max(serviceBrake, i >= 2 && this.currentHandbrake ? 1 : 0, this.axleStates[i].data?.seizure ?? 0);
      const data = stepTyre(this.tyreStates[i], mechanics.tyres[id], { pressure: mechanics.tyres[id].initialPressure, surface: point ? surfaceAt(point.x,point.z) : "airborne", contact, load: contact ? Math.min(VEHICLE_CONFIG.physics.maxSuspensionForce,v.wheelSuspensionForce(i) ?? 0) : 0, longitudinalSpeed,lateralSpeed,wheelOmega: longitudinalSpeed/oldRadius*(1-Math.min(1,locked)**3)+spin, radius:wheels.radius,reference:wheels.pressure },dt,scale);
      v.setWheelRadius(i,data.radius);
      // Airborne wheels retain nominal grip for the next contact query.
      const grip = contact ? data.grip : 1;
      v.setWheelFrictionSlip(i,VEHICLE_CONFIG.physics.frictionSlip*grip);
      v.setWheelSideFrictionStiffness(i,VEHICLE_CONFIG.physics.sideFrictionStiffness*grip);
    });
  }
  updateAxles(mechanics, dt, preferences) {
    const v = this.controller;
    const rotation = this.body.rotation();
    WHEEL_IDS.forEach((id,i) => {
      const tyre = this.tyreStates[i].data;
      const spin = i < 2 ? this.drivetrainState.spin[i] : 0;
      const previousSeizure = this.axleStates[i].data?.seizure ?? 0;
      const omega = (tyre.longitudinalSpeed / tyre.radius + spin) * (1-previousSeizure);
      const data = stepAxle(this.axleStates[i], mechanics.axles[id], { omega, radius: tyre.radius, load: tyre.load, contact: tyre.contact }, dt, preferences.simulationSpeed, preferences.secondaryDamage);
      this.seizureAngles[i] = (this.seizureAngles[i] + (tyre.longitudinalSpeed / tyre.radius + spin)*data.seizure*dt) % (2*Math.PI);
      const point = tyre.contact ? v.wheelHardPoint(i) : null;
      if (point && data.vibration > 0) {
        this.axleImpulse.set(Math.sin(data.phase)*data.vibration*.35*dt, Math.cos(data.phase)*data.vibration*dt, 0).applyQuaternion(rotation);
        this.body.applyImpulseAtPoint(this.axleImpulse, point, true);
      }
    });
  }
  updateSuspension(mechanics, dt, preferences) {
    const v=this.controller, { suspension, physics }=VEHICLE_CONFIG;
    WHEEL_IDS.forEach((id,i)=>{
      const contact=v.wheelIsInContact(i);
      const data=stepSuspension(this.suspensionStates[i],mechanics.suspension[id],{contact,length:v.wheelSuspensionLength(i),load:Math.min(physics.maxSuspensionForce,v.wheelSuspensionForce(i)??0),restLength:suspension.restLength,travel:suspension.travel,stiffness:physics.suspensionStiffness,compression:physics.suspensionCompression,relaxation:physics.suspensionRelaxation},dt,preferences.simulationSpeed,preferences.secondaryDamage);
      v.setWheelSuspensionStiffness(i,data.stiffness);
      v.setWheelSuspensionCompression(i,data.compression);
      v.setWheelSuspensionRelaxation(i,data.rebound);
      v.setWheelMaxSuspensionTravel(i,data.stroke);
      const grip=v.wheelSideFrictionStiffness(i)??physics.sideFrictionStiffness;
      v.setWheelSideFrictionStiffness(i,grip*(.75+.25*data.bushingCondition));
      const point=contact?v.wheelHardPoint(i):null;
      if(point && data.bumpForce>0){
        this.suspensionImpulse.set(0,data.bumpForce*dt,0).applyQuaternion(this.body.rotation());
        this.body.applyImpulseAtPoint(this.suspensionImpulse,point,true);
      }
    });
  }
  applyWheelControls(input, mechanics, dt) {
    const preferences = useSettingsStore.getState();
    const mode = preferences.transmissionMode;
    this.currentHandbrake = input.handbrake;
    this.updateTyres(mechanics, dt, preferences.simulationSpeed);
    this.updateSuspension(mechanics, dt, preferences);
    this.updateAxles(mechanics, dt, preferences);
    const electrical = this.electrical;
    electrical.ignition = input.ignitionOn;
    electrical.headlights = input.headlights;
    electrical.accessories = input.accessories;
    const safeToStart = mode === "manual" ? (this.gearState.gear === 0 || input.clutch) : Math.abs(this.signedSpeed) < 0.5;
    const charge = this.runtime.state.levels.batteryCharge;
    const fuel = stepFuel(this.fuelState, mechanics.fuel, { level:this.runtime.state.levels.fuel, ignition:electrical.ignition, running:this.engineState.running, throttle:this.throttle, rpm:omegaToRPM(this.engineState.omega), torque:this.engineState.combustionTorque, capacity:VEHICLE_CONFIG.fluids.fuel },dt,preferences.simulationSpeed);
    this.runtime.state.levels.fuel = fuel.level;
    this.fuelAvailable = fuel.available;
    const intake = intakeEffects(mechanics.intake,this.throttle,omegaToRPM(this.engineState.omega));
    this.intakeData = intake;
    const power = stepElectrical(electrical, mechanics.battery, charge, {
      running: this.engineState.running, rpm: omegaToRPM(this.engineState.omega), startHeld: input.startHeld && !this.lubricationState.seized, safeToStart,
      canFire: !this.lubricationState.seized && this.coolingState.temperature < 195 && this.fuelAvailable && (1-Math.max(this.coolingState.damage,this.lubricationState.damage,this.damageState.engine)) * thermalTorqueFactor(this.coolingState.temperature) * engineHealth(mechanics.engine) * mechanics.engine.torqueMultiplier * ignitionHealth(mechanics.ignition) * fuel.delivery * intake.torqueFactor >= 0.22,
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
    const path = drivetrainHealth(mechanics.drivetrain);
    const axleCapacity = Math.min(1 - mechanics.axles.FL.axleDamage, 1 - mechanics.axles.FR.axleDamage);
    const engagement = result.engagement * path * clamp(axleCapacity, 0, 1);
    const drivenRadius = (this.tyreStates[0].data.radius + this.tyreStates[1].data.radius) / 2;
    const rollingOmega = this.signedSpeed / drivenRadius;
    const spinOmega = this.drivetrainState.spin.reduce((sum, value) => sum + value, 0) / 2;
    const shaftOmega = Math.abs(rollingOmega + spinOmega) * Math.abs(ratio);
    const shaftRPM = omegaToRPM(shaftOmega);
    this.transmissionData = { mode, gear: this.gear, targetGear: this.gearState.targetGear, shifting: this.gearState.shifting, remaining: this.gearState.remaining, rejected: this.gearState.rejected, ratio, engagement, slipRPM: Math.abs(engineRPM - shaftRPM), shaftRPM, efficiency, fluid: this.transmissionFluid };
    this.ignitionSettings = mechanics.ignition;
    const ignitionFactor = stepIgnition(this.ignitionState, mechanics.ignition, engineRPM, this.engineState.running && this.electricalSupply && this.fuelAvailable && !this.engineState.limiter, dt);
    const thermal = stepCooling(this.coolingState, {...mechanics.cooling,radiatorEfficiency:mechanics.cooling.radiatorEfficiency*(1-this.damageState.cooling)}, { coolant: this.runtime.state.levels.coolant, rpm: engineRPM, speed, running: this.engineState.running, combustionTorque: this.engineState.combustionTorque, electricalSupply: this.electricalSupply }, dt, preferences.simulationSpeed, preferences.secondaryDamage);
    const lubrication = stepLubrication(this.lubricationState, mechanics.lubrication, { oil:this.runtime.state.levels.oil, rpm:engineRPM, rotating:this.engineState.omega>0, running:this.engineState.running, engineTemperature:thermal.temperature }, dt, preferences.simulationSpeed, preferences.secondaryDamage);
    const damage = stepDamage(this.damageState,{temperature:thermal.temperature,oilTemperature:lubrication.temperature,mixture:intake.mixture,running:this.engineState.running},dt,preferences.simulationSpeed,preferences.secondaryDamage);
    if (thermal.shutdown || lubrication.seized) this.engineState.running = false;
    const hotEngine = { ...mechanics.engine, damage: Math.max(mechanics.engine.damage, thermal.damage, lubrication.damage, damage.engine), torqueMultiplier: mechanics.engine.torqueMultiplier * thermal.torqueFactor * fuel.delivery * intake.torqueFactor * (1-.12*intake.roughness*(1+Math.sin(engineRPM*.01+this.runtime.state.elapsed*17))/2) };
    stepEngine(this.engineState, engine, hotEngine, {
      ignitionFactor, extraFrictionTorque: lubrication.frictionTorque,
      throttle: throttleMatches || gear === 0 ? Math.abs(demand) : 0,
      shaftOmega, engagement: electrical.cranking ? 0 : engagement, fuelAvailable: this.fuelAvailable, externalIgnition: true, electricalSupply: this.electricalSupply,
    }, dt);
    if (lubrication.seized) {
      this.engineState.running = false;
      this.engineState.omega = 0;
      this.engineState.clutchTorque = 0;
      this.engineState.stalledReason = "Engine seized: oil starvation";
    } else if (electrical.cranking && !this.engineState.running) this.engineState.omega = rpmToOmega(electrical.crankRPM);
    const torque = this.engineState.clutchTorque;
    const driveAllowed = connected && throttleMatches && this.brake < 0.05 && !(gear < 0 && speed >= VEHICLE_CONFIG.physics.maxReverseSpeed);
    const axleTorque = driveAllowed ? Math.max(0, torque) * ratio * efficiency : 0;
    // Previous raycast step gives contact, load and lateral impulse estimates.
    const contacts = [0, 1].map(i => ({
      contact: this.controller.wheelIsInContact(i),
      load: Math.min(VEHICLE_CONFIG.physics.maxSuspensionForce, this.controller.wheelSuspensionForce(i) ?? 0),
      grip: this.controller.wheelFrictionSlip(i) ?? 0,
      lateralForce: (this.controller.wheelSideImpulse(i) ?? 0) / dt,
      condition: 1 - mechanics.axles[WHEEL_IDS[i]].axleDamage,
      roadSpeed: this.tyreStates[i].data.longitudinalSpeed,
      radius: this.tyreStates[i].data.radius,
    }));
    const data = stepDrivetrain(this.drivetrainState, mechanics.drivetrain, { wheels: contacts, radius: drivenRadius, axleTorque, roadSpeed: this.signedSpeed, steering: this.steering }, dt);
    this.driveForce = data.wheels.reduce((sum,w,i)=>sum+w.torque/this.tyreStates[i].data.radius,0);
    this.engineBrakeForce = connected && speed > 0.6 ? Math.max(0, -torque) * Math.abs(ratio) * efficiency * path / drivenRadius : 0;
    // The base controller adds nominal rolling resistance and an old pressure penalty.
    // Pass nominal pressure only to its brake calculation; the live tyre model owns grip.
    const nominalTyres = Object.fromEntries(WHEEL_IDS.map(id => [id,{...mechanics.tyres[id],initialPressure:wheels.pressure}]));
    // The new axle model owns bearing drag; neutralise the legacy bearing penalty.
    const nominalAxles = Object.fromEntries(WHEEL_IDS.map(id => [id,{...mechanics.axles[id],bearingCondition:1}]));
    const neutralBrakes = Object.fromEntries(WHEEL_IDS.map(id => [id,{...mechanics.brakes[id],efficiency:0,caliperSeizure:0}]));
    super.applyWheelControls({...input,handbrake:false}, {...mechanics,tyres:nominalTyres,axles:nominalAxles,brakes:neutralBrakes}, dt);
    const pressure = hydraulicPressure(mechanics.hydraulics,this.brake,this.engineState.running);
    this.hydraulicData = { pressure, fluid: mechanics.hydraulics.initialBrakeFluid, pedal: this.brake, boosted: this.engineState.running };
    WHEEL_IDS.forEach((id,i) => {
      const tyre=this.tyreStates[i].data, front=i<2;
      const maxForce=VEHICLE_CONFIG.physics.maxBrakeForce*(front ? VEHICLE_CONFIG.brakes.frontBias : 1-VEHICLE_CONFIG.brakes.frontBias)/2;
      const brake=stepBrake(this.brakeStates[i],mechanics.brakes[id],{pressure,maxForce,handbrakeForce:!front && input.handbrake ? VEHICLE_CONFIG.physics.maxHandbrakeForce/2 : 0,speed:tyre.longitudinalSpeed,contact:tyre.contact,traction:tyre.load*tyre.grip},dt,preferences.simulationSpeed,preferences.secondaryDamage);
      this.controller.setWheelBrake(i,(this.controller.wheelBrake(i) ?? 0)+brake.force*dt);
    });
    const left = this.controller.wheelSteering(0) ?? 0, right = this.controller.wheelSteering(1) ?? 0;
    const steering = stepSteering(this.steeringState, mechanics.steering, { target:(left+right)/2,left,right,speed:this.signedSpeed },dt,preferences.simulationSpeed,preferences.secondaryDamage);
    this.controller.setWheelSteering(0,steering.left);
    this.controller.setWheelSteering(1,steering.right);
    for (let i=0;i<4;i++) {
      const tyre = this.tyreStates[i].data;
      const nominal = this.body.mass()*9.81*VEHICLE_CONFIG.physics.rollingResistance/4;
      const extra = tyre.contact ? Math.max(0,tyre.load*tyre.rollingCoefficient-nominal) : 0;
      this.controller.setWheelBrake(i,(this.controller.wheelBrake(i) ?? 0)+(extra+this.axleStates[i].data.drag)*dt);
    }
    for (let i = 0; i < 2; i++) {
      const baseline = this.controller.wheelBrake(i) ?? 0;
      const resistance = baseline + data.drag * dt / 2;
      const force = data.wheels[i].torque / this.tyreStates[i].data.radius;
      if (driveAllowed && force !== 0 && !input.handbrake) {
        const net = Math.abs(force) - resistance / dt;
        this.controller.setWheelEngineForce(i, Math.sign(force) * Math.max(0, net));
        this.controller.setWheelBrake(i, Math.max(0, -net) * dt);
      } else {
        this.controller.setWheelEngineForce(i, 0);
        const engineBrake = Math.min(this.engineBrakeForce / 2, data.wheels[i].capacity / this.tyreStates[i].data.radius);
        this.controller.setWheelBrake(i, resistance + engineBrake * dt);
      }
    }
  }

  getTelemetry() {
    const base = super.getTelemetry();
    const engineValues = engineTelemetry(this.engineState);
    return { ...base, ...engineValues, engineTemperature: this.coolingState.temperature, damageData: this.damageState.data, intakeData: this.intakeData ?? null, fuelData: this.fuelState.data, coolingData: this.coolingState.data, lubricationData: this.lubricationState.data, oilPressure: this.lubricationState.pressure, brakeData: this.brakeStates.map(s=>s.data ? {...s.data} : null), hydraulicData: this.hydraulicData, steeringData: this.steeringState.data ? {...this.steeringState.data} : null, suspensionData: this.suspensionStates.map(s=>s.data ? {...s.data} : null), axleData: this.axleStates.map(s=>s.data ? {...s.data} : null), tyreData: this.tyreStates.map(t=>t.data ? {...t.data} : null), batteryVoltage: this.electrical.voltage, electricalData: { ...this.electrical }, ignitionData: this.ignitionSettings ? ignitionTelemetry(this.ignitionState, this.ignitionSettings) : null, gear: this.gear, drivetrainData: this.drivetrainState.data, transmissionData: this.transmissionData, engineData: { ...engineValues.engineData, driveForce: this.driveForce, engineBrakeForce: this.engineBrakeForce }, warnings: [...(this.intakeData?.torqueFactor < .5 ? [{id:"airflow",label:"Restricted airflow or mixture fault"}] : []), ...(this.fuelState.data?.lowPressure ? [{id:"fuel-pressure",label:"Low fuel pressure"}] : []), ...(this.lubricationState.seized ? [{id:"oil-seizure",label:"Engine seized: reset lubrication to restore"}] : this.lubricationState.data?.lowPressure ? [{id:"oil-pressure",label:"Low engine oil pressure"}] : []), ...(this.lubricationState.data?.overheated ? [{id:"oil-hot",label:"Engine oil overheating"}] : []), ...(this.coolingState.temperature >= 110 ? [{id:"engine-hot",label:this.coolingState.temperature >= 195 ? "Engine thermal shutdown" : "Engine overheating"}] : []), ...this.brakeStates.flatMap((s,i)=>s.data?.temperature > 350 ? [{id:`brake-hot-${i}`,label:`${WHEEL_IDS[i]} brake overheating`}] : s.data?.pad < .15 ? [{id:`brake-pad-${i}`,label:`${WHEEL_IDS[i]} brake pads worn`}] : []), ...(this.hydraulicData?.fluid < .2 ? [{id:"hydraulic-low",label:"Brake hydraulic fluid critically low"}] : []), ...(this.steeringState.data?.health < .3 ? [{id:"steering-rack",label:"Severe steering rack wear"}] : []), ...this.suspensionStates.flatMap((s,i)=>s.data?.temperature > 110 ? [{id:`damper-hot-${i}`,label:`${WHEEL_IDS[i]} damper overheating`}] : []), ...this.axleStates.flatMap((s,i)=>s.data?.seizure > .5 ? [{id:`bearing-seizure-${i}`,label:`${WHEEL_IDS[i]} bearing seizure`}] : s.data?.temperature > 100 ? [{id:`bearing-hot-${i}`,label:`${WHEEL_IDS[i]} bearing overheating`}] : []), ...(this.drivetrainState.data?.limited ? [{ id: "traction-limit", label: "Driven wheel traction limited" }] : []), ...(this.engineState.running && this.ignitionSettings && ignitionHealth(this.ignitionSettings) < 0.85 ? [{ id: "ignition-fault", label: "Reduced ignition efficiency / possible misfires" }] : []), ...(this.engineState.stalledReason ? [{ id: "engine-stall", label: this.engineState.stalledReason }] : []), ...(this.electricalFailure ? [{ id: "electrical-failure", label: "Engine stopped: electrical supply lost" }] : []), ...(this.engineState.running && this.electrical.batteryCurrent < -1 ? [{ id: "charging-fault", label: "Battery discharging while engine runs" }] : [])] };
  }
  reset() {
    super.reset();
    this.steeringState.rack=0;
    this.steeringState.data=null;
    this.seizureAngles.fill(0);
    this.suspensionStates.forEach(s=>{s.previousLength=null; s.data=null;});
    this.drivetrainState = createDrivetrainState();
    // Position reset is not a repair or an engine restart.
    this.gearState = createTransmissionState();
    this.transmissionData = null;
    this.driveForce = 0;
    this.engineBrakeForce = 0;
  }
}
