import useTelemetryStore from "../store/useTelemetryStore.js";
import { WHEEL_IDS } from "../vehicle/vehicleConfig.js";
const percent=v=>`${(v*100).toFixed(0)}%`;
const rows=values=>values.map(([label,value])=><div key={label} className="flex justify-between gap-2 text-xs"><span className="text-zinc-400">{label}</span><span className="font-mono">{value}</span></div>);
export default function BrakeReadout({category,wheel}) {
  const data=useTelemetryStore(s=>s.brakeData), hydraulic=useTelemetryStore(s=>s.hydraulicData);
  if(category==="hydraulics") return hydraulic && <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3"><h3 className="text-xs font-semibold text-sky-300">Live hydraulics</h3>{rows([["Fluid level",percent(hydraulic.fluid)],["Pedal demand",percent(hydraulic.pedal)],["Effective pressure",percent(hydraulic.pressure)],["Engine assistance",hydraulic.boosted?"Available":"Off"]])}</div>;
  return <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3"><h3 className="text-xs font-semibold text-sky-300">Live brakes</h3>{WHEEL_IDS.map((id,i)=>{const d=data?.[i];return d && (wheel==="all" || wheel===id || !wheel) && <div key={id} className="space-y-1 border-t border-zinc-800 pt-2"><h4 className="text-xs font-semibold">{id}</h4>{rows([["Temperature",`${d.temperature.toFixed(0)} °C`],["Pad condition",percent(d.pad)],["Thermal fade",percent(1-d.fade)],["Service force",`${d.serviceForce.toFixed(0)} N`],["Parking force",`${d.parkingForce.toFixed(0)} N`],["Caliper drag",`${d.dragForce.toFixed(0)} N`]])}</div>;})}</div>;
}
