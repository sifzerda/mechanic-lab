import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import useTelemetryStore from "../store/useTelemetryStore.js";
import useInputStore from "../store/useInputStore.js";
import useSettingsStore from "../store/useSettingsStore.js";
import { effectSignals } from "./effectSignals.js";
const PARTICLES = Array.from({ length: 12 }, (_, i) => i);
export default function VehicleEffects() {
  const steam = useRef([]), smoke = useRef([]), lamps = useRef([]);
  useFrame(({ clock }) => {
    const s = effectSignals(useTelemetryStore.getState(), useInputStore.getState().headlights);
    const paused = useSettingsStore.getState().paused;
    for (const [refs, intensity, z] of [[steam, s.steam, -1.5], [smoke, s.smoke, 2.35]]) {
      refs.current.forEach((mesh, i) => {
        if (!mesh) return;
        mesh.visible = !paused && intensity > .01;
        const p = (clock.elapsedTime * .65 + i / 12) % 1;
        mesh.position.set(Math.sin(i * 2.4) * p * .45, .15 + p * 1.5, z + p * .4);
        mesh.scale.setScalar(.08 + p * .25);
        mesh.material.opacity = intensity * (1 - p) * .25;
      });
    }
    lamps.current.forEach(m => { if (m) m.material.emissiveIntensity = s.headlights ? 3 : 0; });
  });
  return <group>{[[steam, "#e5e7eb"], [smoke, "#52525b"]].map(([refs, color], k) => <group key={k}>{PARTICLES.map(i => <mesh key={i} ref={m => { refs.current[i] = m; }} visible={false}><sphereGeometry args={[1, 6, 5]} /><meshBasicMaterial color={color} transparent opacity={0} depthWrite={false} /></mesh>)}</group>)}{[-.62,.62].map((x,i) => <mesh key={x} position={[x,.12,-2.31]} ref={m => { lamps.current[i] = m; }}><boxGeometry args={[.34,.13,.035]} /><meshStandardMaterial color="#bfc6cf" emissive="#fff4cc" emissiveIntensity={0} /></mesh>)}</group>;
}
