import { WHEEL_IDS, WHEEL_LABELS } from "../vehicle/vehicleConfig.js";

export default function WheelSelector({ value, onChange, modifiedWheels = [], faultWheels = [] }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-400">Apply to wheel</span>
        <button type="button" aria-pressed={value === "all"} onClick={() => onChange("all")} className={`rounded border px-2 py-1 text-xs ${value === "all" ? "border-yellow-500 bg-yellow-500/10 text-yellow-300" : "border-zinc-700 text-zinc-400 hover:bg-zinc-800"}`}>
          All wheels
        </button>
      </div>
      <div className="relative mx-auto grid max-w-56 grid-cols-[1fr_50px_1fr] grid-rows-2 items-center gap-x-2 gap-y-3 py-2">
        <div aria-hidden="true" className="col-start-2 row-span-2 row-start-1 flex h-24 items-center justify-center rounded-[16px] border border-zinc-600 bg-zinc-800">
          <div className="flex h-14 w-8 flex-col justify-between rounded-md border border-zinc-600 bg-zinc-950">
            <div className="h-3 rounded-t-md bg-zinc-700" />
            <div className="h-2 rounded-b-md bg-zinc-700" />
          </div>
        </div>
        {WHEEL_IDS.map((id, index) => {
          const selected = value === "all" || value === id;
          const fault = faultWheels.includes(id);
          const modified = modifiedWheels.includes(id);
          return (
            <button key={id} type="button" aria-pressed={selected} aria-label={WHEEL_LABELS[id]} title={`${WHEEL_LABELS[id]}${fault ? " — configured fault" : modified ? " — modified" : ""}`} onClick={() => onChange(id)} style={{ gridColumn: index % 2 === 0 ? 1 : 3, gridRow: index < 2 ? 1 : 2 }} className={`relative flex min-h-10 items-center justify-center rounded-lg border text-xs font-medium ${selected ? "border-yellow-500 bg-yellow-500/10 text-yellow-300" : "border-zinc-700 bg-zinc-950 text-zinc-400 hover:bg-zinc-800"}`}>
              {id}
              {modified && <span aria-hidden="true" className={`absolute right-1.5 top-1.5 size-2 rounded-full ${fault ? "bg-orange-400" : "bg-sky-400"}`} />}
            </button>
          );
        })}
      </div>
      <div className="text-center text-[11px] text-zinc-500">Front at top · {value === "all" ? "All four wheels" : WHEEL_LABELS[value]}</div>
    </div>
  );
}
