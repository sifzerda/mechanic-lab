const clamp = (v,min=0,max=1) => Math.max(min,Math.min(max,v));
export function createFuelState() { return { pressure:0, data:null }; }
export function stepFuel(s,settings,input,dt,scale=1) {
  const level=clamp(input.level), pump=clamp(settings.pumpEfficiency), injectors=clamp(settings.injectorEfficiency);
  const pickup=clamp(level/.015), target=input.ignition ? 350*pump*pickup : 0;
  s.pressure=target+(s.pressure-target)*Math.exp(-5*Math.max(0,dt));
  const demand=clamp(.25+.75*Math.abs(input.throttle??0)), delivery=level>0 ? clamp(s.pressure/(180+120*demand))*injectors : 0;
  const power=Math.max(0,input.torque??0)*Math.max(0,input.rpm??0)*Math.PI/30/1000;
  const litresPerHour=input.running && level>0 ? (.65+power*.32)*delivery : 0;
  const consumed=Math.min(level,litresPerHour*Math.max(0,dt)*clamp(scale,1,60)/3600/Math.max(1,input.capacity??55));
  return s.data={ level:level-consumed, pressure:s.pressure, delivery, litresPerHour, consumed, available:level>consumed && delivery>.035, lowPressure:input.ignition && s.pressure<150 };
}
