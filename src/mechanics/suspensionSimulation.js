// Stage 13: independent per-corner suspension conditions. SI units except Rapier damping multipliers.
export const SUSPENSION = Object.freeze({ ambient:20, heatCapacity:6500, cooling:0.035, fadeStart:90, wearRate:0.00008, bumpRate:45000, bumpDamping:1800, maxBumpForce:4500 });
export const SUSPENSION_EXTRA = Object.freeze({ compressionMultiplier:1, reboundMultiplier:1, damperCondition:1, bushingCondition:1 });
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
export function createSuspensionState() { return { temperature:20, wear:0, previousLength:null, data:null, configuredCondition:null }; }
export function stepSuspension(state, settings, sample, dt, scale=1, secondary=false) {
  const cfg={...SUSPENSION_EXTRA,...settings}, {restLength,travel,stiffness,compression,relaxation}=sample;
  const length=Number.isFinite(sample.length)?sample.length:restLength;
  if(state.configuredCondition!==cfg.damperCondition){state.wear=0;state.configuredCondition=cfg.damperCondition;}
  const velocity=sample.contact && state.previousLength!==null && dt>0 ? clamp((state.previousLength-length)/dt,-5,5):0;
  state.previousLength=sample.contact?length:null;
  const stroke=clamp(travel*cfg.travelMultiplier,0,restLength);
  const displacement=restLength-length;
  const bottoming=Boolean(sample.contact && stroke>0 && displacement>=stroke*.85);
  const topping=Boolean(!sample.contact || (stroke>0 && displacement<=-stroke*.95));
  const health=clamp(cfg.damperCondition-state.wear,0,1);
  const fade=clamp(1-Math.max(0,state.temperature-SUSPENSION.fadeStart)*.006,.25,1);
  const damping=cfg.dampingMultiplier*health*fade;
  const comp=compression*damping*cfg.compressionMultiplier, rebound=relaxation*damping*cfg.reboundMultiplier;
  const heat=sample.contact ? 2200*velocity**2*damping : 0;
  const elapsed=Math.max(0,dt)*clamp(scale,0,60);
  const equilibrium=SUSPENSION.ambient+heat/SUSPENSION.heatCapacity/SUSPENSION.cooling;
  state.temperature=clamp(equilibrium+(state.temperature-equilibrium)*Math.exp(-SUSPENSION.cooling*elapsed),20,220);
  if(secondary) state.wear=clamp(state.wear+elapsed*SUSPENSION.wearRate*(Math.max(0,state.temperature-90)/50+(bottoming?Math.abs(velocity)*.5:0)),0,1);
  const bumpForce=bottoming?clamp((displacement-stroke*.85)*SUSPENSION.bumpRate+Math.max(0,velocity)*SUSPENSION.bumpDamping,0,SUSPENSION.maxBumpForce):0;
  const spring=stiffness*cfg.stiffnessMultiplier*(1-clamp(cfg.springDamage,0,1));
  // Approximate camber in radians; visual only. Worn bushings amplify travel-related deflection.
  const camber=clamp(displacement*.12+(1-cfg.bushingCondition)*displacement*.6,-.18,.18);
  return state.data={length, displacement, velocity, stroke, bottoming,topping,temperature:state.temperature, wear:state.wear,health,fade,compression:comp,rebound,stiffness:spring,bumpForce,camber,load:sample.contact?sample.load:0,bushingCondition:cfg.bushingCondition};
}
