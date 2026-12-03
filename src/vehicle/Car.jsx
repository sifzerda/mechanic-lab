import { uniqueWarnings } from "../store/telemetryWarnings.js";
import VehicleEffects from "./VehicleEffects.jsx";
import SuspensionVisual from "./SuspensionVisual.jsx";
import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider, useRapier, useBeforePhysicsStep, useAfterPhysicsStep } from "@react-three/rapier";
import CarBody from "./CarBody.jsx";
import SkidMarks from "./SkidMarks.jsx";
import Wheel from "./Wheel.jsx";
import VehicleDebug from "./VehicleDebug.jsx";
import { EngineVehicleController } from "./EngineVehicleController.js";
import { VEHICLE_CONFIG, WHEEL_IDS } from "./vehicleConfig.js";
import { DYNAMICS_CONFIG } from "./dynamicsConfig.js";
import { MechanicalRuntime } from "../mechanics/mechanicalRuntime.js";
import useInputStore from "../store/useInputStore.js";
import useMechanicStore from "../store/useMechanicStore.js";
import useSettingsStore from "../store/useSettingsStore.js";
import useTelemetryStore from "../store/useTelemetryStore.js";

const { chassis, physics } = VEHICLE_CONFIG;

function publish(controller, runtime) {
  const motion = controller.getTelemetry();
  const conditions = runtime.snapshot();
  useTelemetryStore.getState().updateTelemetry({ ...conditions, ...motion, warnings: uniqueWarnings([...conditions.warnings, ...motion.warnings]) });
}

export default function Car({ bodyRef }) {
  const controllerRef = useRef(null);
  const visualRef = useRef(null);
  const runtimeRef = useRef(null);
  const telemetryTimer = useRef(0);
  const lastReset = useRef(useInputStore.getState().resetRequest);
  const { world, rapier } = useRapier();

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const controller = new EngineVehicleController(world, rapier, body);
    const runtime = new MechanicalRuntime(useMechanicStore.getState());
    controllerRef.current = controller;
    runtimeRef.current = runtime;
    telemetryTimer.current = 0;
    lastReset.current = useInputStore.getState().resetRequest;
    controller.syncRuntime(runtime, useMechanicStore.getState());
    controller.updateMechanicalSettings(runtime.getEffectiveMechanics());
    publish(controller, runtime);
    return () => {
      controllerRef.current = null;
      runtimeRef.current = null;
      controller.dispose();
    };
  }, [world, rapier, bodyRef]);

  useFrame(({ clock }) => {
    const controller = controllerRef.current;
    const runtime = runtimeRef.current;
    if (!controller || !runtime) return;
    if (visualRef.current && !useSettingsStore.getState().paused) {
      const roughness = controller.engineState.running ? controller.ignitionState.vibration : 0;
      const t = clock.elapsedTime;
      visualRef.current.position.y = Math.sin(t * 48) * roughness * 0.012;
      visualRef.current.rotation.z = Math.sin(t * 37) * roughness * 0.008;
    }
    const input = useInputStore.getState();
    let changed = runtime.sync(useMechanicStore.getState());
    if (input.resetRequest !== lastReset.current) {
      lastReset.current = input.resetRequest;
      controller.reset();
      changed = true;
    }
    // Also update settings and reset position while physics is paused.
    if (changed) {
      controller.syncRuntime(runtime, useMechanicStore.getState());
      controller.updateMechanicalSettings(runtime.getEffectiveMechanics());
      publish(controller, runtime);
    }
  });

  useBeforePhysicsStep(() => {
    const controller = controllerRef.current;
    const runtime = runtimeRef.current;
    if (!controller || !runtime) return;
    const settings = useSettingsStore.getState();
    if (settings.paused) return;
    runtime.sync(useMechanicStore.getState());
    runtime.step(physics.timeStep, settings.simulationSpeed);
    controller.syncRuntime(runtime, useMechanicStore.getState());
    controller.update(useInputStore.getState(), runtime.getEffectiveMechanics(), physics.timeStep);
  });

  useAfterPhysicsStep(() => {
    const controller = controllerRef.current;
    const runtime = runtimeRef.current;
    if (!controller || !runtime) return;
    telemetryTimer.current += physics.timeStep;
    if (telemetryTimer.current + 1e-9 < DYNAMICS_CONFIG.telemetry.interval) return;
    telemetryTimer.current = Math.max(0, telemetryTimer.current - DYNAMICS_CONFIG.telemetry.interval);
    publish(controller, runtime);
  });

  return (
    <>
    <SkidMarks controllerRef={controllerRef} />
    <RigidBody ref={bodyRef} type="dynamic" colliders={false} position={physics.spawnPosition} linearDamping={physics.linearDamping} angularDamping={physics.angularDamping} additionalSolverIterations={2} canSleep={false} ccd>
      <CuboidCollider args={[chassis.width / 2, 0.25, chassis.length / 2]} density={0} friction={0.35} restitution={0} />
      <group ref={visualRef}><CarBody /><VehicleEffects /></group>
      {WHEEL_IDS.map((id, index) => <Wheel key={id} index={index} controllerRef={controllerRef} />)}
      <VehicleDebug controllerRef={controllerRef} />
      <SuspensionVisual controllerRef={controllerRef} />
    </RigidBody>
    </>
  );
}
