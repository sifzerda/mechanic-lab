// src/hooks/useVehicleBounds.js

import { useFrame } from "@react-three/fiber";

import useInputStore from "../store/useInputStore";
import { TERRAIN_CONFIG } from "../environment/terrainConfig";

export default function useVehicleBounds(bodyRef) {
  useFrame(() => {
    const body = bodyRef.current;

    if (!body) return;

    const { x, y, z } = body.translation();

    const { width, length, bounds } = TERRAIN_CONFIG;

    const outside =
      Math.abs(x) > width / 2 + bounds.margin ||
      Math.abs(z) > length / 2 + bounds.margin ||
      y < bounds.minimumHeight;

    if (outside) {
      useInputStore.getState().requestReset();
    }
  });
}