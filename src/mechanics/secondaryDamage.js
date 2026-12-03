const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
export function createDamageState(){return { engine:0, cooling:0, events:[], data:null };}
export function stepDamage(s,input,dt,scale=1,enabled=false){
  const time=Math.max(0,dt)*clamp(scale,1,60);
  const hot=clamp(((input.temperature??20)-120)/75), lean=clamp((.5-(input.mixture??1))/.5), oil=clamp(((input.oilTemperature??20)-130)/100);
  if(enabled && input.running){
    s.engine=clamp(s.engine+(hot*.0008+lean*.00025+oil*.0003)*time);
    s.cooling=clamp(s.cooling+hot*.0002*time);
  }
  return s.data={engine:s.engine,cooling:s.cooling,enabled,hot,lean,oil};
}
