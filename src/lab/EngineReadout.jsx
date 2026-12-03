import { ENGINE_CURVE, torqueAtRPM } from "../mechanics/engineSimulation.js";
import { VEHICLE_CONFIG } from "../vehicle/vehicleConfig.js";
import useTelemetryStore from "../store/useTelemetryStore.js";

const { redlineRPM } = VEHICLE_CONFIG.engine;
const points = ENGINE_CURVE.map(([rpm, torque]) => `${12 + rpm / 6500 * 230},${86 - torque / 200 * 66}`).join(" ");
function Reading({ label, value }) {
  return <div className="flex justify-between gap-2 text-xs"><span className="text-zinc-400">{label}</span><span className="font-mono text-zinc-200">{value}</span></div>;
}
export default function EngineReadout() {
  const data = useTelemetryStore(state => state.engineData);
  const rpm = useTelemetryStore(state => state.rpm);
  const running = useTelemetryStore(state => state.engineRunning);
  if (!data) return null;
  const curveRPM = Math.max(0, Math.min(6500, rpm));
  const x = 12 + curveRPM / 6500 * 230;
  const y = 86 - torqueAtRPM(curveRPM) / 200 * 66;
  return (
    <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3">
      <div className="flex justify-between gap-2 text-xs"><h3 className="font-semibold text-sky-300">Live engine</h3><span className={data.limiter || !running ? "text-orange-300" : "text-green-400"}>{!running ? "Stopped" : data.limiter ? "Rev limiter" : "Running"}</span></div>
      <div className="flex items-baseline justify-between"><span className="font-mono text-2xl text-yellow-400">{Math.round(rpm)} RPM</span><span className="text-xs text-zinc-400">{redlineRPM} redline</span></div>
      <div className="h-1.5 overflow-hidden rounded bg-zinc-800"><div className={`h-full ${data.limiter ? "bg-red-500" : "bg-yellow-400"}`} style={{ width: `${Math.min(100, rpm / redlineRPM * 100)}%` }} /></div>
      <svg viewBox="0 0 254 104" className="w-full" role="img" aria-label="Healthy full-throttle torque curve with current engine RPM marked">
        <path d="M12 12V86H242" fill="none" stroke="#52525b" />
        <path d="M12 53H242M12 20H242" stroke="#3f3f46" strokeDasharray="3 3" />
        <polyline points={points} fill="none" stroke="#38bdf8" strokeWidth="2" />
        <path d={`M${x} 12V86`} stroke="#eab308" strokeDasharray="3 3" />
        <circle cx={x} cy={y} r="3" fill="#eab308" />
        <g fill="#a1a1aa" fontSize="8"><text x="12" y="99">0</text><text x="242" y="99" textAnchor="end">6500 RPM</text><text x="15" y="10">200 Nm</text></g>
      </svg>
      <p className="text-[10px] text-zinc-500">Healthy reference curve; marker indicates current RPM, not actual torque.</p>
      <Reading label="Throttle opening" value={`${Math.round(data.throttle * 100)}%`} />
      <Reading label="Combustion torque" value={`${data.combustionTorque.toFixed(1)} Nm`} />
      <Reading label="Internal losses" value={`${data.frictionTorque.toFixed(1)} Nm`} />
      <Reading label="Net crank torque" value={`${data.netTorque.toFixed(1)} Nm`} />
      <Reading label="Crank power" value={`${data.powerKW.toFixed(1)} kW`} />
      <Reading label="Clutch torque" value={`${data.clutchTorque.toFixed(1)} Nm`} />
      <Reading label="Gearbox input power" value={`${data.shaftPowerKW.toFixed(1)} kW`} />
      <Reading label="Clutch engagement" value={`${Math.round(data.clutchEngagement * 100)}%`} />
      <Reading label="Engine load estimate" value={`${Math.round(data.load * 100)}%`} />
      <Reading label="Idle control torque" value={`${data.idleTorque.toFixed(1)} Nm`} />
      <Reading label="Engine braking" value={`${Math.round(data.engineBrakeForce)} N`} />
      {data.stalledReason && <p className="text-xs text-orange-300">{data.stalledReason}. Restore viable settings, switch ignition on and hold K to restart.</p>}
      <p className="text-[10px] text-zinc-500">Negative clutch torque indicates the wheels are back-driving the engine. Starter simulation is pending.</p>
    </div>
  );
}
