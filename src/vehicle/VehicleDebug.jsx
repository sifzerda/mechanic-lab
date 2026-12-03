// src/vehicle/VehicleDebug.jsx

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import {
  ArrowHelper, BufferGeometry, BufferAttribute,
  Line, LineBasicMaterial, Vector3,
} from "three";

import useSettingsStore from "../store/useSettingsStore";
import { VEHICLE_CONFIG, WHEEL_POSITIONS } from "./vehicleConfig";

const { radius } = VEHICLE_CONFIG.wheels;
const { restLength } = VEHICLE_CONFIG.suspension;

function WheelDebug({ index, controllerRef }) {
  const showRays = useSettingsStore((state) => state.showSuspensionRays);
  const showForces = useSettingsStore((state) => state.showForceVectors);

  const ray = useMemo(() => {
    const geometry = new BufferGeometry();

    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(6), 3)
    );

    const material = new LineBasicMaterial({
      color: "#22c55e",
      depthTest: false,
    });

    const line = new Line(geometry, material);
    line.frustumCulled = false;

    return line;
  }, []);

  const forceArrow = useMemo(() => new ArrowHelper(
    new Vector3(0, 1, 0),
    new Vector3(),
    1,
    "#38bdf8",
    0.15,
    0.08
  ), []);

  useFrame(() => {
    const vehicle = controllerRef.current?.controller;

    if (!vehicle) {
      ray.visible = false;
      forceArrow.visible = false;
      return;
    }

    const [x, y, z] = WHEEL_POSITIONS[index];

    const length = vehicle.wheelSuspensionLength(index) ?? restLength;
    const contact = vehicle.wheelIsInContact(index);
    const force = vehicle.wheelSuspensionForce(index) ?? 0;

    ray.visible = showRays;

    if (showRays) {
      const positions = ray.geometry.attributes.position;

      positions.setXYZ(0, x, y, z);
      positions.setXYZ(1, x, y - length - radius, z);
      positions.needsUpdate = true;

      ray.material.color.set(contact ? "#22c55e" : "#ef4444");
    }

    forceArrow.visible = showForces && contact && force > 0;

    if (forceArrow.visible) {
      forceArrow.position.set(x, y - length - radius, z);
      forceArrow.setLength(Math.min(force / 4000, 3), 0.15, 0.08);
    }
  });

  return (
    <>
      <primitive object={ray} />
      <primitive object={forceArrow} />
    </>
  );
}

export default function VehicleDebug({ controllerRef }) {
  const showRays = useSettingsStore((state) => state.showSuspensionRays);
  const showForces = useSettingsStore((state) => state.showForceVectors);

  if (!showRays && !showForces) return null;

  return WHEEL_POSITIONS.map((_, index) => (
    <WheelDebug key={index} index={index} controllerRef={controllerRef} />
  ));
}