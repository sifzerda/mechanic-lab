const clamp = (v, min=0, max=1) => Math.max(min, Math.min(max,v));
export const COOLING = Object.freeze({ ambient:20, blockCapacity:65000, coolantCapacity:25000, thermostatStart:82, thermostatFull:95, fanOn:98, fanOff:92, maxTemperature:220 });
export function createCoolingState() { return { temperature:20, coolantTemperature:20, fan:false, damage:0, data:null }; }
export function thermalTorqueFactor(temperature) { return clamp(1-Math.max(0,temperature-110)*.012,0,1); }
export function stepCooling(s, settings, input, dt, scale=1, secondary=false) {
  const time=Number.isFinite(dt) ? Math.max(0,dt)*clamp(scale,1,60) : 0;
  const coolant=clamp(input.coolant ?? 1), pump=clamp(settings.pumpEfficiency ?? 1), radiator=clamp(settings.radiatorEfficiency ?? 1), fanEfficiency=clamp(settings.fanEfficiency ?? 1);
  const rpm=Math.max(0,input.rpm ?? 0), speed=Math.abs(input.speed ?? 0);
  const heat=input.running ? 4500+Math.max(0,input.combustionTorque ?? 0)*rpm*Math.PI/30*.8 : 0;
  const steps=Math.max(1,Math.ceil(time/.25)), h=time/steps;
  let flow=0, thermostat=0, rejected=0;
  for(let i=0;i<steps;i++) {
    if(s.coolantTemperature>=COOLING.fanOn) s.fan=true;
    else if(s.coolantTemperature<=COOLING.fanOff) s.fan=false;
    const fan=s.fan && input.electricalSupply ? fanEfficiency : 0;
    flow=input.running ? pump*coolant*clamp(rpm/1800,.25,1) : 0;
    thermostat=clamp((s.coolantTemperature-COOLING.thermostatStart)/(COOLING.thermostatFull-COOLING.thermostatStart));
    const transfer=(s.temperature-s.coolantTemperature)*900*flow;
    rejected=Math.max(0,s.coolantTemperature-COOLING.ambient)*radiator*thermostat*coolant*(30+Math.min(speed,45)*14+fan*210);
    s.temperature=clamp(s.temperature+(heat-transfer-(s.temperature-20)*35)*h/COOLING.blockCapacity,20,COOLING.maxTemperature);
    s.coolantTemperature=clamp(s.coolantTemperature+(transfer-rejected-(s.coolantTemperature-20)*12)*h/(COOLING.coolantCapacity*Math.max(.2,coolant)),20,COOLING.maxTemperature);
    if(secondary) s.damage=clamp(s.damage+Math.max(0,s.temperature-120)*.000015*h);
  }
  return s.data={ temperature:s.temperature,coolantTemperature:s.coolantTemperature,coolant,flow,thermostat,fan:s.fan && !!input.electricalSupply && fanEfficiency>0,heat,rejected,damage:s.damage,torqueFactor:thermalTorqueFactor(s.temperature),overheated:s.temperature>=110,shutdown:s.temperature>=195 };
}
