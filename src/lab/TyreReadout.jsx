import useTelemetryStore from '../store/useTelemetryStore.js';
import { WHEEL_IDS } from '../vehicle/vehicleConfig.js';
export default function TyreReadout({ wheel = 'all' }) {
  const tyres = useTelemetryStore(s=>s.tyreData);
  return <div className="space-y-2 rounded border border-zinc-700 p-3"><h3 className="text-xs font-semibold text-sky-300">Live tyre conditions</h3>{WHEEL_IDS.map((id,i)=>{
    const t=tyres[i]; if(!t || (wheel!=='all' && wheel!==id)) return null;
    return <div key={id} className="space-y-1 border-t border-zinc-800 pt-2 text-[11px]"><div className="flex justify-between font-semibold"><span>{id}</span><span className="capitalize">{t.surface}</span></div>{[['Pressure',`${t.pressure.toFixed(1)} PSI`],['Temperature',`${t.temperature.toFixed(1)} °C`],['Tread',`${(t.tread*100).toFixed(1)}%`],['Rolling radius',`${(t.radius*100).toFixed(1)} cm`],['Grip factor',t.grip.toFixed(2)],['Rolling resistance',t.rollingCoefficient.toFixed(3)],['Longitudinal slip',`${(t.slip*100).toFixed(1)}%`],['Lateral slip angle',`${t.slipAngle.toFixed(1)}°`]].map(([name,value])=><div key={name} className="flex justify-between gap-2 text-zinc-400"><span>{name}</span><span className="font-mono text-zinc-200">{value}</span></div>)}</div>;
  })}<p className="text-[10px] text-zinc-500">Slip and temperature are estimates. Reset tyres to restore tread and temperature.</p></div>;
}
