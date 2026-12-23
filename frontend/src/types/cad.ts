export type Template3D =
  | 'smart_barrier'
  | 'robotic_arm_single'
  | 'rover_obstacle'
  | 'rover_line_follower'
  | 'seven_segment_counter';

export interface CadParams {
  armLengthMm: number;    // 60 - 300 mm (or wheel diameter / track width for rovers)
  mountHeightMm: number;  // 40 - 150 mm (or ground clearance for rovers)
  armThicknessMm: number; // 3 - 15 mm (or chassis thickness)
  payloadGrams: number;   // 0 - 200 g (or battery/chassis mass)
}

export interface PartBindings {
  servoPartId?: string;
  ledPartId?: string;
  ultrasonicPartId?: string;
  potentiometerPartId?: string;
  buttonPartId?: string;
}

export interface Assembly3DConfig {
  version: number;
  template: Template3D;
  params: CadParams;
  bindings: PartBindings;
}

export interface MechanicalStats {
  totalMassGrams: number;
  requiredTorqueNm: number;
  maxServoTorqueNm: number;
  torqueRatioPercent: number;
  status: 'nominal' | 'warning' | 'overload';
  recommendation?: string;
}
