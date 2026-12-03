// Presets configure existing parameters; they do not replace an entire category.
const preset = (label, values, description, status = "approximate") => ({ label, values, description, status });

export const FAULT_PRESETS = {
  chassis: [preset("Heavy load", { massMultiplier: 1.5 }, "More mass and inertia; slower response."), preset("High centre of mass", { centerOfMassHeight: 0.4 }, "Increased pitch and roll.")],
  engine: [preset("Low compression", { compression: 0.35 }, "Reduced combustion torque and weaker acceleration."), preset("Severe engine damage", { damage: 0.8 }, "Reduced combustion torque and increased friction; may stall."), preset("Excessive internal friction", { frictionMultiplier: 2 }, "Increased crankshaft resistance and engine braking."), preset("Complete compression loss", { compression: 0 }, "Combustion fails and the engine stops.")],
  battery: [preset("Weak battery", { condition: 0.35 }, "Higher internal resistance reduces cranking voltage."), preset("Failed starter", { starterEfficiency: 0 }, "Starter cannot crank the engine."), preset("Flat battery", { initialCharge: 0 }, "Prevents cranking when the engine is off."), preset("Parasitic drain", { parasiticDrain: 1 }, "Progressively drains the battery."), preset("Failed alternator", { alternatorEfficiency: 0 }, "Removes charging current; electrical loads drain the battery.")],
  ignition: [preset("Cylinder 1 misfire", { cylinder1: 0 }, "Disable combustion on cylinder one; reduced torque and rough running.", "approximate"), preset("Worn spark plugs", { cylinder1: 0.5, cylinder2: 0.5, cylinder3: 0.5, cylinder4: 0.5 }, "Intermittent misfires across all cylinders.", "approximate"), preset("Retarded ignition", { timingOffset: -20 }, "Reduced combustion efficiency."), preset("Advanced ignition", { timingOffset: 20 }, "Reduced combustion efficiency; knock is not simulated.")],
  transmission: [preset("Slipping clutch", { clutchEfficiency: 0.25 }, "Reduced clutch torque capacity and increased RPM slip."), preset("Fluid leak", { fluidLeak: 0.8 }, "Progressively loses fluid and reduces torque efficiency.", "approximate")],
  drivetrain: [preset("Failed driveshaft", { driveshaftCondition: 0 }, "Removes powered acceleration."), preset("Worn differential", { differentialEfficiency: 0.4 }, "Reduces torque transfer."), preset("Worn CV joints", { cvJointCondition: 0.35 }, "Reduced torque transfer and pulsation during steering."), preset("Failed CV joint path", { cvJointCondition: 0 }, "Interrupts the simplified front axle torque path.")],
  tyres: [preset("Flat tyre", { initialPressure: 0 }, "Immediate loss of pressure, reduced grip and increased drag."), preset("Slow puncture", { puncture: 0.15 }, "Progressive pressure loss."), preset("Rapid puncture", { puncture: 1 }, "Rapid progressive pressure loss."), preset("Worn tread", { tread: 0.1 }, "Reduces available traction."), preset("Underinflated tyre", { initialPressure: 15 }, "Reduced radius, grip and increased rolling resistance."), preset("Overinflated tyre", { initialPressure: 48 }, "Reduced traction.")],
  axles: [preset("Worn bearing", { bearingCondition: 0.35 }, "Increases resistance and bearing temperature."), preset("Seized bearing", { bearingCondition: 0 }, "Severe rotational resistance and estimated wheel locking."), preset("Wheel imbalance", { imbalance: 0.8 }, "Speed-dependent wheel vibration."), preset("Bent rim", { rimDamage: 0.8 }, "Visual runout, wobble and vibration."), preset("Damaged axle", { axleDamage: 0.8 }, "Reduces driven axle torque capacity and adds vibration.")],
  suspension: [preset("Worn shock absorber", { dampingMultiplier: 0.1 }, "Reduces damping and allows repeated bouncing."), preset("Broken spring", { springDamage: 1 }, "Removes spring support at the selected corner."), preset("Soft suspension", { stiffnessMultiplier: 0.4 }, "Increases suspension compression."), preset("Leaking shock", { damperCondition: 0.2 }, "Reduced damping."), preset("Worn bushings", { bushingCondition: 0.2 }, "Increased camber deflection and reduced lateral grip."), preset("Weak rebound", { reboundMultiplier: 0.2 }, "Reduced extension damping.")],
  steering: [preset("Lost steering assistance", { assistance: 0 }, "Approximated as slower keyboard steering response."), preset("Restricted steering", { maxAngle: 10 }, "Increases turning radius."), preset("Worn steering rack", { rackCondition: .2 }, "Increased steering play and reduced response."), preset("Left toe misalignment", { leftToe: 4 }, "Asymmetric steering offset."), preset("Weak self-centring", { returnStrength: .1 }, "Slower steering return.")],
  brakes: [preset("Weak brake", { efficiency: 0.2 }, "Reduces service braking at the selected wheel."), preset("Seized caliper", { caliperSeizure: 1 }, "Introduces persistent wheel resistance.")],
  hydraulics: [preset("Failed master cylinder", {masterCylinderCondition:0}, "Loss of hydraulic service braking."), preset("Air in lines", {airInLines:.8}, "Reduced hydraulic pressure."), preset("Failed booster", {boosterCondition:0}, "Reduced brake assistance."), preset("Brake fluid leak", { brakeFluidLeak: 1 }, "Progressive fluid loss reduces service braking."), preset("Low hydraulic pressure", { brakePressure: 0.15 }, "Reduces service braking.")],
  cooling: [preset("Coolant leak", { coolantLeak: 0.8 }, "Progressive coolant loss reduces circulation and heat rejection.", "runtime"), preset("Failed water pump", { pumpEfficiency: 0 }, "Coolant circulation stops.", "live"), preset("Blocked radiator", { radiatorEfficiency: 0 }, "Radiator cannot reject heat."), preset("Failed cooling fan", { fanEfficiency: 0 }, "Reduced cooling at low road speed."), preset("Low coolant", { initialCoolant: 0.15 }, "Reduced heat transfer.")],
  lubrication: [preset("Oil leak", { oilLeak: 0.8 }, "Progressive oil loss reduces oil pressure and film strength.", "runtime"), preset("Failed oil pump", { pumpEfficiency: 0 }, "Loss of oil pressure; optional progressive seizure.", "live"), preset("Low oil level", { initialOil: .1 }, "Reduced pickup and oil pressure.", "runtime")],
  fuel: [preset("Empty tank", { initialFuel: 0 }, "Empty tank stops combustion; fuel consumption is simulated.", "approximate"), preset("Fuel leak", { fuelLeak: 0.8 }, "Progressive fuel loss; engine stops when the tank empties.", "approximate"), preset("Weak fuel pump", { pumpEfficiency: 0.2 }, "Reduced fuel pressure and power.", "live")],
  intake: [preset("Clogged air filter", { airRestriction: 0.8 }, "Restricted intake reduces power.", "live"), preset("Vacuum leak", { vacuumLeak: 0.6 }, "Lean mixture and rough idle.", "live"), preset("Exhaust leak", { exhaustLeak: 0.8 }, "Small torque penalty; sound effects pending.", "approximate")],
};

