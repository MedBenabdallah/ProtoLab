import { CadParams, MechanicalStats, Template3D } from '../types/cad';

export const MAX_SERVO_TORQUE_NM = 0.1765; // ~1.8 kg*cm for standard SG90
const PLA_DENSITY_G_PER_MM3 = 0.00125; // 1.25 g/cm3 standard 3D printing PLA
const ARM_WIDTH_MM = 22; // Average arm profile width

export function computeMechanicalStats(
  params: CadParams,
  template: Template3D = 'smart_barrier'
): MechanicalStats {
  const { armLengthMm, armThicknessMm, payloadGrams } = params;

  const isRover = template === 'rover_obstacle' || template === 'rover_line_follower';
  const isSevenSeg = template === 'seven_segment_counter';

  let totalMassGrams: number;
  let torqueNm: number;
  let recommendation: string | undefined;

  if (isSevenSeg) {
    // 7-Segment Counter Stand & Power Metrics:
    totalMassGrams = Math.round(85 + payloadGrams * 0.4);
    // Virtual torque / actuation force rating: 1.6 N tactile switch rating
    torqueNm = 0.016;
    const currentMilliAmps = Math.round(25 + 7 * 13.6); // MCU + all 7 active segments
    const torqueRatioPercent = Math.round((currentMilliAmps / 200) * 100); // % of Arduino Uno 5V 200mA rail

    return {
      totalMassGrams,
      requiredTorqueNm: torqueNm,
      maxServoTorqueNm: MAX_SERVO_TORQUE_NM,
      torqueRatioPercent,
      status: 'nominal',
      recommendation: `Courant LED total nominal (${currentMilliAmps} mA sous 5V). Résistances de limitation 220Ω protégeant les sorties numériques.`
    };
  }

  if (isRover) {
    // For Rovers:
    // armLengthMm represents wheel diameter D (e.g. 60mm - 120mm)
    // payloadGrams represents battery + chassis mass (e.g. 150g - 400g)
    const wheelDiameterMm = Math.max(40, armLengthMm * 0.6);
    const chassisMassGrams = 180 + payloadGrams;
    totalMassGrams = Math.round(chassisMassGrams);

    // Motor start torque required to overcome ground friction (mu ~ 0.35 on rubber):
    // tau = (mu * (totalMass / 2) * g * (D / 2))
    const mu = 0.35;
    torqueNm = (mu * (totalMassGrams * 0.5) * 9.81 * 1e-3) * ((wheelDiameterMm * 0.5) * 1e-3);

    const torqueRatioPercent = Math.min(Math.round((torqueNm / MAX_SERVO_TORQUE_NM) * 100), 200);
    let status: 'nominal' | 'warning' | 'overload' = 'nominal';

    if (torqueRatioPercent > 100) {
      status = 'overload';
      recommendation = `Risque de calage des motoréducteurs (${torqueRatioPercent}%). Réduisez la masse embarquée ou le diamètre des roues.`;
    } else if (torqueRatioPercent > 70) {
      status = 'warning';
      recommendation = `Couple d'adhérence élevé (${torqueRatioPercent}%). Consommation de batterie importante au démarrage.`;
    } else {
      status = 'nominal';
      recommendation = `Couple de traction nominal idéal pour rover autonome (${torqueRatioPercent}%).`;
    }

    return {
      totalMassGrams,
      requiredTorqueNm: Number(torqueNm.toFixed(4)),
      maxServoTorqueNm: MAX_SERVO_TORQUE_NM,
      torqueRatioPercent,
      status,
      recommendation
    };
  }

  // Standard Lever Arm (Smart Barrier / Robotic Arm)
  const effectiveInfill = 0.45; // Shells + infill
  const armVolumeMm3 = armLengthMm * ARM_WIDTH_MM * armThicknessMm * effectiveInfill;
  const armMassGrams = armVolumeMm3 * PLA_DENSITY_G_PER_MM3;
  totalMassGrams = Math.round(armMassGrams + payloadGrams);

  // Static gravity holding torque:
  // tau = (m_arm * (L/2) + m_payload * L) * g
  torqueNm = (armMassGrams * (armLengthMm / 2) + payloadGrams * armLengthMm) * (9.81 * 1e-6);
  const torqueRatioPercent = Math.min(Math.round((torqueNm / MAX_SERVO_TORQUE_NM) * 100), 200);

  let status: 'nominal' | 'warning' | 'overload' = 'nominal';

  if (torqueRatioPercent > 100) {
    status = 'overload';
    recommendation = `Surcharge moteur critique (${torqueRatioPercent}% du couple max). Réduisez la longueur (< ${Math.round(
      armLengthMm * 0.75
    )} mm) ou la charge pour éviter d'endommager les engrenages du micro-servo.`;
  } else if (torqueRatioPercent > 70) {
    status = 'warning';
    recommendation = `Charge élevée (${torqueRatioPercent}%). Le micro-servo risque d'échauffer en fonctionnement continu prolongé.`;
  } else {
    status = 'nominal';
    recommendation = 'Couple dans la plage nominale idéale du servomoteur.';
  }

  return {
    totalMassGrams,
    requiredTorqueNm: Number(torqueNm.toFixed(4)),
    maxServoTorqueNm: MAX_SERVO_TORQUE_NM,
    torqueRatioPercent,
    status,
    recommendation
  };
}
