import { BatteryCharging } from "lucide-react";
import useTelemetryStore from "../store/useTelemetryStore.js";
import useInputStore from "../store/useInputStore.js";

function Reading({ label, value }) {
  return <div className="flex justify-between gap-2 text-xs"><span className="text-zinc-400">{label}</span><span className="font-mono text-zinc-200">{value}</span></div>;
}
export default function ElectricalReadout() {
  const data = useTelemetryStore(state => state.electricalData);
  const charge = useTelemetryStore(state => state.batteryCharge);
  const ignition = useInputStore(state => state.ignitionOn);
  const headlights = useInputStore(state => state.headlights);
  const accessories = useInputStore(state => state.accessories);
  const toggle = useInputStore(state => state.toggleElectrical);
  return <div className="space-y-3 rounded border border-zinc-700 bg-zinc-900 p-3">
    <h3 className="flex items-center gap-2 text-xs font-semibold text-sky-300"><BatteryCharging size={15} /> Live electrical system</h3>
    <div className="grid grid-cols-3 gap-1">
      {[["ignitionOn", "Ignition", ignition], ["headlights", "Lights", headlights], ["accessories", "Accessories", accessories]].map(([key, label, active]) => <button key={key} type="button" aria-pressed={active} onClick={event => { toggle(key); event.currentTarget.blur(); }} className={`rounded border border-zinc-700 p-1.5 text-[10px] ${active ? "bg-yellow-500/15 text-yellow-300" : "text-zinc-400"}`}>{label}</button>)}
    </div>
    <p className="text-[11px] text-zinc-400">I: ignition · Hold K: crank · H: lights · J: accessories. Use neutral or hold Shift in manual mode.</p>
    {data && <>
      <div className="flex items-baseline justify-between"><span className="font-mono text-2xl text-yellow-400">{data.voltage.toFixed(2)} V</span><span className="text-xs">{charge.toFixed(1)}%</span></div>
      <div className="h-1.5 overflow-hidden rounded bg-zinc-800"><div className={charge < 25 ? "h-full bg-orange-500" : "h-full bg-green-500"} style={{ width: `${charge}%` }} /></div>
      <p className="text-xs font-medium text-sky-300">{data.status}</p>
      <Reading label="Open-circuit voltage" value={`${data.openVoltage.toFixed(2)} V`} />
      <Reading label="Battery current" value={`${data.batteryCurrent.toFixed(2)} A`} />
      <Reading label="Alternator output" value={`${data.alternatorCurrent.toFixed(1)} A`} />
      <Reading label="Electrical loads" value={`${data.loadCurrent.toFixed(2)} A`} />
      <Reading label="Starter current" value={`${data.starterCurrent.toFixed(0)} A`} />
      <Reading label="Cranking speed" value={`${Math.round(data.crankRPM)} RPM`} />
      <p className="text-[10px] leading-relaxed text-zinc-500">Positive battery current charges the battery; negative current discharges it. Lights and accessories are simulated electrical loads.</p>
    </>}
  </div>;
}
