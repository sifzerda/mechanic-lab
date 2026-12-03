import { createMechanicDefaults as baseDefaults } from "./mechanicDefaults.js";
import { SUSPENSION_EXTRA } from "./suspensionSimulation.js";
export function createMechanicDefaults() {
  const defaults=baseDefaults();
  for(const wheel of Object.values(defaults.suspension)) Object.assign(wheel,SUSPENSION_EXTRA);
  return defaults;
}
