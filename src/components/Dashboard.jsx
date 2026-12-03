// src/components/Dashboard.jsx

import {
  Gauge, Thermometer, BatteryCharging, Fuel, Droplets,
} from "lucide-react";

import useTelemetryStore from "../store/useTelemetryStore";
import useSettingsStore from "../store/useSettingsStore";

function GaugeBar({ label, value, max = 100, color = "bg-yellow-500" }) {
  const percentage = Math.max(0, Math.min(100, value / max * 100));

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[10px] text-zinc-400">
        <span>{label}</span>
        <span>{Math.round(value)}%</span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-700">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const speed = useTelemetryStore((state) => state.speed);
  const rpm = useTelemetryStore((state) => state.rpm);
  const gear = useTelemetryStore((state) => state.gear);
  const running = useTelemetryStore((state) => state.engineRunning);
  const temperature = useTelemetryStore((state) => state.engineTemperature);
  const voltage = useTelemetryStore((state) => state.batteryVoltage);
  const fuel = useTelemetryStore((state) => state.fuelLevel);
  const oil = useTelemetryStore((state) => state.oilLevel);
  const coolant = useTelemetryStore((state) => state.coolantLevel);

  const mode = useSettingsStore((state) => state.transmissionMode);

  const gearLabel = gear === 0 ? "N" : gear === -1 ? "R" : gear;

  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-end justify-between gap-4">
      <div className="min-w-52 space-y-3 rounded-lg border border-white/10 bg-zinc-950/90 p-4 backdrop-blur">
        <div className="flex items-center justify-between">
          <Gauge size={18} className="text-yellow-400" />

          <span className="text-[10px] uppercase tracking-wider text-zinc-500">
            {running ? "Engine running" : "Engine off"}
          </span>
        </div>

        <div className="flex items-end justify-between gap-6">
          <div>
            <span className="font-mono text-5xl font-bold tabular-nums">
              {Math.round(speed * 3.6)}
            </span>

            <span className="ml-1 text-xs text-zinc-400">km/h</span>
          </div>

          <div className="text-center">
            <span className="font-mono text-3xl text-yellow-400">
              {gearLabel}
            </span>

            <p className="text-[10px] uppercase text-zinc-500">{mode}</p>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-zinc-500">RPM</span>
            <span className="font-mono">{Math.round(rpm)}</span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full bg-yellow-500"
              style={{ width: `${Math.min(100, rpm / 6500 * 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="w-48 space-y-3 rounded-lg border border-white/10 bg-zinc-950/90 p-4 backdrop-blur">
        <div className="flex items-center justify-between text-sm">
          <Thermometer size={16} className="text-orange-400" />
          <span>{Math.round(temperature)}°C</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <BatteryCharging size={16} className="text-green-400" />
          <span>{voltage.toFixed(1)} V</span>
        </div>

        <div className="flex items-center gap-2">
          <Fuel size={15} className="text-yellow-400" />

          <div className="flex-1">
            <GaugeBar label="Fuel" value={fuel} />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Droplets size={15} className="text-amber-500" />

          <div className="flex-1">
            <GaugeBar label="Oil" value={oil} color="bg-amber-500" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Droplets size={15} className="text-blue-400" />

          <div className="flex-1">
            <GaugeBar label="Coolant" value={coolant} color="bg-blue-500" />
          </div>
        </div>
      </div>
    </div>
  );
}