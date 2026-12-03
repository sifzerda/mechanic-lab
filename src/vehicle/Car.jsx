// src/vehicle/Car.jsx
import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider, useRapier, useBeforePhysicsStep, useAfterPhysicsStep } from "@react-three/rapier";
import CarBody from "./CarBody";
import Wheel from "./Wheel";
import VehicleDebug from "./VehicleDebug";
import { VehicleController } from "./VehicleController";
import { VEHICLE_CONFIG, WHEEL_IDS } from "./vehicleConfig";
import { DYNAMICS_CONFIG } from "./dynamicsConfig";
import useInputStore from "../store/useInputStore";
import useMechanicStore from "../store/useMechanicStore";
import useTelemetryStore from "../store/useTelemetryStore";

const { chassis, physics } = VEHICLE_CONFIG;

export default function Car({ bodyRef }) {
  const controllerRef = useRef(null);
  const telemetryTimer = useRef(0);
  const lastReset = useRef(useInputStore.getState().resetRequest);
  const { world, rapier } = useRapier();

  useEffect(() => {
    const body = bodyRef.current;

    if (!body) return;

    const controller = new VehicleController(world, rapier, body);
    controllerRef.current = controller;

    controller.updateMechanicalSettings(useMechanicStore.getState().mechanics);
    useTelemetryStore.getState().updateTelemetry(controller.getTelemetry());

    return () => {
      controllerRef.current = null;
      controller.dispose();
    };
  }, [world, rapier, bodyRef]);

  useFrame(() => {
    const controller = controllerRef.current;

    if (!controller) return;

    const input = useInputStore.getState();

    if (input.resetRequest !== lastReset.current) {
      lastReset.current = input.resetRequest;

      controller.reset();
      controller.updateMechanicalSettings(useMechanicStore.getState().mechanics);
      useTelemetryStore.getState().updateTelemetry(controller.getTelemetry());
    }
  });

  useBeforePhysicsStep(() => {
    const controller = controllerRef.current;

    if (!controller) return;

    controller.update(useInputStore.getState(), useMechanicStore.getState().mechanics, physics.timeStep);
  });

  useAfterPhysicsStep(() => {
    const controller = controllerRef.current;

    if (!controller) return;

    telemetryTimer.current += physics.timeStep;
    if (telemetryTimer.current < DYNAMICS_CONFIG.telemetry.interval) return;

    telemetryTimer.current -= DYNAMICS_CONFIG.telemetry.interval;

    const mechanics = useMechanicStore.getState().mechanics;
    const tyrePressures = Object.fromEntries(WHEEL_IDS.map((id) => [id, mechanics.tyres[id].initialPressure]));

    useTelemetryStore.getState().updateTelemetry({
      ...controller.getTelemetry(),
      tyrePressures,
    });
  });

  return (
    <RigidBody
      ref={bodyRef}
      type="dynamic"
      colliders={false}
      position={physics.spawnPosition}
      linearDamping={physics.linearDamping}
      angularDamping={physics.angularDamping}
      additionalSolverIterations={2}
      canSleep={false}
      ccd
    >
      <CuboidCollider
        args={[chassis.width / 2, 0.25, chassis.length / 2]}
        density={0}
        friction={0.35}
        restitution={0}
      />

      <CarBody />

      {WHEEL_IDS.map((id, index) => (
        <Wheel
          key={id}
          index={index}
          controllerRef={controllerRef}
        />
      ))}

      <VehicleDebug controllerRef={controllerRef} />
    </RigidBody>
  );
}