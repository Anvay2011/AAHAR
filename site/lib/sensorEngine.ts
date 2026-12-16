import { 
  BatchItem, 
  SensorPoint, 
  Gen1GasPoint, 
  CalibrationProfile, 
  AuditBlock, 
  KitchenNode 
} from "./types";

/**
 * Normalization abstraction engine:
 * Obfuscates internal hardware telemetry (raw voltages, ppm, coefficients)
 * and returns public-safe normalized indices.
 */
export function calculateNormalizedFreshness(
  impedanceZ: number,
  baseImpedance: number,
  ph: number,
  basePh: number,
  tempC: number,
  elapsedHours: number
): { afiScore: number; status: "fresh" | "caution" | "critical"; statusLabel: string; windowHours: number } {
  // Delta impedance from baseline
  const zDeviation = Math.abs(impedanceZ - baseImpedance) / baseImpedance;
  const phDrop = Math.max(0, basePh - ph);
  
  // Composite score calculation (0 - 100)
  let score = 100 - (zDeviation * 110) - (phDrop * 18) - (elapsedHours * 3.5);
  if (tempC > 60 || tempC < 10) {
    // Thermal safe holding zone penalty reduction
    score += 5;
  } else if (tempC >= 25 && tempC <= 45) {
    // Danger microbial growth zone penalty
    score -= 12;
  }
  
  const afiScore = Math.max(12, Math.min(99, Math.round(score)));
  
  let status: "fresh" | "caution" | "critical";
  let statusLabel: string;
  let windowHours: number;

  if (afiScore >= 80) {
    status = "fresh";
    statusLabel = "Within range";
    windowHours = Math.max(3.5, 6 - elapsedHours);
  } else if (afiScore >= 55) {
    status = "caution";
    statusLabel = "Serve within 2 hours";
    windowHours = Math.max(0.5, 2.2 - elapsedHours * 0.4);
  } else {
    status = "critical";
    statusLabel = "On hold: deviation flagged";
    windowHours = 0;
  }

  return {
    afiScore,
    status,
    statusLabel,
    windowHours: Number(windowHours.toFixed(1)),
  };
}

export const CALIBRATION_PROFILES: CalibrationProfile[] = [
  {
    dishKey: "khichdi",
    name: "Moong dal khichdi",
    baseImpedanceKohm: 41.5,
    driftThresholdPct: 18.0,
    basePh: 6.35,
    criticalPhDrop: 0.85,
    optimalTempRange: [65, 85],
    rSquaredFit: 0.942,
    labPlateCorrelationDate: "2026-10-18",
    sampleCount: 320,
  },
  {
    dishKey: "dal_fry",
    name: "Toor dal fry",
    baseImpedanceKohm: 38.4,
    driftThresholdPct: 15.0,
    basePh: 6.10,
    criticalPhDrop: 0.70,
    optimalTempRange: [60, 80],
    rSquaredFit: 0.961,
    labPlateCorrelationDate: "2026-10-24",
    sampleCount: 410,
  },
  {
    dishKey: "jeera_rice",
    name: "Jeera rice",
    baseImpedanceKohm: 44.2,
    driftThresholdPct: 22.0,
    basePh: 6.65,
    criticalPhDrop: 0.95,
    optimalTempRange: [65, 85],
    rSquaredFit: 0.928,
    labPlateCorrelationDate: "2026-10-12",
    sampleCount: 285,
  },
  {
    dishKey: "sambar",
    name: "Sambar",
    baseImpedanceKohm: 36.1,
    driftThresholdPct: 16.5,
    basePh: 5.45,
    criticalPhDrop: 0.55,
    optimalTempRange: [65, 80],
    rSquaredFit: 0.954,
    labPlateCorrelationDate: "2026-11-01",
    sampleCount: 375,
  },
  {
    dishKey: "curd_rice",
    name: "Curd rice",
    baseImpedanceKohm: 42.6,
    driftThresholdPct: 28.0,
    basePh: 4.50,
    criticalPhDrop: 0.40,
    optimalTempRange: [4, 15],
    rSquaredFit: 0.912,
    labPlateCorrelationDate: "2026-10-29",
    sampleCount: 195,
  },
  {
    dishKey: "paneer_masala",
    name: "Paneer butter masala",
    baseImpedanceKohm: 33.8,
    driftThresholdPct: 14.0,
    basePh: 5.80,
    criticalPhDrop: 0.60,
    optimalTempRange: [65, 85],
    rSquaredFit: 0.967,
    labPlateCorrelationDate: "2026-10-20",
    sampleCount: 240,
  },
];

