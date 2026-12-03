const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
export function intakeEffects(settings,throttle=0,rpm=800) {
  const air=clamp(settings.airRestriction??0), vacuum=clamp(settings.vacuumLeak??0), blockage=clamp(settings.exhaustRestriction??0), leak=clamp(settings.exhaustLeak??0);
  const load=clamp(Math.abs(throttle)), speed=clamp(rpm/6500);
  const airflow=1-air*(.35+.65*load), mixture=1-vacuum*(.85-.55*load), exhaustFlow=1-blockage*(.4+.6*Math.max(load,speed));
  return { airflow, mixture, exhaustFlow, leak, torqueFactor:clamp(airflow*mixture*exhaustFlow*(1-.08*leak)), roughness:vacuum*(1-load), backPressure:blockage*(.2+.8*speed)*80 };
}
