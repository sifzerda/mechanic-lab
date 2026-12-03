import useTelemetryStore from "../store/useTelemetryStore.js";
export default function LubricationReadout() {
  const data = useTelemetryStore(s=>s.lubricationData);
  if (!data) return null;
  const rows = [["Oil remaining",(data.oil*100).toFixed(1)+"%"],["Oil pressure",data.pressure.toFixed(0)+" kPa"],["Oil temperature",data.temperature.toFixed(1)+" °C"],["Oil film strength",(data.film*100).toFixed(0)+"%"],["Additional friction",data.frictionTorque.toFixed(1)+" Nm"],["Starvation damage",(data.damage*100).toFixed(1)+"%"],["Engine seized",data.seized?"Yes":"No"]];
  return <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3"><h3 className="text-xs font-semibold text-sky-300">Live lubrication system</h3>{rows.map(([label,value])=><div key={label} className="flex justify-between gap-2 text-xs"><span className="text-zinc-400">{label}</span><span className="font-mono text-zinc-200">{value}</span></div>)}{(data.seized || data.lowPressure) && <p className="text-xs text-orange-300">{data.seized?"Engine seized — reset lubrication category":"Low oil pressure"}</p>}</div>;
}
