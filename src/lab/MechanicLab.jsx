import DiagnosticGuide from "./DiagnosticGuide.jsx";
import { HYDRAULIC_PARAMETERS } from "./brakeDefinition.js";
import { STEERING_PARAMETERS } from "./steeringDefinition.js";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ChevronDown, RotateCcw, SlidersHorizontal } from "lucide-react";
import useMechanicStore from "../store/useMechanicStore.js";
import { createMechanicDefaults } from "../mechanics/extendedMechanicDefaults.js";
import { WHEEL_IDS } from "../vehicle/vehicleConfig.js";
import { SUSPENSION_PARAMETERS } from "./suspensionDefinition.js";
import { MECHANIC_CATEGORIES as BASE_CATEGORIES } from "./mechanicDefinitions.js";
import { FAULT_PRESETS, getCategoryChanges, getParameterStatus, getSelectionValue } from "./faultPresets.js";
import ParameterControl, { formatParameter } from "./ParameterControl.jsx";
import WheelSelector from "./WheelSelector.jsx";
import RuntimeReadout, { CategoryRuntime } from "./RuntimeReadout.jsx";

const MECHANIC_CATEGORIES = BASE_CATEGORIES.map(c => c.id === "suspension" ? {...c, parameters:[...c.parameters,...SUSPENSION_PARAMETERS]} : c.id === "steering" ? {...c,parameters:[...c.parameters,...STEERING_PARAMETERS]} : c.id === "hydraulics" ? {...c,parameters:[...c.parameters,...HYDRAULIC_PARAMETERS]} : c);
const DEFAULTS = createMechanicDefaults();

function PresetPicker({ category, wheel }) {
  const [selection, setSelection] = useState("");
  const setParameters = useMechanicStore((state) => state.setParameters);
  const presets = FAULT_PRESETS[category.id] ?? [];
  const selected = selection === "" ? null : presets[Number(selection)];
  if (!presets.length) return null;

  return (
    <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900 p-3">
      <label htmlFor={`preset-${category.id}`} className="text-xs font-semibold text-zinc-300">Quick presets</label>
      <div className="flex gap-2">
        <select id={`preset-${category.id}`} value={selection} onChange={(event) => setSelection(event.target.value)} className="min-w-0 flex-1 rounded border border-zinc-700 bg-zinc-950 p-2 text-xs">
          <option value="">Choose a preset</option>
          {presets.map((preset, index) => <option key={preset.label} value={index}>{preset.label}</option>)}
        </select>
        <button type="button" disabled={!selected} onClick={() => setParameters(category.id, selected.values, category.perWheel ? wheel : null)} className="rounded bg-yellow-500 px-3 text-xs font-semibold text-zinc-950 hover:bg-yellow-400 disabled:opacity-40">Apply</button>
      </div>
      {selected && <p className="text-xs leading-relaxed text-zinc-400">{selected.description} <span className="text-zinc-500">({selected.status === "planned" ? "Pending" : selected.status === "runtime" ? "Live condition only" : "Approximate driving effect"})</span></p>}
      <p className="text-[10px] text-zinc-500">Presets change only the listed parameters.</p>
    </div>
  );
}

const CategoryPanel = memo(function CategoryPanel({ category, changes, wheel, setWheel }) {
  const values = useMechanicStore((state) => state.mechanics[category.id]);
  const setParameter = useMechanicStore((state) => state.setParameter);
  const resetCategory = useMechanicStore((state) => state.resetCategory);
  const resetWheel = useMechanicStore((state) => state.resetWheel);
  const defaults = DEFAULTS[category.id];
  const modifiedWheels = WHEEL_IDS.filter((id) => changes.some((change) => change.wheel === id));
  const faultWheels = WHEEL_IDS.filter((id) => changes.some((change) => change.wheel === id && change.fault));
  const scope = category.perWheel ? wheel : null;

  return (
    <div className="space-y-4 bg-zinc-950/40 p-3">
      {category.perWheel && <WheelSelector value={wheel} onChange={setWheel} modifiedWheels={modifiedWheels} faultWheels={faultWheels} />}
      <PresetPicker category={category} wheel={wheel} />
      <CategoryRuntime category={category.id} wheel={wheel} />
      <DiagnosticGuide category={category.id} />
      {category.parameters.map((definition) => (
        <ParameterControl key={`${scope}:${definition.id}`} definition={definition} value={getSelectionValue(values, definition.id, scope)} defaultValue={category.perWheel ? defaults.FL[definition.id] : defaults[definition.id]} fault={changes.some((change) => change.definition.id === definition.id && change.fault && (scope === "all" || change.wheel === scope))} status={getParameterStatus(category.id, definition.id)} onChange={(value) => setParameter(category.id, definition.id, value, scope)} />
      ))}
      {category.perWheel && wheel !== "all" && <button type="button" onClick={() => resetWheel(category.id, wheel)} className="flex w-full items-center justify-center gap-2 rounded border border-zinc-700 p-2 text-xs text-zinc-400 hover:bg-zinc-800"><RotateCcw size={13} /> Reset {wheel}</button>}
      <button type="button" onClick={() => resetCategory(category.id)} className="flex w-full items-center justify-center gap-2 rounded border border-zinc-700 p-2 text-xs text-zinc-400 hover:bg-zinc-800"><RotateCcw size={13} /> Reset category{category.perWheel ? " (all wheels)" : ""}</button>
    </div>
  );
});

