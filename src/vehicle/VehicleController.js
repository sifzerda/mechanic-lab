// src/vehicle/VehicleController.js
import { Vector3, Quaternion, MathUtils } from "three";
import { VEHICLE_CONFIG, WHEEL_IDS, WHEEL_POSITIONS } from "./vehicleConfig";
import { DYNAMICS_CONFIG, CHASSIS_DEFAULTS } from "./dynamicsConfig";

import {
  calculateAckermann,
  applyMassProperties,
  AntiRollSystem,
  getWheelTelemetry,
} from "./vehicleDynamics";

const { chassis, engine, wheels, suspension, physics, brakes } = VEHICLE_CONFIG;
const { steering, controls } = DYNAMICS_CONFIG;

export class VehicleController {
  constructor(world, rapier, body) {
    this.world = world;
    this.rapier = rapier;
    this.body = body;

    this.forward = new Vector3();
    this.velocity = new Vector3();
    this.rotation = new Quaternion();
    this.drag = new Vector3();

    this.antiRoll = new AntiRollSystem();

    this.previousMechanics = null;
    this.previousChassis = null;

    this.resetControls();

    applyMassProperties(body, CHASSIS_DEFAULTS);

    this.controller = this.createController();
  }

  resetControls() {
    this.steering = 0;
    this.throttle = 0;
    this.brake = 0;
    this.speed = 0;
    this.signedSpeed = 0;
    this.gear = 0;
    this.rpm = engine.idleRPM;
  }

  createController() {
    const controller = this.world.createVehicleController(this.body);

    controller.indexUpAxis = 1;
    controller.setIndexForwardAxis = 2;

    WHEEL_POSITIONS.forEach(([x, y, z], index) => {
      controller.addWheel(
        { x, y, z },
        { x: 0, y: -1, z: 0 },
        { x: 1, y: 0, z: 0 },
        suspension.restLength,
        wheels.radius
      );

      controller.setWheelSuspensionStiffness(index, physics.suspensionStiffness);
      controller.setWheelSuspensionCompression(index, physics.suspensionCompression);
      controller.setWheelSuspensionRelaxation(index, physics.suspensionRelaxation);
      controller.setWheelMaxSuspensionForce(index, physics.maxSuspensionForce);
      controller.setWheelMaxSuspensionTravel(index, suspension.travel);

      controller.setWheelFrictionSlip(index, physics.frictionSlip);
      controller.setWheelSideFrictionStiffness(index, physics.sideFrictionStiffness);

      controller.setWheelEngineForce(index, 0);
      controller.setWheelBrake(index, 0);
      controller.setWheelSteering(index, 0);
    });

    return controller;
  }

  readMotion() {
    const velocity = this.body.linvel();
    const rotation = this.body.rotation();

    this.velocity.set(velocity.x, velocity.y, velocity.z);
    this.rotation.set(rotation.x, rotation.y, rotation.z, rotation.w);

    this.forward.set(0, 0, -1).applyQuaternion(this.rotation);

    this.signedSpeed = this.velocity.dot(this.forward);
    this.speed = Math.hypot(this.velocity.x, this.velocity.z);
  }

  updateMechanicalSettings(mechanics) {
    if (this.previousMechanics === mechanics) return;

    const controller = this.controller;

    if (this.previousChassis !== mechanics.chassis) {
      applyMassProperties(this.body, mechanics.chassis ?? CHASSIS_DEFAULTS);

      this.previousChassis = mechanics.chassis;
    }

    WHEEL_IDS.forEach((id, index) => {
      const tyre = mechanics.tyres[id];
      const spring = mechanics.suspension[id];

      const stiffness =
        physics.suspensionStiffness *
        spring.stiffnessMultiplier *
        (1 - spring.springDamage);

      const pressureRatio = tyre.initialPressure / wheels.pressure;

      const pressureGrip = MathUtils.clamp(
        1 - Math.abs(1 - pressureRatio) * 0.65,
        0.15,
        1
      );

      const treadGrip = MathUtils.lerp(0.7, 1, tyre.tread);
      const grip = tyre.gripMultiplier * pressureGrip * treadGrip;

      controller.setWheelSuspensionStiffness(index, Math.max(0, stiffness));

      controller.setWheelSuspensionCompression(
        index, physics.suspensionCompression * spring.dampingMultiplier
      );

      controller.setWheelSuspensionRelaxation(
        index, physics.suspensionRelaxation * spring.dampingMultiplier
      );

      controller.setWheelMaxSuspensionTravel(
        index, Math.min(
          suspension.restLength,
          suspension.travel * spring.travelMultiplier
        )
      );

      controller.setWheelFrictionSlip(index, physics.frictionSlip * grip);
      controller.setWheelSideFrictionStiffness(index, physics.sideFrictionStiffness * grip);
    });

    this.previousMechanics = mechanics;
  }

