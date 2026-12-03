import DamageReadout from "./DamageReadout.jsx";
import IntakeReadout from "./IntakeReadout.jsx";
import FuelReadout from "./FuelReadout.jsx";
import LubricationReadout from "./LubricationReadout.jsx";
import CoolingReadout from "./CoolingReadout.jsx";
import BrakeReadout from "./BrakeReadout.jsx";
import SteeringReadout from "./SteeringReadout.jsx";
import SuspensionReadout from "./SuspensionReadout.jsx";
import AxleReadout from "./AxleReadout.jsx";
import TyreReadout from "./TyreReadout.jsx";
import { AlertTriangle, Clock3 } from "lucide-react";
import useTelemetryStore from "../store/useTelemetryStore.js";
import useSettingsStore from "../store/useSettingsStore.js";
import { SIMULATION_SPEEDS } from "../mechanics/mechanicalRuntime.js";
import TransmissionReadout from "./TransmissionReadout.jsx";
import ElectricalReadout from "./ElectricalReadout.jsx";
import DrivetrainReadout from "./DrivetrainReadout.jsx";
import IgnitionReadout from "./IgnitionReadout.jsx";
import EngineReadout from "./EngineReadout.jsx";
import { WHEEL_IDS } from "../vehicle/vehicleConfig.js";

const LEVEL_NAMES = { batteryCharge: "Battery charge", fuel: "Fuel", oil: "Engine oil", coolant: "Coolant", brakeFluid: "Brake fluid", transmissionFluid: "Transmission fluid" };
const CATEGORY_LEVELS = { battery: "batteryCharge", fuel: "fuel", lubrication: "oil", cooling: "coolant", hydraulics: "brakeFluid", transmission: "transmissionFluid" };

function Meter({ label, value, max = 1, unit = "%", scale = 100, warning = null }) {
  const percent = Math.max(0, Math.min(100, value / max * 100));
  const low = warning ?? (percent < 25);
  return (
    <div className="space-y-1">
      <div className="flex justify-between gap-2 text-xs"><span className="text-zinc-400">{label}</span><span className={`font-mono ${low ? "text-orange-300" : "text-zinc-200"}`}>{Number((value * scale).toFixed(1))} {unit}</span></div>
      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800"><div className={`h-full rounded-full ${low ? "bg-orange-500" : "bg-sky-500"}`} style={{ width: `${percent}%` }} /></div>
    </div>
  );
}

export function CategoryRuntime(props) {
  return props.category === "intake" ? <IntakeReadout /> : props.category === "fuel" ? <FuelReadout /> : props.category === "lubrication" ? <LubricationReadout /> : props.category === "cooling" ? <CoolingReadout /> : props.category === "brakes" || props.category === "hydraulics" ? <BrakeReadout {...props} /> : props.category === "steering" ? <SteeringReadout /> : props.category === "suspension" ? <SuspensionReadout wheel={props.wheel} /> : props.category === "axles" ? <AxleReadout wheel={props.wheel} /> : props.category === "tyres" ? <TyreReadout wheel={props.wheel} /> : props.category === "drivetrain" ? <DrivetrainReadout /> : props.category === "ignition" ? <IgnitionReadout /> : props.category === "battery" ? <ElectricalReadout /> : props.category === "engine" ? <><EngineReadout /><DamageReadout /></> : props.category === "transmission" ? <TransmissionReadout /> : <FluidReadout {...props} />;
}

function FluidReadout({ category, wheel }) {
  const runtime = useTelemetryStore((state) => state.mechanicalRuntime);
  if (!runtime) return null;
  const key = CATEGORY_LEVELS[category];
  if (!key && category !== "tyres") return null;
  const ids = wheel === "all" ? WHEEL_IDS : [wheel];
  return (
    <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3">
      <h3 className="text-xs font-semibold text-sky-300">Live condition</h3>
      {key ? <Meter label={LEVEL_NAMES[key]} value={runtime.levels[key]} /> : ids.map((id) => <Meter key={id} label={`${id} pressure`} value={runtime.tyrePressures[id]} max={50} unit="PSI" scale={1} warning={runtime.tyrePressures[id] < 27 || runtime.tyrePressures[id] > 42} />)}
      <p className="text-[10px] leading-relaxed text-zinc-500">Changing a starting level sets the live level. Resetting this category restores its starting condition.</p>
    </div>
  );
}

export default function RuntimeReadout() {
  const speed = useSettingsStore((state) => state.simulationSpeed);
  const setSetting = useSettingsStore((state) => state.setSetting);
  const paused = useSettingsStore((state) => state.paused);
  const elapsed = useTelemetryStore((state) => state.mechanicalRuntime?.elapsed ?? 0);
  const warnings = useTelemetryStore((state) => state.warnings);
  const seconds = Math.floor(elapsed);
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div className="space-y-2 border-b border-zinc-800 p-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="mechanical-speed" className="flex items-center gap-2 text-xs font-medium text-zinc-300"><Clock3 size={15} /> Mechanical time</label>
        <select id="mechanical-speed" value={speed} onChange={(event) => setSetting("simulationSpeed", Number(event.target.value))} className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs">
          {SIMULATION_SPEEDS.map((value) => <option key={value} value={value}>{value}×</option>)}
        </select>
      </div>
      <div className="flex items-center justify-between text-[11px] text-zinc-500"><span>{paused ? "Paused" : "Elapsed mechanical time"}</span><span className="font-mono text-zinc-300">{time}</span></div>
      <p className="text-[10px] leading-relaxed text-zinc-500">Speeds up leaks, punctures and battery drain, not vehicle motion or engine RPM.</p>
      {warnings.length > 0 && <div className="max-h-24 space-y-1 overflow-y-auto rounded border border-orange-900/60 bg-orange-950/20 p-2">
        {warnings.map((warning) => <div key={warning.id} className="flex items-start gap-1.5 text-[11px] text-orange-300"><AlertTriangle size={12} className="mt-0.5 shrink-0" />{warning.label}</div>)}
      </div>}
    </div>
  );
}
