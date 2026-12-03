import { TERRAIN_CONFIG } from '../environment/terrainConfig.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const TYRE = Object.freeze({ ambient: 20, idealTemperature: 55, minimumRadiusRatio: .78, wearRate: .000025, heatCapacity: 18000, cooling: .025 });
export const SURFACES = Object.freeze({ asphalt: 1, grass: .55, gravel: .68, airborne: 0 });
const inside = (x,z,a) => Math.abs(x-a.x)<=a.width/2 && Math.abs(z-a.z)<=a.length/2;
export function surfaceAt(x,z, config = TERRAIN_CONFIG) {
  if (inside(x,z,config.roughArea)) return 'gravel';
  if (inside(x,z,config.testArea) || Math.abs(x)<=config.road.width/2 && Math.abs(z)<=config.road.length/2) return 'asphalt';
  return 'grass';
}
export function createTyreState(tread = 1) { return { temperature: TYRE.ambient, wear: 0, configuredTread: tread, data: null }; }
export function tyreProperties(pressure,tread,grip,temperature,surface,radius=.32,reference=34) {
  const p = clamp(pressure/reference,0,1.5);
  const pressureGrip = clamp(p<1 ? .18+.82*p : 1-.55*(p-1),.12,1);
  const thermalGrip = clamp(1-Math.max(0,35-temperature)*.003-Math.max(0,temperature-85)*.008,.4,1);
  return { radius: radius*(1-(1-TYRE.minimumRadiusRatio)*Math.max(0,1-p)), grip: Math.max(0,grip)*pressureGrip*(.55+.45*clamp(tread,0,1))*thermalGrip*SURFACES[surface], rollingCoefficient: .015+.065*Math.max(0,1-p)**2+(surface==='grass'?.025:surface==='gravel'?.015:0), bulge: 1+.22*Math.max(0,1-p) };
}
export function stepTyre(state,settings,input,dt,scale=1) {
  if(state.configuredTread!==settings.tread){state.configuredTread=settings.tread;state.wear=0;}
  const { pressure, surface, longitudinalSpeed, lateralSpeed, wheelOmega, load, contact, radius=.32, reference=34 }=input;
  const tread = clamp(settings.tread-state.wear,0,1);
  const props=tyreProperties(pressure,tread,settings.gripMultiplier,state.temperature,surface,radius,reference);
  const circumferential=wheelOmega*props.radius;
  const slip=contact?clamp((circumferential-longitudinalSpeed)/Math.max(1,Math.abs(circumferential),Math.abs(longitudinalSpeed)),-1,1):0;
  const slipAngle=contact?Math.atan2(lateralSpeed,Math.max(.5,Math.abs(longitudinalSpeed))):0;
  const slipSpeed=contact?Math.hypot(circumferential-longitudinalSpeed,lateralSpeed):0;
  const work=Math.max(0,load)*props.grip*slipSpeed;
  // Thermal and wear processes use accelerated mechanical time, not wheel dynamics.
  const time=Math.max(0,dt)*clamp(scale,1,60);
  const heating=contact?(work*.15+Math.max(0,load)*props.rollingCoefficient*Math.abs(longitudinalSpeed)*.12)/TYRE.heatCapacity:0;
  const equilibrium=TYRE.ambient+heating/TYRE.cooling;
  state.temperature=clamp(equilibrium+(state.temperature-equilibrium)*Math.exp(-TYRE.cooling*time),TYRE.ambient,160);
  state.wear=clamp(state.wear+work/4000*TYRE.wearRate*time,0,settings.tread);
  const liveTread=clamp(settings.tread-state.wear,0,1);
  state.data={...tyreProperties(pressure,liveTread,settings.gripMultiplier,state.temperature,surface,radius,reference),pressure,longitudinalSpeed,tread:liveTread,temperature:state.temperature,surface,slip,slipAngle:slipAngle*180/Math.PI,contact,load,skid:contact&&Math.abs(longitudinalSpeed)>1&&(Math.abs(slip)>.22||Math.abs(slipAngle)>.20)};
  return state.data;
}
