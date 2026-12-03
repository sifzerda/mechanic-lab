// src/vehicle/vehicleDynamics.js

import { MathUtils, Vector3 } from "three";
import { VEHICLE_CONFIG } from "./vehicleConfig";
import { DYNAMICS_CONFIG, CHASSIS_DEFAULTS } from "./dynamicsConfig";

const { chassis, suspension } = VEHICLE_CONFIG;

export function calculateAckermann(angle, strength = 1) {
  if (Math.abs(angle) < 0.00001) {
    return { left: 0, right: 0 };
  }

  const direction = Math.sign(angle);
  const absoluteAngle = Math.abs(angle);
  const halfTrack = chassis.trackWidth / 2;

  const radius = chassis.wheelbase / Math.tan(absoluteAngle);

  const inner = Math.atan2(
    chassis.wheelbase,
    Math.max(0.01, radius - halfTrack)
  );

  const outer = Math.atan2(
    chassis.wheelbase,
    radius + halfTrack
  );

  const innerAngle = MathUtils.lerp(absoluteAngle, inner, strength);
  const outerAngle = MathUtils.lerp(absoluteAngle, outer, strength);

  return direction > 0
    ? { left: innerAngle, right: outerAngle }
    : { left: -outerAngle, right: -innerAngle };
}

export function calculateMassProperties(settings = CHASSIS_DEFAULTS) {
  const mass = chassis.mass * settings.massMultiplier;

  const centerOfMass = {
    x: 0,
    y: settings.centerOfMassHeight,
    z: (0.5 - settings.frontWeightBias) * chassis.wheelbase,
  };

  const { width, height, length } = chassis;
  const scale = DYNAMICS_CONFIG.mass.inertiaScale;

  const inertia = {
    x: mass / 12 * (height ** 2 + length ** 2) * scale.x,
    y: mass / 12 * (width ** 2 + length ** 2) * scale.y,
    z: mass / 12 * (width ** 2 + height ** 2) * scale.z,
  };

  return { mass, centerOfMass, inertia };
}

export function applyMassProperties(body, settings) {
  const { mass, centerOfMass, inertia } = calculateMassProperties(settings);

  body.setAdditionalMassProperties(
    mass,
    centerOfMass,
    inertia,
    { x: 0, y: 0, z: 0, w: 1 },
    true
  );

  body.recomputeMassPropertiesFromColliders();
}

export class AntiRollSystem {
  constructor() {
    this.impulse = new Vector3();
  }

  applyAxle(body, controller, left, right, stiffness, dt) {
    if (stiffness <= 0) return;

    const leftContact = controller.wheelIsInContact(left);
    const rightContact = controller.wheelIsInContact(right);

    if (!leftContact || !rightContact) return;

    const leftLength = controller.wheelSuspensionLength(left);
    const rightLength = controller.wheelSuspensionLength(right);

    if (leftLength == null || rightLength == null) return;

    const difference = rightLength - leftLength;

    const limit = Math.min(
      DYNAMICS_CONFIG.antiRoll.maximumForce,
      controller.wheelSuspensionForce(left) ?? 0,
      controller.wheelSuspensionForce(right) ?? 0
    );

    const force = MathUtils.clamp(difference * stiffness, -limit, limit);

    if (Math.abs(force) < 0.01) return;

    const leftPoint = controller.wheelHardPoint(left);
    const rightPoint = controller.wheelHardPoint(right);

    if (!leftPoint || !rightPoint) return;

    const rotation = body.rotation();

    this.impulse.set(0, force * dt, 0).applyQuaternion(rotation);

    body.applyImpulseAtPoint(this.impulse, leftPoint, true);

    this.impulse.negate();

    body.applyImpulseAtPoint(this.impulse, rightPoint, true);
  }

  update(body, controller, settings, dt) {
    const { frontStiffness, rearStiffness } = DYNAMICS_CONFIG.antiRoll;

    this.applyAxle(
      body, controller, 0, 1,
      frontStiffness * settings.frontAntiRoll, dt
    );

    this.applyAxle(
      body, controller, 2, 3,
      rearStiffness * settings.rearAntiRoll, dt
    );
  }
}

export function getWheelTelemetry(controller, dt) {
  return Array.from({ length: 4 }, (_, index) => {
    const contact = controller.wheelIsInContact(index);
    const length = controller.wheelSuspensionLength(index) ?? suspension.restLength;

    return {
      contact,
      suspensionLength: length,
      compression: suspension.restLength - length,

      load: contact
        ? Math.min(
            controller.wheelSuspensionForce(index) ?? 0,
            VEHICLE_CONFIG.physics.maxSuspensionForce
          )
        : 0,

      longitudinalForce: contact
        ? (controller.wheelForwardImpulse(index) ?? 0) / dt
        : 0,

      lateralForce: contact
        ? (controller.wheelSideImpulse(index) ?? 0) / dt
        : 0,

      steering: MathUtils.radToDeg(controller.wheelSteering(index) ?? 0),
    };
  });
}