export const INITIAL_BATCHES: BatchItem[] = [
  {
    id: "batch-402",
    batchCode: "KHC-2026-402",
    dishName: "Moong Dal Khichdi (Vegetable)",
    dishCategory: "Rice & Grains",
    location: "Bengaluru Central Hub 01 — Yeshwanthpur",
    kitchenNodeId: "NODE-BLR-01",
    preparedAt: "2026-11-06T09:30:00+05:30",
    dispatchAt: "2026-11-06T11:15:00+05:30",
    targetConsumptionBy: "2026-11-06T14:30:00+05:30",
    servingsCount: 1450,
    vesselId: "Vessel-04 (Insulated 180L)",
    depthMm: 152,
    afiScore: 94,
    status: "fresh",
    statusLabel: "Within range",
    consumptionWindowHours: 3.5,
    consumptionWindowMinutes: 210,
    isClearanceGranted: true,
    clearanceStandard: "PM-POSHAN batch, simulated",
    photographHash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    blockHash: "a7d9f2e4b109867c4e5f210d33e9b01289cf301a2c3d4e5f6a7b8c9d0e1f2a3b",
    inspectorName: "Demo supervisor 1",
  },
  {
    id: "batch-314",
    batchCode: "DAL-2026-314",
    dishName: "Yellow Toor Dal Tadka",
    dishCategory: "Lentils / Dal",
    location: "Bengaluru East Hub 02 — Indiranagar",
    kitchenNodeId: "NODE-BLR-02",
    preparedAt: "2026-11-06T10:00:00+05:30",
    dispatchAt: "2026-11-06T11:45:00+05:30",
    targetConsumptionBy: "2026-11-06T15:00:00+05:30",
    servingsCount: 920,
    vesselId: "Vessel-02 (Steam Jacketed 120L)",
    depthMm: 135,
    afiScore: 89,
    status: "fresh",
    statusLabel: "Within range",
    consumptionWindowHours: 2.8,
    consumptionWindowMinutes: 168,
    isClearanceGranted: true,
    clearanceStandard: "Midday Meal Scheme Quality Matrix",
    photographHash: "9f83c68c2d1b72a937a44f77c3e3e00cfb858f27807b5ef0e816a75f284e3ceb",
    blockHash: "4b6c8d0e1f2a3b5c7d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c",
    inspectorName: "Demo supervisor 2",
  },
  {
    id: "batch-108",
    batchCode: "RCE-2026-108",
    dishName: "Steamed Jeera Rice",
    dishCategory: "Rice & Grains",
    location: "Bengaluru South Hub 03 — Jayanagar",
    kitchenNodeId: "NODE-BLR-03",
    preparedAt: "2026-11-06T10:45:00+05:30",
    dispatchAt: "2026-11-06T12:00:00+05:30",
    targetConsumptionBy: "2026-11-06T15:30:00+05:30",
    servingsCount: 1600,
    vesselId: "Vessel-01 (Insulated Drum 200L)",
    depthMm: 88,
    afiScore: 92,
    status: "fresh",
    statusLabel: "Within range",
    consumptionWindowHours: 3.2,
    consumptionWindowMinutes: 192,
    isClearanceGranted: true,
    clearanceStandard: "Institutional Safe Standard",
    photographHash: "a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0",
    blockHash: "8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d",
    inspectorName: "Demo supervisor 3",
  },
  {
    id: "batch-520",
    batchCode: "SMB-2026-520",
    dishName: "Vegetable Drumstick Sambar",
    dishCategory: "Curry / Gravy",
    location: "Bengaluru West Hub 04 — Rajajinagar",
    kitchenNodeId: "NODE-BLR-04",
    preparedAt: "2026-11-06T08:15:00+05:30",
    dispatchAt: "2026-11-06T10:30:00+05:30",
    targetConsumptionBy: "2026-11-06T13:45:00+05:30",
    servingsCount: 850,
    vesselId: "Vessel-07 (Thermal Vat 150L)",
    depthMm: 121,
    afiScore: 68,
    status: "caution",
    statusLabel: "Serve within 1.5 hours",
    consumptionWindowHours: 1.4,
    consumptionWindowMinutes: 84,
    isClearanceGranted: true,
    clearanceStandard: "Priority Distribution Warning",
    photographHash: "5d41402abc4b2a76b9719d911017c5922338e937d5a0c3b88523c10a4f5fbc7a",
    blockHash: "1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b",
    inspectorName: "Demo supervisor 4",
  },
  {
    id: "batch-219",
    batchCode: "CUR-2026-219",
    dishName: "Paneer Makhani Gravy",
    dishCategory: "Curry / Gravy",
    location: "Whitefield Cloud Kitchen Unit 08",
    kitchenNodeId: "NODE-WFD-08",
    preparedAt: "2026-11-06T07:45:00+05:30",
    dispatchAt: "2026-11-06T09:30:00+05:30",
    targetConsumptionBy: "2026-11-06T13:00:00+05:30",
    servingsCount: 420,
    vesselId: "Vessel-08 (Stainless Kettle 80L)",
    depthMm: 133,
    afiScore: 48,
    status: "critical",
    statusLabel: "On hold: deviation flagged",
    consumptionWindowHours: 0,
    consumptionWindowMinutes: 0,
    isClearanceGranted: false,
    clearanceStandard: "Hold Notice: Bio-impedance shift exceeded 18%",
    photographHash: "c0535e4be2b79ffd93291305436bf889314e4a3faec05ecffcbb7ef31ad41571",
    blockHash: "f1e2d3c4b5a697887766554433221100ffeeddccbbaa99887766554433221100",
    inspectorName: "Demo supervisor 5",
  },
  {
    id: "batch-612",
    batchCode: "CRD-2026-612",
    dishName: "South Indian Curd Rice with Tadka",
    dishCategory: "Dairy / Dessert",
    location: "Mysuru Hub 01 — Saraswathipuram",
    kitchenNodeId: "NODE-MYS-01",
    preparedAt: "2026-11-06T10:15:00+05:30",
    dispatchAt: "2026-11-06T11:30:00+05:30",
    targetConsumptionBy: "2026-11-06T16:00:00+05:30",
    servingsCount: 1100,
    vesselId: "Vessel-03 (Chilled Dispenser 150L)",
    depthMm: 72,
    afiScore: 96,
    status: "fresh",
    statusLabel: "Within range",
    consumptionWindowHours: 4.8,
    consumptionWindowMinutes: 288,
    isClearanceGranted: true,
    clearanceStandard: "Dairy & Probiotic Safety Baseline",
    photographHash: "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824",
    blockHash: "9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b",
    inspectorName: "Demo supervisor 6",
  },
];

