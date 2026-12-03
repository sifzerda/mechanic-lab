// src/lab/MechanicLab.jsx

import { useState } from "react";
import { ChevronDown, RotateCcw, SlidersHorizontal } from "lucide-react";

import useMechanicStore from "../store/useMechanicStore";
import { createMechanicDefaults } from "../mechanics/mechanicDefaults";
import { WHEEL_IDS, WHEEL_LABELS } from "../vehicle/vehicleConfig";
import { MECHANIC_CATEGORIES } from "./mechanicDefinitions";
import ParameterControl from "./ParameterControl";

const DEFAULTS = createMechanicDefaults();

function CategoryPanel({ category }) {
  const [wheel, setWheel] = useState("all");

  const values = useMechanicStore((state) => state.mechanics[category.id]);
  const setParameter = useMechanicStore((state) => state.setParameter);
  const resetCategory = useMechanicStore((state) => state.resetCategory);

  const defaults = DEFAULTS[category.id];

  function getValue(parameter) {
    if (!category.perWheel) return values[parameter];
    if (wheel !== "all") return values[wheel][parameter];

    const first = values.FL[parameter];
    const identical = WHEEL_IDS.every((id) => values[id][parameter] === first);

    return identical ? first : null;
  }

  return (
    <div className="space-y-4 bg-zinc-950/40 p-3">
      {category.perWheel && (
        <div className="space-y-2">
          <label className="text-xs text-zinc-400">
            Apply to wheel
          </label>

          <select
            value={wheel}
            onChange={(event) => setWheel(event.target.value)}
            className="w-full rounded border border-zinc-700 bg-zinc-900 p-2 text-sm"
          >
            <option value="all">All wheels</option>

            {WHEEL_IDS.map((id) => (
              <option key={id} value={id}>
                {WHEEL_LABELS[id]}
              </option>
            ))}
          </select>
        </div>
      )}

      {category.parameters.map((definition) => (
        <ParameterControl
          key={definition.id}
          definition={definition}
          value={getValue(definition.id)}
          defaultValue={category.perWheel ? defaults.FL[definition.id] : defaults[definition.id]}
          onChange={(value) => setParameter(
            category.id,
            definition.id,
            value,
            category.perWheel ? wheel : null
          )}
        />
      ))}

      <button
        onClick={() => resetCategory(category.id)}
        className="flex w-full items-center justify-center gap-2 rounded border border-zinc-700 p-2 text-xs text-zinc-400 hover:bg-zinc-800"
      >
        <RotateCcw size={13} />
        Reset category
      </button>
    </div>
  );
}

export default function MechanicLab() {
  const [expanded, setExpanded] = useState("engine");
  const resetAll = useMechanicStore((state) => state.resetAll);

  return (
    <aside className="flex w-80 shrink-0 flex-col border-r border-zinc-800 bg-zinc-900">
      <header className="space-y-1 border-b border-zinc-800 p-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-yellow-400" />
          <h2 className="font-semibold">Mechanical systems</h2>
        </div>

        <p className="text-xs text-zinc-500">
          Adjust individual vehicle components.
        </p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {MECHANIC_CATEGORIES.map((category) => {
          const Icon = category.icon;
          const open = expanded === category.id;

          return (
            <section key={category.id} className="border-b border-zinc-800">
              <button
                onClick={() => setExpanded(open ? null : category.id)}
                aria-expanded={open}
                className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors ${
                  open ? "bg-zinc-800 text-yellow-400" : "text-zinc-300 hover:bg-zinc-800/50"
                }`}
              >
                <Icon size={16} />

                <span className="flex-1">{category.label}</span>

                <ChevronDown
                  size={15}
                  className={`transition-transform ${open ? "rotate-180" : ""}`}
                />
              </button>

              {open && <CategoryPanel category={category} />}
            </section>
          );
        })}
      </div>

      <footer className="border-t border-zinc-800 p-3">
        <button
          onClick={resetAll}
          className="flex w-full items-center justify-center gap-2 rounded bg-zinc-800 p-2 text-sm hover:bg-zinc-700"
        >
          <RotateCcw size={15} />
          Reset all mechanical settings
        </button>
      </footer>
    </aside>
  );
}