// Only parameters that describe faults/poor condition are classified as faults.
// Other deviations (e.g. mass or spring tuning) remain ordinary modifications.
const lower = (value, baseline) => value < baseline;
const higher = (value, baseline) => value > baseline;
const nonzero = (value) => value !== 0;
const rules = (low = [], high = [], non = []) => Object.fromEntries([
  ...low.map((key) => [key, lower]), ...high.map((key) => [key, higher]), ...non.map((key) => [key, nonzero]),
]);
const FAULT_RULES = {
  engine: rules(["compression"], ["damage", "frictionMultiplier"]),
  battery: rules(["initialCharge", "condition", "starterEfficiency", "alternatorEfficiency"], ["parasiticDrain"]),
  ignition: rules(["cylinder1", "cylinder2", "cylinder3", "cylinder4"], [], ["timingOffset"]),
  transmission: rules(["clutchEfficiency", "efficiency"], ["shiftDelay", "fluidLeak"]),
  drivetrain: rules(["differentialEfficiency", "driveshaftCondition", "cvJointCondition"]),
  tyres: { ...rules(["tread"], ["puncture"]), initialPressure: (value) => value < 27 || value > 42 },
  axles: rules(["bearingCondition"], ["axleDamage", "imbalance", "rimDamage"]),
  suspension: { ...rules(["damperCondition", "bushingCondition", "compressionMultiplier", "reboundMultiplier"], ["springDamage"]), dampingMultiplier: (value) => value < 0.5 },
  steering: rules(["assistance", "rackCondition", "returnStrength"], ["backlash"], ["toeOffset", "leftToe", "rightToe"]),
  brakes: rules(["efficiency", "padCondition"], ["caliperSeizure"]),
  hydraulics: rules(["initialBrakeFluid", "brakePressure", "masterCylinderCondition", "boosterCondition"], ["brakeFluidLeak", "airInLines"]),
  cooling: rules(["initialCoolant", "radiatorEfficiency", "pumpEfficiency", "fanEfficiency"], ["coolantLeak"]),
  lubrication: rules(["initialOil", "pumpEfficiency"], ["oilLeak"]),
  fuel: rules(["initialFuel", "pumpEfficiency", "injectorEfficiency"], ["fuelLeak"]),
  intake: rules([], ["airRestriction", "vacuumLeak", "exhaustRestriction", "exhaustLeak"]),
};