export const KITCHEN_NODES: KitchenNode[] = [
  {
    id: "NODE-BLR-01",
    name: "Bengaluru Central Midday Hub (Yeshwanthpur)",
    type: "Midday Meal Central Hub",
    city: "Bengaluru",
    region: "Karnataka North",
    activeVessels: 16,
    batchesToday: 24,
    complianceRatePct: 98.4,
    anomalyAlerts: 0,
    lastReadingTime: "4 min ago",
    coordinates: [13.0280, 77.5385],
  },
  {
    id: "NODE-BLR-02",
    name: "Bengaluru East Kitchen Hub (Indiranagar)",
    type: "Midday Meal Central Hub",
    city: "Bengaluru",
    region: "Karnataka Central",
    activeVessels: 12,
    batchesToday: 18,
    complianceRatePct: 96.8,
    anomalyAlerts: 0,
    lastReadingTime: "9 min ago",
    coordinates: [12.9784, 77.6408],
  },
  {
    id: "NODE-BLR-03",
    name: "Bengaluru South Distribution Kitchen (Jayanagar)",
    type: "Midday Meal Central Hub",
    city: "Bengaluru",
    region: "Karnataka South",
    activeVessels: 14,
    batchesToday: 22,
    complianceRatePct: 99.1,
    anomalyAlerts: 0,
    lastReadingTime: "2 min ago",
    coordinates: [12.9299, 77.5824],
  },
  {
    id: "NODE-BLR-04",
    name: "Bengaluru West Cluster Hub (Rajajinagar)",
    type: "Midday Meal Central Hub",
    city: "Bengaluru",
    region: "Karnataka West",
    activeVessels: 10,
    batchesToday: 15,
    complianceRatePct: 94.2,
    anomalyAlerts: 1,
    lastReadingTime: "11 min ago",
    coordinates: [12.9915, 77.5526],
  },
  {
    id: "NODE-WFD-08",
    name: "Whitefield Cloud Kitchen Network Unit 08",
    type: "Cloud Kitchen Cluster",
    city: "Bengaluru",
    region: "East Corridor",
    activeVessels: 8,
    batchesToday: 32,
    complianceRatePct: 88.5,
    anomalyAlerts: 1,
    lastReadingTime: "14 min ago",
    coordinates: [12.9698, 77.7499],
  },
  {
    id: "NODE-MYS-01",
    name: "Mysuru Saraswathipuram Central Kitchen",
    type: "Midday Meal Central Hub",
    city: "Mysuru",
    region: "Southern Karnataka",
    activeVessels: 12,
    batchesToday: 16,
    complianceRatePct: 99.5,
    anomalyAlerts: 0,
    lastReadingTime: "6 min ago",
    coordinates: [12.3021, 76.6346],
  },
];

