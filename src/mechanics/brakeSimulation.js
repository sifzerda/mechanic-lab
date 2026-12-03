const clamp = (v, min=0, max=1) => Math.max(min, Math.min(max, v));
export const HYDRAULIC_EXTRA = { masterCylinderCondition: 1, boosterCondition: 1, airInLines: 0 };
export const BRAKE = Object.freeze({ ambient:20, heatCapacity:6500, cooling:.012, fadeStart:280, maxTemperature:850, wearRate:2e-9 });
export function createBrakeState() { return { temperature: BRAKE.ambient, wear:0, configuredPad:null, data:null }; }
export function hydraulicPressure(settings, pedal, engineRunning) {
  const fluid = clamp(settings.initialBrakeFluid ?? 1);
  const assist = engineRunning ? .35 + .65 * clamp(settings.boosterCondition ?? 1) : .35;
  return clamp(pedal) * clamp(settings.brakePressure ?? 1) * clamp(settings.masterCylinderCondition ?? 1) * (1-.85*clamp(settings.airInLines ?? 0)) * clamp(fluid/.65) * assist;
}
export function brakeFade(temperature) { return clamp(1-Math.max(0,temperature-BRAKE.fadeStart)*.0015,.2,1); }
export function stepBrake(state, settings, {pressure, maxForce, handbrakeForce=0, speed=0, contact=true, traction=Infinity}, dt, scale=1, secondary=false) {
  const time = Math.max(0,dt)*clamp(scale,1,60), configured = clamp(settings.padCondition ?? 1);
  if (state.configuredPad !== configured) { state.wear=0; state.configuredPad=configured; }
  const pad = clamp(configured-state.wear), fade=brakeFade(state.temperature), seizure=clamp(settings.caliperSeizure ?? 0);
  const serviceForce=Math.max(0,maxForce)*clamp(pressure)*clamp(settings.efficiency ?? 1)*pad*fade;
  const parkingForce=Math.max(0,handbrakeForce)*pad*fade;
  const dragForce=Math.max(0,maxForce)*seizure*.65;
  const force=serviceForce+parkingForce+dragForce;
  const power=contact ? Math.min(force,Math.max(0,traction))*Math.abs(speed) : 0;
  state.temperature=clamp(BRAKE.ambient+(state.temperature-BRAKE.ambient)*Math.exp(-BRAKE.cooling*(1+Math.abs(speed)*.04)*time)+power*time/BRAKE.heatCapacity,BRAKE.ambient,BRAKE.maxTemperature);
  if (secondary) state.wear=clamp(state.wear+power*time*BRAKE.wearRate*(1+Math.max(0,state.temperature-250)/200),0,configured);
  return state.data={temperature:state.temperature,pad:clamp(configured-state.wear),wear:state.wear,fade,pressure,serviceForce,parkingForce,dragForce,force,power};
}