  updateSteering(input, mechanics, dt) {
    const direction = Number(input.left) - Number(input.right);

    const speedRatio = MathUtils.clamp(
      this.speed / steering.speedSensitivity, 0, 1
    );

    const speedFactor = MathUtils.lerp(
      1, steering.minimumHighSpeedAngle, speedRatio
    );

    const assistance = MathUtils.lerp(
      0.35, 1, mechanics.steering.assistance
    );

    const target = direction *
      MathUtils.degToRad(mechanics.steering.maxAngle) *
      speedFactor;

    const response = direction === 0
      ? steering.returnResponse
      : steering.response * assistance;

    this.steering = MathUtils.damp(this.steering, target, response, dt);

    if (Math.abs(this.steering) < 0.0001) this.steering = 0;
  }

  updatePedals(input, dt) {
    let throttleTarget = 0;
    let brakeTarget = 0;

    const threshold = controls.directionChangeSpeed;

    if (input.forward && input.backward) {
      brakeTarget = 1;
    } else if (input.forward) {
      if (this.signedSpeed < -threshold) {
        brakeTarget = 1;
      } else {
        throttleTarget = 1;
      }
    } else if (input.backward) {
      if (this.signedSpeed > threshold) {
        brakeTarget = 1;
      } else {
        throttleTarget = -1;
      }
    }

    if (input.handbrake) throttleTarget = 0;

    this.brake = MathUtils.damp(
      this.brake,
      brakeTarget,
      brakeTarget > this.brake ? controls.brakeResponse : controls.brakeRelease,
      dt
    );

    if (this.brake < 0.001) this.brake = 0;

    if (brakeTarget > 0 || input.handbrake) {
      this.throttle = 0;
    } else {
      if (this.throttle * throttleTarget < 0) this.throttle = 0;

      this.throttle = MathUtils.damp(
        this.throttle,
        throttleTarget,
        throttleTarget === 0
          ? controls.throttleRelease
          : controls.throttleResponse,
        dt
      );
    }

    if (Math.abs(this.throttle) < 0.001) this.throttle = 0;
  }

  calculateDriveForce(mechanics) {
    const reversing = this.throttle < 0;

    const maxSpeed = reversing
      ? physics.maxReverseSpeed
      : physics.maxForwardSpeed;

    const maxForce = reversing
      ? physics.maxReverseForce
      : physics.maxDriveForce;

    const ratio = MathUtils.clamp(
      Math.abs(this.signedSpeed) / maxSpeed, 0, 1
    );

    const powerFactor = 1 - ratio ** 2;

    const friction = MathUtils.clamp(
      1 - (mechanics.engine.frictionMultiplier - 1) * 0.5,
      0, 1.25
    );

    const efficiency =
      mechanics.engine.torqueMultiplier *
      mechanics.engine.compression *
      (1 - mechanics.engine.damage) *
      friction *
      mechanics.transmission.clutchEfficiency *
      mechanics.transmission.efficiency *
      mechanics.drivetrain.differentialEfficiency *
      mechanics.drivetrain.driveshaftCondition;

    return this.throttle * maxForce * powerFactor * efficiency;
  }

  applyWheelControls(input, mechanics, dt) {
    const controller = this.controller;
    const driveForce = this.calculateDriveForce(mechanics);

    const steeringAngles = calculateAckermann(
      this.steering,
      mechanics.chassis?.ackermann ?? 1
    );

    const hydraulicEfficiency =
      mechanics.hydraulics.brakePressure *
      mechanics.hydraulics.initialBrakeFluid;

    WHEEL_IDS.forEach((id, index) => {
      const front = index < 2;
      const brakeSettings = mechanics.brakes[id];
      const axle = mechanics.axles[id];
      const tyre = mechanics.tyres[id];

      const brakeBias = front
        ? brakes.frontBias
        : 1 - brakes.frontBias;

      let wheelForce = front ? driveForce / 2 : 0;

      wheelForce *= 1 - axle.axleDamage;

      const serviceBrake =
        this.brake *
        physics.maxBrakeForce *
        brakeBias / 2 *
        brakeSettings.efficiency *
        brakeSettings.padCondition *
        hydraulicEfficiency;

      const handbrake = !front && input.handbrake
        ? physics.maxHandbrakeForce / 2
        : 0;

      const seizedBrake = brakeSettings.caliperSeizure * 5000;
      const bearingDrag = (1 - axle.bearingCondition) * 500;

      const underinflation = Math.max(
        0, 1 - tyre.initialPressure / wheels.pressure
      );

      const tyreDrag = underinflation * 350;

      const rollingResistance =
        this.body.mass() * 9.81 * physics.rollingResistance / 4;

      const resistance =
        rollingResistance + bearingDrag + tyreDrag + seizedBrake;

      let brakeForce = serviceBrake + handbrake;

      if (brakeForce > 1) {
        wheelForce = 0;
        brakeForce += resistance;
      } else if (Math.abs(wheelForce) > resistance) {
        wheelForce = Math.sign(wheelForce) *
          (Math.abs(wheelForce) - resistance);

        brakeForce = 0;
      } else {
        brakeForce = Math.max(0, resistance - Math.abs(wheelForce));
        wheelForce = 0;
      }

      controller.setWheelEngineForce(index, wheelForce);
      controller.setWheelBrake(index, brakeForce * dt);

      const angle = index === 0
        ? steeringAngles.left
        : index === 1
          ? steeringAngles.right
          : 0;

      controller.setWheelSteering(index, angle);
    });
  }

