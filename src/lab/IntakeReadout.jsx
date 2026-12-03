import useTelemetryStore from "../store/useTelemetryStore.js";
export default function IntakeReadout() {
  const data=useTelemetryStore(s=>s.intakeData);
  if(!data) return null;
  const rows=[["Airflow",(data.airflow*100).toFixed(0)+"%"],["Mixture factor",(data.mixture*100).toFixed(0)+"%"],["Exhaust flow",(data.exhaustFlow*100).toFixed(0)+"%"],["Back pressure",data.backPressure.toFixed(1)+" kPa"],["Torque factor",(data.torqueFactor*100).toFixed(0)+"%"]];
  return <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3"><h3 className="text-xs font-semibold text-sky-300">Intake and exhaust — live</h3>{rows.map(([label,value])=><div key={label} className="flex justify-between gap-2 text-xs"><span className="text-zinc-400">{label}</span><span className="font-mono text-zinc-200">{value}</span></div>)}</div>;
}
