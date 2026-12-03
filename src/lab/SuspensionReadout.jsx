import useTelemetryStore from "../store/useTelemetryStore.js";
import { WHEEL_IDS } from "../vehicle/vehicleConfig.js";
export default function SuspensionReadout({wheel}) {
  const data=useTelemetryStore(s=>s.suspensionData);
  return <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3"><h3 className="text-xs font-semibold text-sky-300">Live suspension</h3>{WHEEL_IDS.map((id,i)=>{
    const d=data[i]; if(!d || (wheel!=="all" && wheel!==id)) return null;
    const readings=[["Compression",(d.displacement*100).toFixed(1)+" cm"],["Velocity",d.velocity.toFixed(2)+" m/s"],["Load",Math.round(d.load)+" N"],["Damper temperature",d.temperature.toFixed(1)+" °C"],["Damper condition",Math.round(d.health*100)+"%"],["Damping retained (thermal)",Math.round(d.fade*100)+"%"],["Accumulated wear",(d.wear*100).toFixed(1)+"%"],["Compression damping",d.compression.toFixed(2)],["Rebound damping",d.rebound.toFixed(2)],["Bump stop",Math.round(d.bumpForce)+" N"],["Visual camber",(d.camber*180/Math.PI).toFixed(1)+"°"]];
    return <div key={id} className="space-y-1 border-t border-zinc-700 pt-2"><div className="flex justify-between text-xs"><strong>{id}</strong><span className="text-yellow-400">{d.bottoming?"Bump stop":d.topping?"Unloaded / extended":"Normal travel"}</span></div>{readings.map(([label,value])=><div key={label} className="flex justify-between text-[10px] text-zinc-400"><span>{label}</span><span className="font-mono text-zinc-200">{value}</span></div>)}</div>;
  })}</div>;
}
