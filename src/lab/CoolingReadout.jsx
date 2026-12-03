import useTelemetryStore from "../store/useTelemetryStore.js";
export default function CoolingReadout() {
  const data = useTelemetryStore(s=>s.coolingData);
  if (!data) return null;
  const rows = [["Engine temperature",data.temperature.toFixed(1)+" °C"],["Coolant temperature",data.coolantTemperature.toFixed(1)+" °C"],["Coolant remaining",(data.coolant*100).toFixed(1)+"%"],["Circulation",(data.flow*100).toFixed(0)+"%"],["Thermostat",(data.thermostat*100).toFixed(0)+"%"],["Cooling fan",data.fan?"On":"Off"],["Heat generated",(data.heat/1000).toFixed(1)+" kW"],["Radiator heat rejection",(data.rejected/1000).toFixed(1)+" kW"],["Thermal damage",(data.damage*100).toFixed(1)+"%"],["Available torque factor",(data.torqueFactor*100).toFixed(0)+"%"]];
  return <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3"><h3 className="text-xs font-semibold text-sky-300">Live cooling system</h3>{rows.map(([label,value])=><div key={label} className="flex justify-between gap-2 text-xs"><span className="text-zinc-400">{label}</span><span className="font-mono text-zinc-200">{value}</span></div>)}{data.overheated && <p className="text-xs text-orange-300">{data.shutdown?"Thermal shutdown":"Engine overheating"}</p>}</div>;
}
