import useTelemetryStore from "../store/useTelemetryStore.js";
export default function FuelReadout() {
  const data=useTelemetryStore(s=>s.fuelData);
  if(!data) return null;
  const rows=[["Fuel remaining",(data.level*100).toFixed(1)+"%"],["Rail pressure",data.pressure.toFixed(0)+" kPa"],["Fuel delivery",(data.delivery*100).toFixed(0)+"%"],["Consumption",data.litresPerHour.toFixed(2)+" L/h"]];
  return <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3"><h3 className="text-xs font-semibold text-sky-300">Fuel — live</h3>{rows.map(([label,value])=><div key={label} className="flex justify-between gap-2 text-xs"><span className="text-zinc-400">{label}</span><span className="font-mono text-zinc-200">{value}</span></div>)}</div>;
}
