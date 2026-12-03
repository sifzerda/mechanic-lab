// src/vehicle/VehicleDebug.jsx

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";

import {
  ArrowHelper, BufferGeometry, BufferAttribute,
  Line, LineBasicMaterial, Vector3, Quaternion,
} from "three";

import useSettingsStore from "../store/useSettingsStore";
import { VEHICLE_CONFIG, WHEEL_POSITIONS } from "./vehicleConfig";

const { radius } = VEHICLE_CONFIG.wheels;
const { restLength } = VEHICLE_CONFIG.suspension;
const { timeStep } = VEHICLE_CONFIG.physics;

function createArrow(color) {
  const arrow = new ArrowHelper(
    new Vector3(0, 1, 0),
    new Vector3(),
    1,
    color,
    0.15,
    0.08
  );

  arrow.visible = false;

  return arrow;
}

function WheelDebug({ index, controllerRef }) {
  const showRays = useSettingsStore((state) => state.showSuspensionRays);
  const showForces = useSettingsStore((state) => state.showForceVectors);

  const objects = useMemo(() => {
    const geometry = new BufferGeometry();

    geometry.setAttribute(
      "position", new BufferAttribute(new Float32Array(6), 3)
    );

    const ray = new Line(
      geometry,
      new LineBasicMaterial({
        color: "#22c55e",
        depthTest: false,
      })
    );

    ray.frustumCulled = false;

    return {
      ray,
      normalArrow: createArrow("#38bdf8"),
      forwardArrow: createArrow("#eab308"),
      sideArrow: createArrow("#c084fc"),

      normal: new Vector3(),
      forward: new Vector3(),
      side: new Vector3(),
      origin: new Vector3(),
      bodyPosition: new Vector3(),

      inverseRotation: new Quaternion(),
    };
  }, []);

  useEffect(() => {
    return () => {
      objects.ray.geometry.dispose();
      objects.ray.material.dispose();

      objects.normalArrow.dispose();
      objects.forwardArrow.dispose();
      objects.sideArrow.dispose();
    };
  }, [objects]);

  function updateArrow(arrow, direction, force) {
    const magnitude = Math.abs(force);

    arrow.visible = magnitude > 10;

    if (!arrow.visible) return;

    const length = Math.min(magnitude / 3000, 3);

    arrow.position.copy(objects.origin);

    arrow.setDirection(
      direction.multiplyScalar(Math.sign(force))
    );

    arrow.setLength(
      length,
      Math.min(0.16, length * 0.35),
      Math.min(0.09, length * 0.2)
    );
  }

  useFrame(() => {
    const wrapper = controllerRef.current;
    const vehicle = wrapper?.controller;

    if (!vehicle) return;

    const { ray, normalArrow, forwardArrow, sideArrow } = objects;

    const [x, y, z] = WHEEL_POSITIONS[index];

    const length = vehicle.wheelSuspensionLength(index) ?? restLength;
    const contact = vehicle.wheelIsInContact(index);

    ray.visible = showRays;

    if (showRays) {
      const positions = ray.geometry.attributes.position;

      positions.setXYZ(0, x, y, z);
      positions.setXYZ(1, x, y - length - radius, z);
      positions.needsUpdate = true;

      ray.material.color.set(contact ? "#22c55e" : "#ef4444");
    }

    normalArrow.visible = false;
    forwardArrow.visible = false;
    sideArrow.visible = false;

    if (!showForces || !contact) return;

    const normal = vehicle.wheelContactNormal(index);
    const point = vehicle.wheelContactPoint(index);

    if (!normal || !point) return;

    const rotation = wrapper.body.rotation();
    const position = wrapper.body.translation();

    objects.inverseRotation
      .set(rotation.x, rotation.y, rotation.z, rotation.w)
      .invert();

    objects.bodyPosition.set(position.x, position.y, position.z);

    // Convert world-space contact data to chassis-local coordinates.
    objects.origin
      .set(point.x, point.y, point.z)
      .sub(objects.bodyPosition)
      .applyQuaternion(objects.inverseRotation);

    objects.normal
      .set(normal.x, normal.y, normal.z)
      .applyQuaternion(objects.inverseRotation)
      .normalize();

    const angle = vehicle.wheelSteering(index) ?? 0;

    objects.side.set(Math.cos(angle), 0, -Math.sin(angle));

    // Project the wheel axle onto the contact plane.
    objects.side.addScaledVector(
      objects.normal,
      -objects.side.dot(objects.normal)
    ).normalize();

    objects.forward.crossVectors(
      objects.normal, objects.side
    ).normalize();

    const suspensionForce = Math.min(
      vehicle.wheelSuspensionForce(index) ?? 0,
      VEHICLE_CONFIG.physics.maxSuspensionForce
    );

    const longitudinalForce =
      (vehicle.wheelForwardImpulse(index) ?? 0) / timeStep;

    const lateralForce =
      (vehicle.wheelSideImpulse(index) ?? 0) / timeStep;

    updateArrow(normalArrow, objects.normal, suspensionForce);
    updateArrow(forwardArrow, objects.forward, longitudinalForce);
    updateArrow(sideArrow, objects.side, lateralForce);
  });

  return (
    <>
      <primitive object={objects.ray} />
      <primitive object={objects.normalArrow} />
      <primitive object={objects.forwardArrow} />
      <primitive object={objects.sideArrow} />
    </>
  );
}

function CenterOfMass({ controllerRef }) {
  const marker = useMemo(() => new Vector3(), []);

  const show = useSettingsStore((state) => state.showForceVectors);

  const meshRef = useMemo(() => ({ current: null }), []);

  useFrame(() => {
    const body = controllerRef.current?.body;
    const mesh = meshRef.current;

    if (!body || !mesh) return;

    const center = body.localCom();

    marker.set(center.x, center.y, center.z);
    mesh.position.copy(marker);
  });

  if (!show) return null;

  return (
    <mesh ref={meshRef} renderOrder={100}>
      <sphereGeometry args={[0.1, 16, 12]} />
      <meshBasicMaterial color="#fb923c" depthTest={false} />
    </mesh>
  );
}

export default function VehicleDebug({ controllerRef }) {
  const showRays = useSettingsStore((state) => state.showSuspensionRays);
  const showForces = useSettingsStore((state) => state.showForceVectors);

  if (!showRays && !showForces) return null;

  return (
    <>
      {WHEEL_POSITIONS.map((_, index) => (
        <WheelDebug
          key={index}
          index={index}
          controllerRef={controllerRef}
        />
      ))}

      <CenterOfMass controllerRef={controllerRef} />
    </>
  );
}