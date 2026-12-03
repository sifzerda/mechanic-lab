// src/cameras/VehicleCamera.jsx

import { useEffect, useRef, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Vector3, Quaternion, MathUtils } from "three";

import useSettingsStore from "../store/useSettingsStore";

const FOLLOW_OFFSET = new Vector3(0, 3.8, 8.5);
const LOOK_OFFSET = new Vector3(0, 0.7, -2);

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
    offset: new Vector3(),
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
      rotation.x,
      rotation.y,
      rotation.z,
      rotation.w
    );

    if (mode === "orbit") {
      const controls = orbitRef.current;

      if (!controls) return;

      vectors.orbitTarget.copy(vectors.position);
      vectors.orbitTarget.y += 0.5;

      vectors.orbitDelta
        .copy(vectors.orbitTarget)
        .sub(controls.target);

      camera.position.add(vectors.orbitDelta);
      controls.target.copy(vectors.orbitTarget);

      controls.update();

      return;
    }

    // Keep the camera level even when the car pitches or rolls.
    vectors.forward
      .set(0, 0, -1)
      .applyQuaternion(vectors.rotation);

    vectors.forward.y = 0;

    if (vectors.forward.lengthSq() < 0.0001) return;

    vectors.forward.normalize();

    vectors.desiredPosition
      .copy(vectors.position)
      .addScaledVector(vectors.forward, -FOLLOW_OFFSET.z);

    vectors.desiredPosition.y += FOLLOW_OFFSET.y;

    vectors.desiredTarget
      .copy(vectors.position)
      .addScaledVector(vectors.forward, -LOOK_OFFSET.z);

    vectors.desiredTarget.y += LOOK_OFFSET.y;

    const distance = camera.position.distanceTo(vectors.desiredPosition);

    if (!initialised.current || distance > 30) {
      camera.position.copy(vectors.desiredPosition);
      vectors.currentTarget.copy(vectors.desiredTarget);

      initialised.current = true;
    } else {
      const alpha = 1 - Math.exp(-5 * delta);

      camera.position.lerp(vectors.desiredPosition, alpha);

      vectors.currentTarget.lerp(
        vectors.desiredTarget,
        1 - Math.exp(-8 * delta)
      );
    }

    camera.lookAt(vectors.currentTarget);
  });

  if (mode !== "orbit") return null;

  return (
    <OrbitControls
      ref={orbitRef}
      makeDefault
      minDistance={3}
      maxDistance={30}
      maxPolarAngle={Math.PI / 2 - 0.05}
      enableDamping
      enablePan={false}
    />
  );
}