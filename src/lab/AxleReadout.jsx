import useTelemetryStore from '../store/useTelemetryStore.js';
import { WHEEL_IDS } from '../vehicle/vehicleConfig.js';
export default function AxleReadout({ wheel = 'all' }) {
  const axles = useTelemetryStore(s=>s.axleData);
  return <div className="space-y-2 rounded border border-zinc-700 p-3"><h3 className="text-xs font-semibold text-sky-300">Live wheel and bearing conditions</h3>{WHEEL_IDS.map((id,i)=>{
    const a=axles[i]; if(!a || (wheel!=='all' && wheel!==id)) return null;
    const readings=[['Bearing condition',`${(a.condition*100).toFixed(1)}%`],['Temperature',`${a.temperature.toFixed(1)} °C`],['Progressive wear',`${(a.wear*100).toFixed(2)}%`],['Seizure severity',`${(a.seizure*100).toFixed(0)}%`],['Resistance',`${a.drag.toFixed(0)} N`],['Vibration amplitude',`${a.vibration.toFixed(0)} N`],['Estimated wheel speed',`${Math.abs(a.rpm).toFixed(0)} RPM`],['Rim runout',`${(a.runout*1000).toFixed(1)} mm`]];
    return <div key={id} className="space-y-1 border-t border-zinc-800 pt-2 text-[11px]"><div className="flex justify-between font-semibold"><span>{id}</span><span className={a.seizure>.5||a.temperature>100?'text-orange-300':'text-zinc-400'}>{a.seizure>.5?'Severe seizure':a.temperature>100?'Overheating':a.contact?'Contact':'Airborne'}</span></div>{readings.map(([name,value])=><div key={name} className="flex justify-between gap-2 text-zinc-400"><span>{name}</span><span className="font-mono text-zinc-200">{value}</span></div>)}</div>;
  })}<p className="text-[10px] text-zinc-500">Wear progresses only with secondary damage enabled. Reset the wheel or category to restore its live condition. Seizure and vibration are simplified estimates.</p></div>;
}