function FaultSummary({ faults, modifiedCount, onSelect }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-zinc-800 p-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 text-left text-xs">
        <AlertTriangle size={15} className={faults.length ? "text-orange-400" : "text-zinc-500"} />
        <span className={faults.length ? "text-orange-300" : "text-zinc-400"}>{faults.length} configured faults</span>
        <span className="ml-auto text-zinc-500">{modifiedCount} changes</span><ChevronDown size={14} className={`text-zinc-500 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="mt-2 max-h-36 space-y-1 overflow-y-auto">
        {!faults.length && <p className="text-xs text-zinc-500">No fault parameters configured.</p>}
        {faults.map((change) => <button type="button" key={`${change.category}:${change.wheel}:${change.definition.id}`} onClick={() => onSelect(change)} className="flex w-full items-center justify-between gap-2 rounded bg-zinc-800/70 px-2 py-1.5 text-left text-[11px] hover:bg-zinc-800"><span className="text-zinc-300">{change.wheel ? `${change.wheel} · ` : ""}{change.definition.label}{change.status === "planned" ? " (pending)" : ""}</span><span className="shrink-0 font-mono text-orange-300">{formatParameter(change.value, change.definition)}</span></button>)}
      </div>}
    </div>
  );
}

export default function MechanicLab() {
  const [expanded, setExpanded] = useState("engine");
  const [wheel, setWheel] = useState("all");
  const selectedSection = useRef(null);
  const [jump, setJump] = useState(0);
  useEffect(() => { if (jump) selectedSection.current?.scrollIntoView({ block: "nearest" }); }, [jump]);
  function selectFault(change) {
    setExpanded(change.category);
    setWheel(change.wheel ?? "all");
    setJump((value) => value + 1);
  }
  const mechanics = useMechanicStore((state) => state.mechanics);
  const resetAll = useMechanicStore((state) => state.resetAll);
  const changesByCategory = useMemo(() => Object.fromEntries(MECHANIC_CATEGORIES.map((category) => [category.id, getCategoryChanges(category, DEFAULTS[category.id], mechanics[category.id])])), [mechanics]);
  const changes = Object.values(changesByCategory).flat();
  const faults = changes.filter((change) => change.fault);

  return (
    <aside className="flex w-80 shrink-0 flex-col border-r border-zinc-800 bg-zinc-900">
      <header className="space-y-1 border-b border-zinc-800 p-4"><div className="flex items-center gap-2"><SlidersHorizontal size={18} className="text-yellow-400" /><h2 className="font-semibold">Mechanical systems</h2></div><p className="text-xs text-zinc-500">Configure components and observe their effects.</p></header>
      <RuntimeReadout />
      <FaultSummary faults={faults} modifiedCount={changes.length} onSelect={selectFault} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {MECHANIC_CATEGORIES.map((category) => {
          const Icon = category.icon;
          const open = expanded === category.id;
          const categoryChanges = changesByCategory[category.id];
          const faultCount = categoryChanges.filter((change) => change.fault).length;
          return (
            <section key={category.id} ref={open ? selectedSection : null} className="border-b border-zinc-800">
              <button type="button" onClick={() => { setExpanded(open ? null : category.id); setWheel("all"); }} aria-expanded={open} className={`flex w-full items-center gap-2 px-4 py-3 text-left text-sm ${open ? "bg-zinc-800 text-yellow-400" : "text-zinc-300 hover:bg-zinc-800/50"}`}>
                <Icon size={16} className="shrink-0" /><span className="flex-1">{category.label}</span>
                {categoryChanges.length > 0 && <span title={`${categoryChanges.length} modified parameters, ${faultCount} configured faults`} className={`rounded px-1.5 py-0.5 text-[10px] ${faultCount ? "bg-orange-950 text-orange-300" : "bg-sky-950 text-sky-300"}`}>{categoryChanges.length}</span>}
                <ChevronDown size={15} className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
              </button>
              {open && <CategoryPanel key={category.id} category={category} changes={categoryChanges} wheel={wheel} setWheel={setWheel} />}
            </section>
          );
        })}
      </div>
      <footer className="border-t border-zinc-800 p-3"><button type="button" onClick={resetAll} className="flex w-full items-center justify-center gap-2 rounded bg-zinc-800 p-2 text-sm hover:bg-zinc-700"><RotateCcw size={15} /> Reset all mechanical settings</button><p className="mt-1 text-center text-[10px] text-zinc-500">Restores live conditions; keeps vehicle position.</p></footer>
    </aside>
  );
}
