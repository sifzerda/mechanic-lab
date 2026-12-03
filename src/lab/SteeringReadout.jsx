import useTelemetryStore from "../store/useTelemetryStore.js";
const degrees = v => `${(v*180/Math.PI).toFixed(2)}°`;
export default function SteeringReadout(){
  const d=useTelemetryStore(s=>s.steeringData);
  if(!d)return null;
  const rows=[["Requested angle",degrees(d.target)],["Rack angle",degrees(d.rack)],["Front left",degrees(d.left)],["Front right",degrees(d.right)],["Steering play",degrees(d.play)],["Alignment bias",degrees(d.pull)],["Vibration",degrees(d.vibration)],["Assistance",`${Math.round(d.assistance*100)}%`],["Rack condition",`${Math.round(d.health*100)}%`],["Accumulated wear",`${(d.wear*100).toFixed(2)}%`]];
  return <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3"><h3 className="text-xs font-semibold text-sky-300">Live steering</h3>{rows.map(([label,value])=><div key={label} className="flex justify-between text-xs"><span className="text-zinc-400">{label}</span><span className="font-mono">{value}</span></div>)}</div>;
}
