import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import useSettingsStore from "../store/useSettingsStore.js";
import { VEHICLE_CONFIG,WHEEL_POSITIONS } from "./vehicleConfig.js";
function Strut({index,controllerRef}) {
  const ref=useRef(null), [x,y,z]=WHEEL_POSITIONS[index];
  useFrame(()=>{const d=controllerRef.current?.controller?.wheelSuspensionLength(index)??VEHICLE_CONFIG.suspension.restLength; if(ref.current){ref.current.position.y=y-d/2;ref.current.scale.y=Math.max(.03,d);}});
  return <group ref={ref} position={[x*.93,y-.15,z]}><mesh><cylinderGeometry args={[.035,.035,1,10]}/><meshBasicMaterial color="#94a3b8" depthTest={false}/></mesh>{Array.from({length:6},(_,i)=><mesh key={i} position={[0,-.4+i*.16,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.075,.012,6,12]}/><meshBasicMaterial color="#eab308" depthTest={false}/></mesh>)}</group>;
}
export default function SuspensionVisual({controllerRef}) {
  const show=useSettingsStore(s=>s.showSuspensionRays);
  return show?WHEEL_POSITIONS.map((_,index)=><Strut key={index} index={index} controllerRef={controllerRef}/>):null;
}
