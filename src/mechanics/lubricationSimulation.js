const clamp = (v, min=0, max=1) => Math.max(min, Math.min(max,v));
export const LUBRICATION = Object.freeze({ ambient:20, reliefPressure:450, heatCapacity:18000, seizureDose:40 });
export function createLubricationState() { return { pressure:0, temperature:20, damage:0, starvationDose:0, seized:false, data:null }; }
export function stepLubrication(s, settings, input, dt, scale=1, secondary=false) {
  const time=Number.isFinite(dt) ? Math.max(0,dt)*clamp(scale,1,60) : 0;
  const oil=clamp(input.oil ?? 1), pump=clamp(settings.pumpEfficiency ?? 1), rpm=Math.max(0,input.rpm ?? 0);
  const rotating=!!input.rotating && rpm>50, running=!!input.running;
  const pickup=clamp(oil/.35), required=clamp(65+rpm*.045,65,300);
  const steps=Math.max(1,Math.ceil(time/.25)), h=time/steps;
  let film=1, friction=0;
  for(let i=0;i<steps;i++) {
    const viscosity=clamp(1+(90-s.temperature)*.006,.35,1.45);
    const target=rotating ? Math.min(LUBRICATION.reliefPressure,(40+rpm*.105)*pump*pickup*viscosity) : 0;
    // Pressure responds in physical time, not accelerated wear time.
    s.pressure=target+(s.pressure-target)*Math.exp(-8*h/clamp(scale,1,60));
    film=rotating ? clamp(s.pressure/required)*clamp(oil/.12) : 1;
    friction=rotating ? (1-film)**2*(25+rpm*.009) : 0;
    const heat=running ? 350+friction*rpm*Math.PI/30*.55 : 0;
    const block=input.engineTemperature ?? 20;
    const exchange=(block-s.temperature)*110, loss=(s.temperature-20)*20;
    s.temperature=clamp(s.temperature+(heat+exchange-loss)*h/(LUBRICATION.heatCapacity*Math.max(.2,oil)),20,230);
    if(secondary && rotating && running && !s.seized) {
      const severity=clamp((.45-film)/.45);
      s.starvationDose+=severity*h;
      s.damage=clamp(s.damage+severity*h*.018);
      if(s.starvationDose>=LUBRICATION.seizureDose || s.damage>=1) s.seized=true;
    }
  }
  return s.data={ pressure:s.pressure, temperature:s.temperature, oil, pump, film, frictionTorque:friction, damage:s.damage, starvationDose:s.starvationDose, seized:s.seized, lowPressure:running && s.pressure<required*.55, overheated:s.temperature>130 };
}
