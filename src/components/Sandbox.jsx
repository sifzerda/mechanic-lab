// src/components/Sandbox.jsx

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Physics } from "@react-three/rapier";

import Ground from "../environment/Ground";
import Car from "../vehicle/Car";
import useSettingsStore from "../store/useSettingsStore";

function Scene() {
  const paused = useSettingsStore((state) => state.paused);
  const showColliders = useSettingsStore((state) => state.showColliders);

  return (
    <>
      <color attach="background" args={["#a6c4dc"]} />

      <fog attach="fog" args={["#a6c4dc", 100, 240]} />

      <hemisphereLight
        args={["#dbeafe", "#77745b", 1.6]}
      />

      <directionalLight
        position={[20, 35, 15]}
        intensity={2.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-normalBias={0.02}
      />

      <Physics
        gravity={[0, -9.81, 0]}
        timeStep={1 / 120}
        paused={paused}
        debug={showColliders}
      >
        <Ground />
        <Car />
      </Physics>

      <OrbitControls
        makeDefault
        target={[0, 0.7, 0]}
        minDistance={3}
        maxDistance={40}
        maxPolarAngle={Math.PI / 2 - 0.05}
        enableDamping
      />
    </>
  );
}

export default function Sandbox() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{
        position: [7, 4, 9],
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