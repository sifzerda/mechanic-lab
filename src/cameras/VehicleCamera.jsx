// src/cameras/VehicleCamera.jsx

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Vector3, Quaternion } from "three";

import useSettingsStore from "../store/useSettingsStore";

export default function VehicleCamera({ bodyRef }) {
  const mode = useSettingsStore((state) => state.cameraMode);

  const { camera } = useThree();

  const orbitRef = useRef(null);
  const initialised = useRef(false);

  const vectors = useMemo(() => ({
    position: new Vector3(),
    rotation: new Quaternion(),
    forward: new Vector3(),
    desiredPosition: new Vector3(),
    desiredTarget: new Vector3(),
    currentTarget: new Vector3(),
    orbitTarget: new Vector3(),
    orbitDelta: new Vector3(),
  }), []);

  useEffect(() => {
    initialised.current = false;
  }, [mode]);

  useFrame((_, delta) => {
    const body = bodyRef.current;

    if (!body) return;

    const position = body.translation();
    const rotation = body.rotation();

    vectors.position.set(position.x, position.y, position.z);

    vectors.rotation.set(
      rotation.x, rotation.y, rotation.z, rotation.w
    );

    if (mode === "orbit") {
      const controls = orbitRef.current;

      if (!controls) return;

      vectors.orbitTarget.copy(vectors.position);
      vectors.orbitTarget.y += 0.5;

      if (!initialised.current) {
        controls.target.copy(vectors.orbitTarget);

        if (camera.position.distanceTo(controls.target) > 30) {
          camera.position.copy(controls.target);
          camera.position.add(new Vector3(7, 3, 8));
        }

        initialised.current = true;
      } else {
        vectors.orbitDelta
          .copy(vectors.orbitTarget)
          .sub(controls.target);

        camera.position.add(vectors.orbitDelta);
        controls.target.copy(vectors.orbitTarget);
      }

      controls.update();

      return;
    }

    const {
      cameraDistance,
      cameraHeight,
      cameraSmoothing,
      cameraLookAhead,
    } = useSettingsStore.getState();

    vectors.forward
      .set(0, 0, -1)
      .applyQuaternion(vectors.rotation);

    vectors.forward.y = 0;

    if (vectors.forward.lengthSq() < 0.0001) return;

    vectors.forward.normalize();

    vectors.desiredPosition
      .copy(vectors.position)
      .addScaledVector(vectors.forward, -cameraDistance);

    vectors.desiredPosition.y += cameraHeight;

    vectors.desiredTarget
      .copy(vectors.position)
      .addScaledVector(vectors.forward, cameraLookAhead);

    vectors.desiredTarget.y += 0.7;

    const distance = camera.position.distanceTo(
      vectors.desiredPosition
    );

    if (!initialised.current || distance > 30) {
      camera.position.copy(vectors.desiredPosition);
      vectors.currentTarget.copy(vectors.desiredTarget);

      initialised.current = true;
    } else {
      const dt = Math.min(delta, 0.1);

      const positionAlpha = 1 - Math.exp(-cameraSmoothing * dt);
      const targetAlpha = 1 - Math.exp(-cameraSmoothing * 1.5 * dt);

      camera.position.lerp(vectors.desiredPosition, positionAlpha);
      vectors.currentTarget.lerp(vectors.desiredTarget, targetAlpha);
    }

    camera.up.set(0, 1, 0);
    camera.lookAt(vectors.currentTarget);
  });

  if (mode !== "orbit") return null;

  return (
    <OrbitControls
      ref={orbitRef}
      makeDefault
      minDistance={3}
      maxDistance={30}
      maxPolarAngle={Math.PI / 2 - 0.03}
      enableDamping
      dampingFactor={0.1}
      enablePan={false}
    />
  );
}