/**
 * High-fidelity time series telemetry for a selected dish
 * Represents 6 hours of holding with 12 measurement points
 */
export function generateSensorTelemetry(dishKey: string): {
  sensorPoints: SensorPoint[];
  gen1Points: Gen1GasPoint[];
} {
  const profile = CALIBRATION_PROFILES.find((p) => p.dishKey === dishKey) || CALIBRATION_PROFILES[0];
  const sensorPoints: SensorPoint[] = [];
  const gen1Points: Gen1GasPoint[] = [];

  const baseZ = profile.baseImpedanceKohm;
  const basePh = profile.basePh;

  for (let step = 0; step <= 12; step++) {
    const minutes = step * 30; // 0 to 360 mins (6 hours)
    const hours = minutes / 60;

    // Normal biological degradation curve for impedance (gradual drop as cellular membrane ion permeability increases)
    const zDrop = (hours * hours * 0.28) + (hours * 0.45);
    const zReal = Math.max(16.5, Number((baseZ - zDrop + Math.sin(step * 0.8) * 0.4).toFixed(2)));
    const zImag = Number((zReal * 0.32 - (hours * 0.2)).toFixed(2));
    const phaseAngle = Number((-1 * Math.atan2(zImag, zReal) * (180 / Math.PI)).toFixed(1));

    // pH drop curve (lactic / enzymatic acidification)
    const ph = Math.max(4.2, Number((basePh - (hours * 0.08) - (hours > 3 ? (hours - 3) * 0.12 : 0)).toFixed(2)));

    // Temperature degradation (cooling down from 75C holding toward ambient 28C)
    const temp = Math.max(34, Number((76 * Math.exp(-hours * 0.22) + 2.5).toFixed(1)));

    // Bacterial plate count log CFU/g (starts at 2.1 log, stays low for 3 hours, then exponential growth phase)
    const cfuLog = hours < 2.5 ? 2.1 + hours * 0.15 : 2.5 + Math.pow(hours - 2.5, 1.8) * 0.95;
    const bacterialCfuPerG = Math.round(Math.pow(10, cfuLog));

    const isAnomaly = hours > 4.5 || zReal < (baseZ * (1 - profile.driftThresholdPct / 100));

    sensorPoints.push({
      timeOffsetMin: minutes,
      impedanceRealKohm: zReal,
      impedanceImagKohm: zImag,
      phaseAngleDeg: phaseAngle,
      phValue: ph,
      tempCelsius: temp,
      bacterialCfuPerG,
      isAnomaly,
    });

    // Gen-1 Gas Sensor simulation (MQ-135, Ammonia, VOCs above vessel)
    // Note: swamped by steam and boiling aroma initially, then unstable noise!
    const steamInterference = Math.max(0, 45 * Math.exp(-hours * 0.5));
    const nh3 = Math.round(14 + steamInterference + (hours > 3.5 ? Math.pow(hours - 3.5, 2.1) * 8 : Math.sin(step) * 3));
    const voc = Math.round(180 + steamInterference * 6 + (hours > 3 ? (hours - 3) * 45 : Math.cos(step) * 15));
    const ch4 = Math.round(8 + (hours > 4 ? (hours - 4) * 6 : Math.sin(step * 1.5) * 2));

    gen1Points.push({
      timeOffsetMin: minutes,
      nh3Ppm: Math.max(5, nh3),
      vocPpm: Math.max(40, voc),
      ch4Ppm: Math.max(2, ch4),
      headspaceTempC: Math.round(temp * 0.65 + 16),
      headspaceHumidityPct: Math.min(99, Math.round(88 - hours * 6 + Math.sin(step) * 4)),
    });
  }

  return { sensorPoints, gen1Points };
}