// Runtime status of each parameter at Stage 5; this is not a diagnostic model.
const LIVE = {
  intake: ["airRestriction", "vacuumLeak", "exhaustRestriction", "exhaustLeak"],
  fuel: ["pumpEfficiency", "injectorEfficiency"],
  lubrication: ["pumpEfficiency"],
  cooling: ["radiatorEfficiency", "pumpEfficiency", "fanEfficiency"],
  ignition: ["cylinder1", "cylinder2", "cylinder3", "cylinder4", "timingOffset"],
  battery: ["initialCharge", "condition", "starterEfficiency", "alternatorEfficiency", "parasiticDrain"],
  chassis: ["massMultiplier", "frontWeightBias", "centerOfMassHeight", "ackermann", "frontAntiRoll", "rearAntiRoll"],
  engine: ["torqueMultiplier", "compression", "frictionMultiplier", "damage"],
  transmission: ["clutchEfficiency", "efficiency", "shiftDelay", "fluidLeak"], drivetrain: ["differentialEfficiency", "driveshaftCondition", "cvJointCondition"],
  tyres: ["initialPressure", "tread", "gripMultiplier", "puncture"], axles: ["bearingCondition", "axleDamage", "imbalance", "rimDamage"],
  suspension: ["stiffnessMultiplier", "dampingMultiplier", "travelMultiplier", "springDamage", "compressionMultiplier", "reboundMultiplier", "damperCondition", "bushingCondition"],
  steering: ["assistance", "maxAngle", "backlash", "toeOffset", "rackCondition", "leftToe", "rightToe", "returnStrength"], brakes: ["efficiency", "padCondition", "caliperSeizure"],
  hydraulics: ["initialBrakeFluid", "brakeFluidLeak", "brakePressure", "masterCylinderCondition", "boosterCondition", "airInLines"],
};
const RUNTIME = { battery: ["initialCharge", "parasiticDrain"], transmission: ["fluidLeak"], cooling: ["initialCoolant", "coolantLeak"], lubrication: ["initialOil", "oilLeak"], fuel: ["initialFuel", "fuelLeak"] };

export function getParameterStatus(category, parameter) {
  if (LIVE[category]?.includes(parameter)) return "live";
  if (RUNTIME[category]?.includes(parameter)) return "runtime";
  return "planned";
}

export function isFault(category, parameter, value, baseline) {
  return Boolean(FAULT_RULES[category]?.[parameter]?.(value, baseline));
}

export function getCategoryChanges(category, defaults, values) {
  const changes = [];
  const scopes = category.perWheel ? ["FL", "FR", "RL", "RR"] : [null];
  for (const wheel of scopes) {
    const current = wheel ? values[wheel] : values;
    const baseline = wheel ? defaults[wheel] : defaults;
    for (const definition of category.parameters) {
      const value = current[definition.id];
      const original = baseline[definition.id];
      if (value === original) continue;
      changes.push({ category: category.id, wheel, definition, value, original, fault: isFault(category.id, definition.id, value, original), status: getParameterStatus(category.id, definition.id) });
    }
  }
  return changes;
}

export function getSelectionValue(values, parameter, wheel) {
  if (wheel === null) return values[parameter];
  if (wheel !== "all") return values[wheel][parameter];
  const first = values.FL[parameter];
  return ["FR", "RL", "RR"].every((id) => values[id][parameter] === first) ? first : null;
}
