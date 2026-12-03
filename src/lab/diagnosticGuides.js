export const GUIDES = Object.freeze({
 engine: ["Converts combustion into crankshaft torque.", "Reduce compression or torque and compare acceleration."],
 ignition: ["Spark timing and reliability determine combustion quality.", "Disable one cylinder and observe rough idle and misfires."],
 battery: ["Supplies starting current and electrical loads.", "Reduce battery condition and compare cranking voltage."],
 transmission: ["Changes the relationship between engine and wheel speed.", "Reduce clutch efficiency and compare RPM with road speed."],
 drivetrain: ["Transfers torque through the differential and drive shafts.", "Reduce one front tyre's grip and compare both wheel torques."],
 tyres: ["Provide contact grip and support vehicle load.", "Reduce one tyre pressure and compare grip and rolling radius."],
 axles: ["Bearings support wheel rotation; rims and axles maintain geometry.", "Reduce one bearing condition and compare drag and heat."],
 suspension: ["Springs carry load and dampers control oscillation.", "Reduce rebound damping and drive over rough ground."],
 steering: ["Controls wheel heading and directional response.", "Reduce steering assistance or introduce alignment error."],
 brakes: ["Convert motion into heat through friction.", "Repeat braking and compare temperature and fade."],
 hydraulics: ["Transmits pedal pressure to the brakes.", "Introduce a fluid leak and compare braking response."],
 cooling: ["Transfers engine heat to ambient air.", "Reduce radiator efficiency and monitor engine temperature."],
 lubrication: ["Maintains an oil film between moving parts.", "Reduce pump efficiency and observe oil pressure."],
 fuel: ["Supplies fuel to support combustion.", "Reduce pump efficiency and compare pressure and torque."],
 intake: ["Controls airflow, mixture and exhaust flow.", "Restrict the exhaust and compare torque under load."],
 chassis: ["Mass and load distribution influence handling.", "Compare braking and cornering with different mass settings."]
});
export function appendSample(samples, sample, limit = 60) {
  const count = Math.max(1, Math.floor(limit) || 1);
  return count === 1 ? [sample] : [...samples.slice(-(count - 1)), sample];
}
