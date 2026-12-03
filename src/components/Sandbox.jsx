// src/components/Sandbox.jsx
import { Suspense, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";

import Ground from "../environment/Ground";
import Car from "../vehicle/Car";
import VehicleCamera from "../cameras/VehicleCamera";

import { VEHICLE_CONFIG } from "../vehicle/vehicleConfig";
import useSettingsStore from "../store/useSettingsStore";

function Scene() {
  const bodyRef = useRef(null);

  const paused = useSettingsStore((state) => state.paused);
  const showColliders = useSettingsStore((state) => state.showColliders);

  return (
    <>
      <color attach="background" args={["#a6c4dc"]} />

      <fog attach="fog" args={["#a6c4dc", 100, 240]} />

      <hemisphereLight args={["#dbeafe", "#77745b", 1.6]} />

      <directionalLight
        position={[20, 35, 15]}
        intensity={2.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-80}
        shadow-camera-right={80}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
        shadow-normalBias={0.02}
      />

      <Physics
        gravity={[0, -9.81, 0]}
        timeStep={VEHICLE_CONFIG.physics.timeStep}
        paused={paused}
        debug={showColliders}
      >
        <Ground />
        <Car bodyRef={bodyRef} />
      </Physics>

      <VehicleCamera bodyRef={bodyRef} />
    </>
  );
}

export default function Sandbox() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{
        position: [0, 4.5, 28],
        fov: 50,
        near: 0.1,
        far: 300,
      }}
      gl={{ antialias: true }}
    >
      <Suspense fallback={null}>
        <Scene />
      </Suspense>
    </Canvas>
  );
}