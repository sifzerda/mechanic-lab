import { useEffect } from "react";
import useTelemetryStore from "../store/useTelemetryStore.js";
import useSettingsStore from "../store/useSettingsStore.js";
import { effectSignals } from "../vehicle/effectSignals.js";
export default function VehicleAudio() {
  useEffect(() => {
    let ctx, engine, fault, eg, fg, master, timer;
    const update = () => {
      if (!ctx || ctx.state !== "running") return;
      const t = useTelemetryStore.getState(), settings = useSettingsStore.getState(), s = effectSignals(t), now = ctx.currentTime;
      const volume = settings.audioEnabled && !settings.paused ? Math.max(0, Math.min(1, settings.audioVolume ?? .5)) : 0;
      master.gain.setTargetAtTime(volume, now, .08);
      engine.frequency.setTargetAtTime(s.frequency, now, .06);
      eg.gain.setTargetAtTime(s.engineGain * (1 - s.rough * .2), now, .06);
      fault.frequency.setTargetAtTime(s.slip ? 720 : s.bearing > .01 ? 95 + Math.abs(t.speed) * 8 : s.frequency * 1.48, now, .08);
      fg.gain.setTargetAtTime(Math.min(.035, s.slip * .018 + s.bearing * .025 + s.rough * s.engineGain * .3), now, .08);
    };
    const start = async () => {
      if (ctx) { if (ctx.state === "suspended") await ctx.resume().catch(() => {}); return; }
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      engine = ctx.createOscillator(); fault = ctx.createOscillator(); eg = ctx.createGain(); fg = ctx.createGain();
      engine.type = "triangle"; fault.type = "sawtooth"; eg.gain.value = fg.gain.value = 0;
      engine.connect(eg).connect(master); fault.connect(fg).connect(master); engine.start(); fault.start();
      await ctx.resume().catch(() => {});
    };
    window.addEventListener("pointerdown", start); window.addEventListener("keydown", start);
    timer = window.setInterval(update, 50);
    return () => { window.removeEventListener("pointerdown", start); window.removeEventListener("keydown", start); clearInterval(timer); if (ctx) { engine.stop(); fault.stop(); ctx.close().catch(() => {}); } };
  }, []);
  return null;
}