export const INITIAL_AUDIT_BLOCKS: AuditBlock[] = [
  {
    blockIndex: 10482,
    timestamp: "2026-11-06T10:48:12+05:30",
    batchCode: "KHC-2026-402",
    vesselId: "V04",
    sampleDepthMm: 152,
    impedanceZ: 38.4,
    ph: 6.28,
    tempC: 71.4,
    previousHash: "8b7e2a901f4c3b6d5e8a7f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c",
    currentHash: "a7d9f2e4b109867c4e5f210d33e9b01289cf301a2c3d4e5f6a7b8c9d0e1f2a3b",
    operatorId: "Demo operator 1",
    gpsCoords: "13.0280° N, 77.5385° E",
    tamperVerified: true,
  },
  {
    blockIndex: 10481,
    timestamp: "2026-11-06T10:15:40+05:30",
    batchCode: "DAL-2026-314",
    vesselId: "V02",
    sampleDepthMm: 135,
    impedanceZ: 37.6,
    ph: 6.05,
    tempC: 68.2,
    previousHash: "3f1a2b5c7d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a",
    currentHash: "8b7e2a901f4c3b6d5e8a7f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c",
    operatorId: "Demo operator 2",
    gpsCoords: "12.9784° N, 77.6408° E",
    tamperVerified: true,
  },
  {
    blockIndex: 10480,
    timestamp: "2026-11-06T09:42:18+05:30",
    batchCode: "RCE-2026-108",
    vesselId: "V01",
    sampleDepthMm: 88,
    impedanceZ: 43.8,
    ph: 6.60,
    tempC: 74.0,
    previousHash: "e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4",
    currentHash: "3f1a2b5c7d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a",
    operatorId: "Demo operator 3",
    gpsCoords: "12.9299° N, 77.5824° E",
    tamperVerified: true,
  },
  {
    blockIndex: 10479,
    timestamp: "2026-11-06T09:05:04+05:30",
    batchCode: "SMB-2026-520",
    vesselId: "V07",
    sampleDepthMm: 121,
    impedanceZ: 32.2,
    ph: 5.30,
    tempC: 62.5,
    previousHash: "9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b",
    currentHash: "e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4",
    operatorId: "Demo operator 4",
    gpsCoords: "12.9915° N, 77.5526° E",
    tamperVerified: true,
  },
];

