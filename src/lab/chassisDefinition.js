// src/lab/chassisDefinition.js

import { CarFront } from "lucide-react";

export const CHASSIS_DEFINITION = {
  id: "chassis",
  label: "Chassis & weight distribution",
  icon: CarFront,

  parameters: [
    {
      id: "massMultiplier",
      label: "Vehicle mass",
      description: "Changes the vehicle's total mass, affecting acceleration, braking and inertia.",
      min: 0.5,
      max: 2,
      step: 0.05,
      unit: "x",
      scale: 1,
    },
    {
      id: "frontWeightBias",
      label: "Front weight distribution",
      description: "Controls the proportion of static vehicle weight supported by the front axle.",
      min: 0.3,
      max: 0.8,
      step: 0.01,
      unit: "%",
      scale: 100,
    },
    {
      id: "centerOfMassHeight",
      label: "Centre of mass offset",
      description: "A higher centre of mass increases weight transfer and the tendency to roll or pitch.",
      min: -0.25,
      max: 0.5,
      step: 0.01,
      unit: "cm",
      scale: 100,
    },
    {
      id: "ackermann",
      label: "Ackermann steering",
      description: "Controls the difference between the inside and outside front wheel steering angles.",
      min: 0,
      max: 1,
      step: 0.05,
      unit: "%",
      scale: 100,
    },
    {
      id: "frontAntiRoll",
      label: "Front anti-roll stiffness",
      description: "Controls resistance to unequal suspension compression across the front axle.",
      min: 0,
      max: 3,
      step: 0.1,
      unit: "x",
      scale: 1,
    },
    {
      id: "rearAntiRoll",
      label: "Rear anti-roll stiffness",
      description: "Controls resistance to unequal suspension compression across the rear axle.",
      min: 0,
      max: 3,
      step: 0.1,
      unit: "x",
      scale: 1,
    },
  ],
};