// src/App.jsx

import { Info, Mouse } from "lucide-react";

import Toolbar from "./components/Toolbar";
import Sandbox from "./components/Sandbox";
import Dashboard from "./components/Dashboard";
import MechanicLab from "./lab/MechanicLab";
import useSettingsStore from "./store/useSettingsStore";

export default function App() {
  const showLab = useSettingsStore((state) => state.showMechanicLab);
  const showDashboard = useSettingsStore((state) => state.showDashboard);
  const paused = useSettingsStore((state) => state.paused);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-zinc-950">
      <Toolbar />

      <main className="flex min-h-0 flex-1">
        {showLab && <MechanicLab />}

        <section className="relative min-w-0 flex-1">
          <Sandbox />

          <div className="pointer-events-none absolute left-4 top-4 space-y-2">
            <div className="flex items-center gap-2 rounded border border-white/10 bg-zinc-950/80 px-3 py-2 text-xs">
              <Info size={14} className="text-yellow-400" />
              Stage 1 — Simulation foundation
            </div>

            <div className="flex items-center gap-2 rounded border border-white/10 bg-zinc-950/80 px-3 py-2 text-xs text-zinc-400">
              <Mouse size={14} />
              Drag to orbit · Scroll to zoom
            </div>
          </div>

          {paused && (
            <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded bg-yellow-500 px-4 py-1 text-xs font-bold text-zinc-950">
              PHYSICS PAUSED
            </div>
          )}

          {showDashboard && <Dashboard />}
        </section>
      </main>
    </div>
  );
}