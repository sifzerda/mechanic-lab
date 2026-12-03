const clamp = (v) => Math.max(0, Math.min(1, v));
export function effectSignals(t, headlights = false) {
  const running = !!t.engineRunning, rpm = Math.max(0, t.rpm || 0);
  const rough = clamp(t.ignitionData?.roughness ?? 0);
  const bearing = Math.max(0, ...(t.axleData ?? []).map(w => (w?.drag ?? 0) / 4200));
  const slip = (t.tyreData ?? []).some(w => w?.skid) ? 1 : 0;
  return { running, frequency: Math.max(20, rpm / 30), engineGain: running ? .045 + .065 * clamp(t.throttle ?? 0) : 0, rough, bearing: Math.abs(t.speed ?? 0) > 1 ? clamp(bearing) : 0, slip, steam: running ? clamp(((t.engineTemperature ?? 20) - 105) / 45) : 0, smoke: running ? clamp((t.lubricationData?.damage ?? 0) + (t.intakeData?.leak ?? 0) * .3) : 0, headlights: headlights && (t.batteryVoltage ?? 0) > 8 };
}
