import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import useTelemetryStore from "../store/useTelemetryStore.js";
import { GUIDES, appendSample } from "./diagnosticGuides.js";
const METRICS = { engine:["rpm","Engine RPM",6500], cooling:["engineTemperature","Engine temperature °C",220], lubrication:["oilPressure","Oil pressure kPa",450], battery:["batteryVoltage","Battery voltage V",16], fuel:["fuelLevel","Fuel remaining %",100], brakes:["speed","Speed m/s",45] };
export default function DiagnosticGuide({ category }) {
  const guide = GUIDES[category], metric = METRICS[category] ?? METRICS.engine;
  const [samples,setSamples] = useState([]);
  const [open,setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    setSamples([]);
    const timer = setInterval(() => { const value = useTelemetryStore.getState()[metric[0]]; if (Number.isFinite(value)) setSamples(s => appendSample(s,value)); }, 500);
    return () => clearInterval(timer);
  }, [open,metric]);
  if (!guide) return null;
  return <details className="rounded border border-zinc-700 p-2 text-xs" onToggle={e => setOpen(e.currentTarget.open)}><summary className="cursor-pointer text-sky-300"><BookOpen size={13} className="mr-1 inline" /> System guide and trend</summary><p className="mt-2 text-zinc-300">{guide[0]}</p><p className="mt-2 text-zinc-400">Experiment: {guide[1]}</p>{open && <><p className="mt-2 text-zinc-400">{metric[1]} · last 30 seconds</p><svg viewBox="0 0 240 65" role="img" aria-label={metric[1]+" trend"} className="mt-1 w-full"><path d="M0 64H240" stroke="#52525b"/><polyline fill="none" stroke="#38bdf8" strokeWidth="2" points={samples.map((v,i)=>`${i*240/59},${64-Math.max(0,Math.min(1,v/metric[2]))*63}`).join(" ")}/></svg><button type="button" onClick={()=>setSamples([])} className="text-zinc-400 underline">Clear trend</button></>}</details>;
}
