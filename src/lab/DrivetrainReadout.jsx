import { Activity } from "lucide-react";
import useTelemetryStore from "../store/useTelemetryStore.js";
function Reading({ label, value }) {
  return <div className="flex justify-between gap-2 text-[11px]"><span className="text-zinc-400">{label}</span><span className="font-mono text-zinc-200">{value}</span></div>;
}
export default function DrivetrainReadout() {
  const data = useTelemetryStore(state => state.drivetrainData);
  if (!data) return null;
  return <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3">
    <h3 className="flex items-center gap-2 text-xs font-semibold text-sky-300"><Activity size={14} /> Live front drivetrain</h3>
    <Reading label="Input axle torque" value={`${Math.round(data.inputTorque)} Nm`} />
    <Reading label="Usable axle torque" value={`${Math.round(data.outputTorque)} Nm`} />
    <Reading label="Path efficiency" value={`${Math.round(data.efficiency * 100)}%`} />
    <Reading label="Additional drag" value={`${Math.round(data.drag)} N`} />
    {data.limited && <p className="text-xs text-orange-300">Open differential: weaker wheel limits both sides.</p>}
    <div className="grid grid-cols-2 gap-2">{data.wheels.map(wheel => <div key={wheel.id} className="space-y-1 rounded border border-zinc-700 p-2">
      <div className="flex justify-between text-xs"><b>{wheel.id}</b><span className={wheel.contact ? "text-emerald-400" : "text-orange-300"}>{wheel.contact ? "Contact" : "Airborne"}</span></div>
      <Reading label="Torque" value={`${Math.round(wheel.torque)} Nm`} />
      <Reading label="Limit" value={`${Math.round(wheel.capacity)} Nm`} />
      <Reading label="Est. RPM" value={Math.round(wheel.rpm)} />
      <Reading label="Est. slip" value={`${Math.round(wheel.slip * 100)}%`} />
    </div>)}</div>
    <p className="text-[10px] text-zinc-500">Virtual wheel spin and previous-step traction estimates; not a physical tyre deformation model.</p>
  </div>;
}
