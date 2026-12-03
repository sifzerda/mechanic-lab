const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const rad = Math.PI / 180;
export const STEERING_EXTRA = { rackCondition:1, leftToe:0, rightToe:0, returnStrength:1 };
export function createSteeringState() { return { rack:0, phase:0, wear:0, condition:null, data:null }; }
export function stepSteering(s, settings, input, dt, scale=1, secondary=false) {
  const speed=Math.abs(input.speed), max=clamp(settings.maxAngle??35,0,60)*rad;
  const configured=clamp(settings.rackCondition??1,0,1);
  if(s.condition!==configured){s.condition=configured;s.wear=0;}
  const health=clamp(configured-s.wear,0,1), assistance=clamp(settings.assistance??1,0,1);
  const play=clamp(Math.abs(settings.backlash??0),0,1)*.12+(1-health)*.08;
  const target=clamp(input.target,-max,max);
  const error=target-s.rack;
  const neutral=Math.abs(target)<.001;
  const desired=neutral?0:Math.abs(error)>play?target-Math.sign(error)*play:s.rack;
  const rate=neutral?(2+Math.min(speed,25)*.24)*clamp(settings.returnStrength??1,0,2)*( .25+.75*health): (3+10*assistance)*(.25+.75*health);
  const previous=s.rack;
  s.rack=clamp(s.rack+(desired-s.rack)*(1-Math.exp(-rate*dt)),-max,max);
  if(secondary) s.wear=clamp(s.wear+Math.abs(s.rack-previous)*(1-health)*.00008*scale,0,configured);
  s.phase=(s.phase+speed/.32*dt)%(2*Math.PI);
  const vibration=Math.min(.012,(1-health)*speed*.0005)*Math.sin(s.phase);
  const common=clamp(settings.toeOffset??0,-10,10)*rad;
  const leftToe=clamp(settings.leftToe??0,-8,8)*rad, rightToe=clamp(settings.rightToe??0,-8,8)*rad;
  const correction=s.rack-target;
  const left=clamp(input.left+correction+common+leftToe+vibration,-max-.2,max+.2);
  const right=clamp(input.right+correction-common-rightToe+vibration,-max-.2,max+.2);
  s.data={target,rack:s.rack,left,right,leftToe:common+leftToe,rightToe:common+rightToe,assistance,health,wear:s.wear,play,vibration,pull:(leftToe-rightToe)/2,returnRate:rate};
  return s.data;
}
