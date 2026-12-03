// src/lab/ParameterControl.jsx

import { memo, useId } from "react";
import { RotateCcw } from "lucide-react";

function ParameterControl({ definition, value, defaultValue, onChange }) {
  const inputId = useId();

  const {
    label, description, min, max, step, unit, scale,
  } = definition;

  const modified = value === null || value !== defaultValue;

  const formatValue = (number) => {
    const formatted = Number((number * scale).toFixed(2));
    return `${formatted}${unit === "%" || unit === "°" ? "" : " "}${unit}`;
  };

  return (
    <div className="space-y-2 border-b border-zinc-800 pb-4">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm text-zinc-200">
          {label}
        </label>

        <div className="flex items-center gap-2">
          <span className={`font-mono text-xs ${modified ? "text-yellow-400" : "text-zinc-400"}`}>
            {value === null ? "Mixed" : formatValue(value)}
          </span>

          <button
            type="button"
            title={`Reset ${label}`}
            disabled={!modified}
            onClick={() => onChange(defaultValue)}
            className="text-zinc-500 hover:text-white disabled:opacity-30"
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      <input
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value ?? defaultValue}
        onChange={(event) => onChange(Number(event.target.value))}
        className="block w-full"
      />

      <div className="flex justify-between text-[10px] text-zinc-500">
        <span>{formatValue(min)}</span>
        <span>{formatValue(max)}</span>
      </div>

      <p className="text-xs leading-relaxed text-zinc-500">
        {description}
      </p>
    </div>
  );
}

export default memo(ParameterControl);