import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
const MAX_SEGMENTS=2048, WIDTH=.15;
export default function SkidMarks({ controllerRef }) {
  const geometry=useMemo(()=>{const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(MAX_SEGMENTS*18),3));g.setDrawRange(0,0);return g;},[]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const state=useRef({cursor:0,count:0,previous:[null,null,null,null]});
  const side=useMemo(()=>new Vector3(),[]);
  useFrame(()=>{
    const wrapper=controllerRef.current, v=wrapper?.controller;
    if(!v)return;
    const s=state.current, a=geometry.attributes.position;
    for(let i=0;i<4;i++){
      const t=wrapper.tyreStates[i]?.data, p=v.wheelContactPoint(i);
      if(!t?.skid || !v.wheelIsInContact(i) || !p || t.surface!=='asphalt'){s.previous[i]=null;continue;}
      const prev=s.previous[i];
      if(!prev){s.previous[i]={...p};continue;}
      const dx=p.x-prev.x,dz=p.z-prev.z,d=Math.hypot(dx,dz);
      if(d<.22)continue;
      s.previous[i]={...p}; if(d>2)continue;
      side.set(-dz/d*WIDTH/2,0,dx/d*WIDTH/2);
      const corners=[[prev.x+side.x,prev.y+.075,prev.z+side.z],[prev.x-side.x,prev.y+.075,prev.z-side.z],[p.x+side.x,p.y+.075,p.z+side.z],[p.x-side.x,p.y+.075,p.z-side.z]];
      [0,1,2,2,1,3].forEach((n,j)=>a.setXYZ(s.cursor*6+j,...corners[n]));
      s.cursor=(s.cursor+1)%MAX_SEGMENTS;s.count=Math.min(MAX_SEGMENTS,s.count+1);a.needsUpdate=true;geometry.setDrawRange(0,s.count*6);
    }
  });
  return <mesh geometry={geometry} frustumCulled={false}><meshBasicMaterial color="#262629" transparent opacity={.42} side={2} depthWrite={false} polygonOffset polygonOffsetFactor={-1}/></mesh>;
}
