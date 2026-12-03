// src/lab/mechanicDefinitions.js

import {
  Settings, BatteryCharging, Zap, Cog, GitBranch,
  CircleDot, Circle, Waves, Compass, Disc,
  Thermometer, Droplets, Fuel, Wind, Gauge,
} from "lucide-react";
import { CHASSIS_DEFINITION } from "./chassisDefinition";

const parameter = (id, label, description, options = {}) => ({
  id,
  label,
  description,
  min: 0,
  max: 1,
  step: 0.01,
  unit: "%",
  scale: 100,
  ...options,
});

const multiplier = (id, label, description) =>
  parameter(id, label, description, {
    max: 2,
    step: 0.05,
    unit: "x",
    scale: 1,
  });

export const MECHANIC_CATEGORIES = [
  CHASSIS_DEFINITION,
  {
    id: "engine",
    label: "Engine",
    icon: Settings,
    parameters: [
      multiplier("torqueMultiplier", "Engine torque", "Changes the amount of rotational force produced by the engine."),
      parameter("compression", "Compression efficiency", "Reduced compression lowers combustion efficiency and available power."),
      multiplier("frictionMultiplier", "Internal friction", "Changes resistance between moving engine components."),
      parameter("damage", "Engine damage", "Reduces the engine's ability to operate normally."),
    ],
  },
  {
    id: "battery",
    label: "Battery & electrical",
    icon: BatteryCharging,
    parameters: [
      parameter("initialCharge", "Battery charge", "Available electrical energy for starting and operating electrical systems."),
      parameter("condition", "Battery condition", "Affects the battery's ability to deliver and retain electrical energy."),
      parameter("starterEfficiency", "Starter efficiency", "Controls how effectively the starter motor cranks the engine."),
      parameter("alternatorEfficiency", "Alternator efficiency", "Controls how effectively the battery is charged while the engine runs."),
      parameter("parasiticDrain", "Electrical drain", "Simulates unwanted electrical consumption."),
    ],
  },
  {
    id: "ignition",
    label: "Spark plugs & ignition",
    icon: Zap,
    parameters: [
      parameter("cylinder1", "Cylinder 1 ignition", "Controls ignition reliability in cylinder one."),
      parameter("cylinder2", "Cylinder 2 ignition", "Controls ignition reliability in cylinder two."),
      parameter("cylinder3", "Cylinder 3 ignition", "Controls ignition reliability in cylinder three."),
      parameter("cylinder4", "Cylinder 4 ignition", "Controls ignition reliability in cylinder four."),
      parameter("timingOffset", "Ignition timing offset", "Changes when combustion begins relative to piston position.", {
        min: -20, max: 20, step: 1, unit: "°", scale: 1,
      }),
    ],
  },
  {
    id: "transmission",
    label: "Transmission & clutch",
    icon: Cog,
    parameters: [
      parameter("clutchEfficiency", "Clutch efficiency", "Reduced efficiency allows engine RPM to rise without equivalent wheel torque."),
      parameter("efficiency", "Transmission efficiency", "Controls additional torque losses inside the transmission."),
      parameter("shiftDelay", "Gear shift delay", "Controls how long a gear change takes.", {
        min: 0, max: 2, step: 0.05, unit: "s", scale: 1,
      }),
      parameter("fluidLeak", "Transmission fluid leak", "Simulates progressive loss of transmission fluid."),
    ],
  },
  {
    id: "drivetrain",
    label: "Drivetrain",
    icon: GitBranch,
    parameters: [
      parameter("differentialEfficiency", "Differential efficiency", "Controls torque transfer through the differential."),
      parameter("driveshaftCondition", "Driveshaft condition", "Affects the transfer of rotational force to driven wheels."),
      parameter("cvJointCondition", "CV joint condition", "Simulates wear affecting torque delivery and mechanical vibration."),
    ],
  },
  {
    id: "tyres",
    label: "Tyres",
    icon: CircleDot,
    perWheel: true,
    parameters: [
      parameter("initialPressure", "Tyre pressure", "Changes tyre deformation, rolling resistance and handling.", {
        min: 0, max: 50, step: 1, unit: "PSI", scale: 1,
      }),
      parameter("tread", "Tread condition", "Affects available traction, particularly on slippery surfaces."),
      multiplier("gripMultiplier", "Tyre grip", "Adjusts the amount of tyre traction available."),
      parameter("puncture", "Puncture severity", "Controls the rate at which the tyre loses pressure."),
    ],
  },
  {
    id: "axles",
    label: "Wheels & axles",
    icon: Circle,
    perWheel: true,
    parameters: [
      parameter("bearingCondition", "Bearing condition", "Worn bearings increase rotational resistance and mechanical noise."),
      parameter("axleDamage", "Axle damage", "Affects wheel stability and torque transfer."),
      parameter("imbalance", "Wheel imbalance", "Produces vibration that increases with wheel speed."),
      parameter("rimDamage", "Rim damage", "Simulates distortion affecting wheel rotation."),
    ],
  },
  {
    id: "suspension",
    label: "Suspension",
    icon: Waves,
    perWheel: true,
    parameters: [
      multiplier("stiffnessMultiplier", "Spring stiffness", "Controls how strongly suspension resists compression."),
      multiplier("dampingMultiplier", "Shock damping", "Controls how quickly suspension oscillations settle."),
      multiplier("travelMultiplier", "Suspension travel", "Controls the available suspension movement."),
      parameter("springDamage", "Spring damage", "Reduces effective spring support."),
    ],
  },
  {
    id: "steering",
    label: "Steering",
    icon: Compass,
    parameters: [
      parameter("assistance", "Power steering assistance", "Controls the level of steering assistance."),
      parameter("backlash", "Steering backlash", "Introduces unwanted free movement in the steering system.", {
        min: 0, max: 20, step: 1, unit: "°", scale: 1,
      }),
      parameter("toeOffset", "Toe alignment", "Changes wheel alignment relative to the direction of travel.", {
        min: -5, max: 5, step: 0.1, unit: "°", scale: 1,
      }),
      parameter("maxAngle", "Maximum steering angle", "Controls the maximum turning angle of the front wheels.", {
        min: 10, max: 50, step: 1, unit: "°", scale: 1,
      }),
    ],
  },
  {
    id: "brakes",
    label: "Brakes",
    icon: Disc,
    perWheel: true,
    parameters: [
      parameter("efficiency", "Brake efficiency", "Controls braking torque at the selected wheel."),
      parameter("padCondition", "Brake pad condition", "Simulates deterioration of braking components."),
      parameter("caliperSeizure", "Caliper seizure", "Introduces persistent braking resistance."),
    ],
  },
  {
    id: "hydraulics",
    label: "Brake hydraulics",
    icon: Gauge,
    parameters: [
      parameter("initialBrakeFluid", "Brake fluid level", "Represents available hydraulic brake fluid."),
      parameter("brakeFluidLeak", "Brake fluid leak", "Simulates progressive loss of hydraulic fluid."),
      parameter("brakePressure", "Hydraulic pressure", "Controls the ability to transfer braking input into braking force."),
    ],
  },
  {
    id: "cooling",
    label: "Cooling system",
    icon: Thermometer,
    parameters: [
      parameter("initialCoolant", "Coolant level", "Controls the amount of coolant available to carry heat away from the engine."),
      parameter("radiatorEfficiency", "Radiator efficiency", "Controls heat transfer from coolant to surrounding air."),
      parameter("pumpEfficiency", "Water pump efficiency", "Controls coolant circulation."),
      parameter("fanEfficiency", "Cooling fan efficiency", "Controls cooling airflow, especially while stationary."),
      parameter("coolantLeak", "Coolant leak", "Simulates progressive coolant loss."),
    ],
  },
  {
    id: "lubrication",
    label: "Lubrication",
    icon: Droplets,
    parameters: [
      parameter("initialOil", "Engine oil level", "Controls the amount of lubricant available inside the engine."),
      parameter("pumpEfficiency", "Oil pump efficiency", "Controls oil circulation and pressure."),
      parameter("oilLeak", "Oil leak", "Simulates progressive engine oil loss."),
    ],
  },
  {
    id: "fuel",
    label: "Fuel system",
    icon: Fuel,
    parameters: [
      parameter("initialFuel", "Fuel level", "Controls available fuel."),
      parameter("pumpEfficiency", "Fuel pump efficiency", "Controls fuel delivery to the engine."),
      parameter("injectorEfficiency", "Injector efficiency", "Controls how effectively fuel is delivered into combustion chambers."),
      parameter("fuelLeak", "Fuel leak", "Simulates progressive loss of fuel."),
    ],
  },
  {
    id: "intake",
    label: "Intake & exhaust",
    icon: Wind,
    parameters: [
      parameter("airRestriction", "Air filter restriction", "Restricts airflow into the engine."),
      parameter("vacuumLeak", "Vacuum leak", "Introduces unmetered air into the intake system."),
      parameter("exhaustRestriction", "Exhaust restriction", "Restricts exhaust gas flow and reduces engine performance."),
      parameter("exhaustLeak", "Exhaust leak", "Allows exhaust gases to escape before reaching the normal outlet."),
    ],
  },
];