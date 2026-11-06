export type FreshnessStatus = "fresh" | "caution" | "critical";

export interface BatchItem {
  id: string;
  batchCode: string;
  dishName: string;
  dishCategory: "Lentils / Dal" | "Rice & Grains" | "Curry / Gravy" | "Dairy / Dessert" | "Fresh Produce";
  location: string;
  kitchenNodeId: string;
  preparedAt: string; // ISO string
  dispatchAt: string;
  targetConsumptionBy: string;
  servingsCount: number;
  vesselId: string;
  depthMm: number;
  
  // Public normalized metrics (AFI: AAHAR Freshness Index 0-100)
  afiScore: number;
  status: FreshnessStatus;
  statusLabel: string;
  consumptionWindowHours: number;
  consumptionWindowMinutes: number;
  isClearanceGranted: boolean;
  clearanceStandard: string;
  photographHash: string;
  blockHash: string;
  inspectorName: string;
}

export interface SensorPoint {
  timeOffsetMin: number;
  impedanceRealKohm: number; // Z' in kΩ
  impedanceImagKohm: number; // Z'' in kΩ
  phaseAngleDeg: number;
  phValue: number;
  tempCelsius: number;
  bacterialCfuPerG: number; // Colony Forming Units / g (log scale)
  isAnomaly: boolean;
}

export interface Gen1GasPoint {
  timeOffsetMin: number;
  nh3Ppm: number;
  vocPpm: number;
  ch4Ppm: number;
  headspaceTempC: number;
  headspaceHumidityPct: number;
}

export interface CalibrationProfile {
  dishKey: string;
  name: string;
  baseImpedanceKohm: number;
  driftThresholdPct: number;
  basePh: number;
  criticalPhDrop: number;
  optimalTempRange: [number, number];
  rSquaredFit: number;
  labPlateCorrelationDate: string;
  sampleCount: number;
}

export interface AuditBlock {
  blockIndex: number;
  timestamp: string;
  batchCode: string;
  vesselId: string;
  sampleDepthMm: number;
  impedanceZ: number;
  ph: number;
  tempC: number;
  previousHash: string;
  currentHash: string;
  operatorId: string;
  gpsCoords: string;
  tamperVerified: boolean;
}

export interface KitchenNode {
  id: string;
  name: string;
  type: "Midday Meal Central Hub" | "Cloud Kitchen Cluster" | "Commercial Hotel" | "Institutional Canteen";
  city: string;
  region: string;
  activeVessels: number;
  batchesToday: number;
  complianceRatePct: number;
  anomalyAlerts: number;
  lastReadingTime: string;
  coordinates: [number, number]; // lat, lng
}

