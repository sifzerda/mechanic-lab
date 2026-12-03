// src/components/Sandbox.jsx
import { Suspense, useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Physics } from "@react-three/rapier";
import { Object3D } from "three";
import Ground from "../environment/Ground";
import Car from "../vehicle/Car";
import VehicleCamera from "../cameras/VehicleCamera";
import { VEHICLE_CONFIG } from "../vehicle/vehicleConfig";
import useSettingsStore from "../store/useSettingsStore";

function SceneLighting({ bodyRef }) {
  const lightRef = useRef(null);
  const target = useMemo(() => new Object3D(), []);

  useFrame(() => {
    const light = lightRef.current;
    const body = bodyRef.current;

    if (!light || !body) return;

    const { x, y, z } = body.translation();

    target.position.set(x, y, z);
    light.position.set(x + 20, y + 35, z + 15);
    target.updateMatrixWorld();
  });

  return (
    <>
      <hemisphereLight args={["#dbeafe", "#77745b", 1.6]} />

      <primitive object={target} />

      <directionalLight
        ref={lightRef}
        target={target}
        position={[20, 35, 15]}
        intensity={2.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
        shadow-camera-near={1}
        shadow-camera-far={100}
        shadow-normalBias={0.02}
      />
    </>
  );
}

function Scene() {
  const bodyRef = useRef(null);

  const paused = useSettingsStore((state) => state.paused);
  const showColliders = useSettingsStore((state) => state.showColliders);

  return (
    <>
      <color attach="background" args={["#a6c4dc"]} />

      <fog attach="fog" args={["#a6c4dc", 100, 240]} />

      <SceneLighting bodyRef={bodyRef} />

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