import { useId, useState } from "react";
import { RotateCcw } from "lucide-react";

export function formatParameter(value, definition) {
  if (value === null) return "Mixed";
  const { unit, scale = 1 } = definition;
  const formatted = Number((value * scale).toFixed(3));
  return `${formatted}${unit === "%" || unit === "°" ? "" : " "}${unit ?? ""}`;
}

const SWITCHABLE_FAULTS = new Set(["damage", "parasiticDrain", "fluidLeak", "puncture", "axleDamage", "imbalance", "rimDamage", "springDamage", "caliperSeizure", "brakeFluidLeak", "coolantLeak", "oilLeak", "fuelLeak", "airRestriction", "vacuumLeak", "exhaustRestriction", "exhaustLeak"]);

const round = (value, min, max, step) => Math.min(max, Math.max(min, Number((min + Math.round((value - min) / step) * step).toFixed(8))));

export default function ParameterControl({ definition, value, defaultValue, onChange, fault = false, status = "planned" }) {
  const id = useId();
  const [draft, setDraft] = useState(null);
  const { label, description, min, max, step, unit, scale = 1 } = definition;
  const modified = value === null || value !== defaultValue;
  const boolean = definition.type === "boolean";
  const switchable = SWITCHABLE_FAULTS.has(definition.id) && min === 0 && defaultValue === 0;

  function commit() {
    if (draft !== null && draft.trim() !== "" && Number.isFinite(Number(draft))) {
      onChange(round(Number(draft) / scale, min, max, step));
    }
    setDraft(null);
  }

  return (
    <div className="space-y-2 border-b border-zinc-800 pb-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className={`text-sm ${fault ? "text-orange-300" : "text-zinc-200"}`}>{label}</label>
        {switchable && <label className="ml-auto flex shrink-0 items-center gap-1 text-[10px] text-zinc-400"><input type="checkbox" aria-label={`Enable ${label}`} checked={value !== null && value > 0} onChange={(event) => { setDraft(null); onChange(event.target.checked ? round(max * 0.5, min, max, step) : 0); }} />{value === null ? "Mixed" : value > 0 ? "On" : "Off"}</label>}
        <button type="button" title={`Reset ${label}`} aria-label={`Reset ${label}`} disabled={!modified} onClick={() => onChange(defaultValue)} className="shrink-0 text-zinc-500 hover:text-white disabled:opacity-30"><RotateCcw size={14} /></button>
      </div>
      {boolean ? (
        <label className="flex items-center gap-2 text-xs text-zinc-400">
          <input id={id} type="checkbox" checked={Boolean(value)} onChange={(event) => onChange(Number(event.target.checked))} /> Enabled
        </label>
      ) : (
        <div className="flex items-center gap-2">
          <input id={id} aria-label={label} type="range" min={min} max={max} step={step} value={value ?? defaultValue} onChange={(event) => { setDraft(null); onChange(Number(event.target.value)); }} className="min-w-0 flex-1" />
          <div className="flex shrink-0 items-center gap-1">
            <input type="number" aria-label={`${label} numeric value`} min={min * scale} max={max * scale} step={step * scale} value={draft ?? (value === null ? "" : Number((value * scale).toFixed(4)))} placeholder={value === null ? "Mixed" : undefined} onChange={(event) => setDraft(event.target.value)} onBlur={commit} onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); if (event.key === "Escape") { event.preventDefault(); setDraft(null); } }} className={`w-20 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-xs ${fault ? "text-orange-300" : modified ? "text-yellow-300" : "text-zinc-300"}`} />
            <span className="text-[10px] text-zinc-500">{unit}</span>
          </div>
        </div>
      )}
      <div className="flex justify-between gap-2 text-[10px] text-zinc-500">
        <span>Default: {formatParameter(defaultValue, definition)}</span>
        <span className={status === "live" ? "text-green-400" : status === "runtime" ? "text-sky-400" : "text-zinc-500"}>{status === "live" ? "Driving effect" : status === "runtime" ? "Live condition only" : "Pending simulation"}</span>
      </div>
      <p className="text-xs leading-relaxed text-zinc-400">{description}</p>
    </div>
  );
}
