import useTelemetryStore from "../store/useTelemetryStore.js";
export default function IgnitionReadout() {
  const data = useTelemetryStore(s => s.ignitionData);
  const running = useTelemetryStore(s => s.engineRunning);
  if (!data) return null;
  return <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3 text-xs">
    <h3 className="font-semibold text-sky-300">Live cylinder combustion</h3>
    <p className="text-zinc-400">Firing order: 1 – 3 – 4 – 2</p>
    <div className="grid grid-cols-2 gap-2">{data.cylinders.map(c => <div key={c.id} className="rounded border border-zinc-700 p-2">
      <div className="flex justify-between"><strong>Cylinder {c.id}</strong><span className={running && c.last === false ? "text-orange-400" : "text-zinc-400"}>{!running ? "Off" : c.last === false ? "Miss" : c.last === true ? "Fire" : "Ready"}</span></div>
      <div className="text-zinc-400">Reliability {Math.round(c.reliability * 100)}%</div>
      <div>Fires: {c.fires}</div><div>Misses: {c.misses}</div>
    </div>)}</div>
    <div>Combustion efficiency: {Math.round(data.health * 100)}%</div>
    <div>Timing offset: {data.timingOffset}°</div>
    <div>Roughness estimate: {Math.round(data.vibration * 100)}%</div>
    <div className="h-1.5 rounded bg-zinc-700"><div className="h-full rounded bg-yellow-400" style={{ width: `${data.vibration * 100}%` }} /></div>
    <p className="text-[10px] text-zinc-500">Counters exclude intentional limiter cuts and stopped-engine periods. Timing is a simplified efficiency model.</p>
  </div>;
}
