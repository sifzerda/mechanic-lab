// __tests__/vehicleDynamics.test.js

import { describe, it, expect } from "vitest";
import { calculateAckermann, calculateMassProperties } from "../src/vehicle/vehicleDynamics";
import { CHASSIS_DEFAULTS } from "../src/vehicle/dynamicsConfig";

const radians = (degrees) => degrees * Math.PI / 180;

describe("Ackermann steering", () => {
  it("returns straight wheels without steering input", () => {
    const result = calculateAckermann(0);

    expect(result.left).toBe(0);
    expect(result.right).toBe(0);
  });

  it("uses a greater inside wheel angle when turning left", () => {
    const result = calculateAckermann(radians(30));

    expect(result.left).toBeGreaterThan(result.right);
  });

  it("uses a greater inside wheel angle when turning right", () => {
    const result = calculateAckermann(radians(-30));

    expect(Math.abs(result.right)).toBeGreaterThan(Math.abs(result.left));
  });

  it("supports parallel steering when Ackermann is disabled", () => {
    const angle = radians(25);
    const result = calculateAckermann(angle, 0);

    expect(result.left).toBeCloseTo(angle);
    expect(result.right).toBeCloseTo(angle);
  });

  it("produces symmetric left and right turning geometry", () => {
    const left = calculateAckermann(radians(30));
    const right = calculateAckermann(radians(-30));

    expect(left.left).toBeCloseTo(-right.right);
    expect(left.right).toBeCloseTo(-right.left);
  });
});

describe("Vehicle mass properties", () => {
  it("uses a default vehicle mass of 1400 kg", () => {
    const result = calculateMassProperties(CHASSIS_DEFAULTS);

    expect(result.mass).toBe(1400);
  });

  it("changes mass with the mass multiplier", () => {
    const result = calculateMassProperties({
      ...CHASSIS_DEFAULTS,
      massMultiplier: 2,
    });

    expect(result.mass).toBe(2800);
  });

  it("moves the centre of mass forward with front weight bias", () => {
    const result = calculateMassProperties({
      ...CHASSIS_DEFAULTS,
      frontWeightBias: 0.7,
    });

    expect(result.centerOfMass.z).toBeLessThan(0);
  });

  it("centres the mass with equal weight distribution", () => {
    const result = calculateMassProperties({
      ...CHASSIS_DEFAULTS,
      frontWeightBias: 0.5,
    });

    expect(result.centerOfMass.z).toBe(0);
  });

  it("supports changing the centre of mass height", () => {
    const result = calculateMassProperties({
      ...CHASSIS_DEFAULTS,
      centerOfMassHeight: 0.3,
    });

    expect(result.centerOfMass.y).toBe(0.3);
  });

  it("produces positive moments of inertia", () => {
    const result = calculateMassProperties(CHASSIS_DEFAULTS);

    expect(result.inertia.x).toBeGreaterThan(0);
    expect(result.inertia.y).toBeGreaterThan(0);
    expect(result.inertia.z).toBeGreaterThan(0);
  });
});