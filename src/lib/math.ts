/**
 * Mathematical models for WBGT (Wet Bulb Globe Temperature) and Worker Heat Risk Scoring.
 */

export interface RiskEvaluation {
  score: number;       // 1 - 100
  category: 'NORMAL' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  wbgt: number;        // Calculated WBGT in °C
}

/**
 * Calculates an approximation of the Wet-Bulb Globe Temperature (WBGT) in the shade.
 * Formula uses dry-bulb Temperature and Relative Humidity.
 * 
 * e = (RH / 100) * 6.105 * exp((17.27 * T) / (237.7 + T))  (water vapor pressure)
 * WBGT = 0.567 * T + 0.393 * e + 3.94
 * 
 * @param tempC Dry-bulb temperature in Celsius
 * @param humidityPct Relative humidity in percentage (0 - 100)
 */
export function calculateWBGT(tempC: number, humidityPct: number): number {
  // Clamp inputs
  const T = Math.max(-10, Math.min(60, tempC));
  const RH = Math.max(0, Math.min(100, humidityPct));

  // Water vapor pressure (hPa)
  const e = (RH / 100) * 6.105 * Math.exp((17.27 * T) / (237.7 + T));
  
  // WBGT estimation
  const wbgt = 0.567 * T + 0.393 * e + 3.94;
  
  return parseFloat(wbgt.toFixed(1));
}

/**
 * Calculates a personalized heat risk score (1 - 100) based on environmental factors,
 * workload intensity (Job Type), and time exposed to heat.
 * 
 * @param tempC Current temperature in Celsius
 * @param humidityPct Current relative humidity (0 - 100)
 * @param jobType The type of work
 * @param exposureMinutes Number of minutes of continuous heat exposure without a break
 */
export function calculateRiskScore(
  tempC: number,
  humidityPct: number,
  jobType: string,
  exposureMinutes: number = 0
): RiskEvaluation {
  const wbgt = calculateWBGT(tempC, humidityPct);

  // Job Modifier based on energy expenditure (Workload Intensity)
  let jobMod = 0;
  switch (jobType) {
    case 'Construction':
    case 'Labour':
      jobMod = 12; // Heavy workload, high metabolic rate
      break;
    case 'Agriculture':
      jobMod = 10; // High sun exposure + physical activity
      break;
    case 'Mining':
      jobMod = 15; // Extreme conditions (confinement/infrared heat)
      break;
    case 'Delivery':
      jobMod = 6;  // Constant outdoor solar exposure, moderate work
      break;
    case 'Supervisor':
    case 'Inspector':
      jobMod = 2;  // Light walking, outdoor exposure
      break;
    default:
      jobMod = 0;  // Standard office or very light indoor work
  }

  // Exposure Modifier: Increases risk by +2 for every 15 minutes of work without a break.
  // We cap this at +15.
  const exposureMod = Math.min(15, Math.floor(exposureMinutes / 15) * 2.5);

  // Base scaling: WBGT * 2.2 maps a dangerous WBGT of 32°C to ~70 base score.
  // With Job and Exposure modifiers, it reaches critical levels (>75).
  let score = (wbgt * 2.1) + jobMod + exposureMod;
  
  // Clamping score between 1 and 100
  score = Math.max(1, Math.min(100, Math.round(score)));

  // Categorization
  let category: RiskEvaluation['category'] = 'NORMAL';
  if (score >= 75) {
    category = 'CRITICAL';
  } else if (score >= 55) {
    category = 'HIGH';
  } else if (score >= 35) {
    category = 'MODERATE';
  }

  return {
    score,
    category,
    wbgt
  };
}