  applyAerodynamicDrag(dt) {
    const speed = this.velocity.length();

    if (speed < 0.01) return;

    const force =
      0.5 *
      physics.airDensity *
      chassis.dragCoefficient *
      chassis.frontalArea *
      speed ** 2;

    this.drag.copy(this.velocity)
      .normalize()
      .multiplyScalar(-force * dt);

    this.body.applyImpulse(this.drag, false);
  }

  update(input, mechanics, dt) {
    this.readMotion();

    this.updateMechanicalSettings(mechanics);
    this.updateSteering(input, mechanics, dt);
    this.updatePedals(input, dt);
    this.applyWheelControls(input, mechanics, dt);
    this.applyAerodynamicDrag(dt);

    if (input.forward || input.backward || input.left || input.right) {
      this.body.wakeUp();
    }

    const flags =
      this.rapier.QueryFilterFlags.EXCLUDE_DYNAMIC |
      this.rapier.QueryFilterFlags.EXCLUDE_SENSORS;

    this.controller.updateVehicle(dt, flags);

    this.antiRoll.update(
      this.body,
      this.controller,
      mechanics.chassis ?? CHASSIS_DEFAULTS,
      dt
    );

    this.updateTemporaryEngine(dt);
  }

  updateTemporaryEngine(dt) {
    const speedKmh = this.speed * 3.6;

    if (this.signedSpeed < -0.35 || this.throttle < -0.05) {
      this.gear = -1;
    } else if (speedKmh < 1 && Math.abs(this.throttle) < 0.05) {
      this.gear = 0;
    } else if (speedKmh < 25) {
      this.gear = 1;
    } else if (speedKmh < 50) {
      this.gear = 2;
    } else if (speedKmh < 80) {
      this.gear = 3;
    } else if (speedKmh < 115) {
      this.gear = 4;
    } else {
      this.gear = 5;
    }

    const ratio = Math.abs(
      VEHICLE_CONFIG.transmission.ratios[this.gear]
    );

    const wheelRPM = this.speed / (2 * Math.PI * wheels.radius) * 60;

    const targetRPM = MathUtils.clamp(
      wheelRPM * ratio * VEHICLE_CONFIG.transmission.finalDrive +
      Math.abs(this.throttle) * 600,
      engine.idleRPM,
      engine.redlineRPM
    );

    this.rpm = MathUtils.damp(this.rpm, targetRPM, 8, dt);
  }

  getTelemetry() {
    this.readMotion();

    const wheelData = getWheelTelemetry(this.controller, physics.timeStep);

    const frontLoad = wheelData[0].load + wheelData[1].load;
    const rearLoad = wheelData[2].load + wheelData[3].load;
    const totalLoad = frontLoad + rearLoad;

    return {
      speed: this.speed,
      rpm: this.rpm,
      gear: this.gear,
      throttle: Math.abs(this.throttle),
      brake: this.brake,
      engineRunning: true,

      mass: this.body.mass(),

      frontLoadPercent: totalLoad > 0 ? frontLoad / totalLoad * 100 : 0,
      rearLoadPercent: totalLoad > 0 ? rearLoad / totalLoad * 100 : 0,

      wheelData,
    };
  }

  reset() {
    const [x, y, z] = physics.spawnPosition;

    this.body.setTranslation({ x, y, z }, true);
    this.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);

    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);

    this.body.resetForces(true);
    this.body.resetTorques(true);

    this.resetControls();

    this.world.removeVehicleController(this.controller);
    this.controller = this.createController();

    this.previousMechanics = null;
    this.previousChassis = null;
  }

  dispose() {
    this.world.removeVehicleController(this.controller);
  }
}