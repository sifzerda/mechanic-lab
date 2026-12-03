import useTelemetryStore from "../store/useTelemetryStore.js";
export default function DamageReadout() {
  const data=useTelemetryStore(s=>s.damageData);
  if(!data) return null;
  const rows=[["Secondary damage",data.enabled?"Enabled":"Disabled"],["Accumulated engine damage",(data.engine*100).toFixed(2)+"%"],["Cooling deterioration",(data.cooling*100).toFixed(2)+"%"]];
  return <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3"><h3 className="text-xs font-semibold text-sky-300">Secondary damage — live</h3>{rows.map(([label,value])=><div key={label} className="flex justify-between gap-2 text-xs"><span className="text-zinc-400">{label}</span><span className="font-mono text-zinc-200">{value}</span></div>)}</div>;
}
