// src/cameras/VehicleCamera.jsx

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useRapier } from "@react-three/rapier";
import { Vector3, Quaternion } from "three";

import useSettingsStore from "../store/useSettingsStore";

import { getTerrainHeight } from "../environment/terrainHeight";
import { TERRAIN_CONFIG } from "../environment/terrainConfig";

const WORLD_UP = new Vector3(0, 1, 0);

export default function VehicleCamera({ bodyRef }) {
  const mode = useSettingsStore((state) => state.cameraMode);

  const { camera } = useThree();
  const { world, rapier } = useRapier();

  const orbitRef = useRef(null);
  const initialised = useRef(false);

  const vectors = useMemo(() => ({
    position: new Vector3(),
    rotation: new Quaternion(),
    forward: new Vector3(0, 0, -1),

    desiredPosition: new Vector3(),
    desiredTarget: new Vector3(),
    currentTarget: new Vector3(),

    orbitTarget: new Vector3(),
    orbitDelta: new Vector3(),

    rayOrigin: new Vector3(),
    rayDirection: new Vector3(),
  }), []);

  useEffect(() => {
    initialised.current = false;
  }, [mode]);

  function enforceGroundClearance(position) {
    const minimumHeight =
      getTerrainHeight(position.x, position.z) +
      TERRAIN_CONFIG.camera.groundClearance;

    position.y = Math.max(position.y, minimumHeight);
  }

  function resolveCameraCollision(origin, destination) {
    const direction = vectors.rayDirection
      .copy(destination)
      .sub(origin);

    const distance = direction.length();

    if (distance < 0.001) return;

    direction.divideScalar(distance);

    const ray = new rapier.Ray(origin, direction);

    const hit = world.castRay(
      ray,
      distance,
      true,
      rapier.QueryFilterFlags.EXCLUDE_DYNAMIC |
      rapier.QueryFilterFlags.EXCLUDE_SENSORS
    );

    if (hit) {
      const clearance = TERRAIN_CONFIG.camera.collisionClearance;

      const safeDistance = Math.max(
        0.1,
        hit.timeOfImpact - clearance
      );

      destination.copy(origin).addScaledVector(
        direction,
        safeDistance
      );
    }

    enforceGroundClearance(destination);
  }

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
      vectors.orbitTarget.y += 0.65;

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

      enforceGroundClearance(camera.position);

      camera.lookAt(controls.target);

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

    // Cast from above the chassis towards the camera.
    vectors.rayOrigin.copy(vectors.position);
    vectors.rayOrigin.y += 0.8;

    enforceGroundClearance(vectors.rayOrigin);

    resolveCameraCollision(
      vectors.rayOrigin,
      vectors.desiredPosition
    );

    const distance = camera.position.distanceTo(
      vectors.desiredPosition
    );

    if (!initialised.current || distance > 30) {
      camera.position.copy(vectors.desiredPosition);

      vectors.currentTarget.copy(vectors.desiredTarget);

      initialised.current = true;
    } else {
      const dt = Math.min(delta, 0.1);

      const positionAlpha =
        1 - Math.exp(-cameraSmoothing * dt);

      const targetAlpha =
        1 - Math.exp(-cameraSmoothing * 1.5 * dt);

      camera.position.lerp(
        vectors.desiredPosition,
        positionAlpha
      );

      vectors.currentTarget.lerp(
        vectors.desiredTarget,
        targetAlpha
      );
    }

    // Smoothing can place the camera behind an obstruction.
    resolveCameraCollision(vectors.rayOrigin, camera.position);

    camera.up.copy(WORLD_UP);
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