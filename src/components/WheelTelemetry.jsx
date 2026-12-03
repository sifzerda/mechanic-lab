// src/components/WheelTelemetry.jsx
import { Gauge } from "lucide-react";
import useTelemetryStore from "../store/useTelemetryStore";
import { WHEEL_IDS, VEHICLE_CONFIG } from "../vehicle/vehicleConfig";

const { travel } = VEHICLE_CONFIG.suspension;

function Reading({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-zinc-500">{label}</span>
      <span className="font-mono text-zinc-200">{value}</span>
    </div>
  );
}

function WheelCard({ id, data }) {
  const {
    contact, compression, load, steering,
    longitudinalForce, lateralForce,
  } = data;

  const compressionPercent = Math.max(0, Math.min(100, compression / travel * 100));

  return (
    <div className="space-y-2 rounded border border-zinc-700 bg-zinc-900/80 p-2">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-zinc-200">{id}</span>

        <span className={`flex items-center gap-1 text-[10px] ${
          contact ? "text-green-400" : "text-red-400"
        }`}>
          <span className="size-1.5 rounded-full bg-current" />
          {contact ? "Contact" : "Airborne"}
        </span>
      </div>

      <div className="font-mono text-lg font-semibold">
        {Math.round(load)} N
      </div>

      <div className="h-1 overflow-hidden rounded bg-zinc-700">
        <div
          className="h-full bg-yellow-400"
          style={{ width: `${compressionPercent}%` }}
        />
      </div>

      <div className="space-y-1 text-[10px]">
        <Reading label="Compression" value={`${(compression * 100).toFixed(1)} cm`} />
        <Reading label="Steering" value={`${steering.toFixed(1)}°`} />
        <Reading label="Longitudinal" value={`${Math.round(longitudinalForce)} N`} />
        <Reading label="Lateral" value={`${Math.round(lateralForce)} N`} />
      </div>
    </div>
  );
}

export default function WheelTelemetry() {
  const wheelData = useTelemetryStore((state) => state.wheelData);
  const mass = useTelemetryStore((state) => state.mass);
  const front = useTelemetryStore((state) => state.frontLoadPercent);
  const rear = useTelemetryStore((state) => state.rearLoadPercent);

  return (
    <div className="pointer-events-none absolute right-4 top-4 w-72 space-y-3 rounded-lg border border-white/10 bg-zinc-950/90 p-3 text-xs backdrop-blur">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold">
          <Gauge size={15} className="text-yellow-400" />
          Wheel telemetry
        </div>

        <span className="font-mono text-zinc-400">
          {Math.round(mass)} kg
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {WHEEL_IDS.map((id, index) => (
          <WheelCard
            key={id}
            id={id}
            data={wheelData[index]}
          />
        ))}
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-[10px] text-zinc-400">
          <span>Front suspension load</span>
          <span>Rear suspension load</span>
        </div>

        <div className="flex h-5 overflow-hidden rounded bg-zinc-800 font-mono text-[10px]">
          <div className="flex items-center justify-center bg-blue-700"
            style={{ width: `${front}%` }}>
            {front > 10 && `${front.toFixed(0)}%`}
          </div>

          <div className="flex items-center justify-center bg-emerald-800"
            style={{ width: `${rear}%` }}>
            {rear > 10 && `${rear.toFixed(0)}%`}
          </div>
        </div>
      </div>
    </div>
  );
}