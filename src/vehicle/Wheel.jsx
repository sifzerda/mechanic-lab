import { memo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { VEHICLE_CONFIG, WHEEL_POSITIONS } from "./vehicleConfig.js";
const { radius, width } = VEHICLE_CONFIG.wheels;
const { restLength } = VEHICLE_CONFIG.suspension;
function Wheel({ index, controllerRef }) {
  const suspensionRef = useRef(null), steeringRef = useRef(null), rotationRef = useRef(null), tyreRef = useRef(null), wobbleRef = useRef(null);
  const [x, y, z] = WHEEL_POSITIONS[index];
  useFrame(() => {
    const wrapper = controllerRef.current, vehicle = wrapper?.controller;
    if (!vehicle || !suspensionRef.current || !steeringRef.current || !rotationRef.current) return;
    suspensionRef.current.position.y = y - (vehicle.wheelSuspensionLength(index) ?? restLength);
    steeringRef.current.rotation.y = vehicle.wheelSteering(index) ?? 0;
    const tyre = wrapper.tyreStates?.[index]?.data;
    if (tyreRef.current) tyreRef.current.scale.set(tyre?.bulge ?? 1, (tyre?.radius ?? radius)/radius, (tyre?.radius ?? radius)/radius);
    const extra = index < 2 ? wrapper.drivetrainState?.spinAngle[index] ?? 0 : 0;
    const axle = wrapper.axleStates?.[index]?.data;
    const phase = axle?.phase ?? 0;
    rotationRef.current.rotation.x = -(vehicle.wheelRotation(index) ?? 0) - extra + (wrapper.seizureAngles?.[index] ?? 0);
    if (wobbleRef.current) {
      wobbleRef.current.rotation.z = Math.sin(phase) * (axle?.wobble ?? 0) + (index % 2 === 0 ? 1 : -1) * (wrapper.suspensionStates?.[index]?.data?.camber ?? 0);
      wobbleRef.current.position.y = Math.cos(phase) * (axle?.runout ?? 0);
    }
  });
  return <group ref={suspensionRef} position={[x, y - restLength, z]}>
    <group ref={steeringRef}><group ref={wobbleRef}><group ref={rotationRef}>
      <group ref={tyreRef}><mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow><cylinderGeometry args={[radius, radius, width, 32]} /><meshStandardMaterial color="#171717" roughness={0.95} /></mesh></group>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[radius * 0.66, radius * 0.66, width + 0.008, 24]} /><meshStandardMaterial color="#a1a1aa" metalness={0.8} roughness={0.3} /></mesh>
      {[-1, 1].map(side => <group key={side} position={[side * (width / 2 + 0.007), 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.075, 0.075, 0.025, 16]} /><meshStandardMaterial color="#52525b" metalness={0.6} /></mesh>
        {Array.from({ length: 5 }, (_, spoke) => <group key={spoke} rotation={[spoke * Math.PI * 2 / 5, 0, 0]}><mesh position={[0, radius * 0.37, 0]}><boxGeometry args={[0.02, radius * 0.32, 0.045]} /><meshStandardMaterial color="#d4d4d8" metalness={0.7} /></mesh></group>)}
      </group>)}
    </group></group></group>
  </group>;
}
export default memo(Wheel);
