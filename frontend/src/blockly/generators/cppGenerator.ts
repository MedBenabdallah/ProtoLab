import * as Blockly from 'blockly';

export function generateCppCode(workspace: Blockly.Workspace): string {
  const setupBlocks = workspace.getBlocksByType('arduino_setup_loop')[0];

  let hasServo = false;
  let hasUltrasonic = false;
  let servoPin = 10;

  // Inspect blocks in workspace
  workspace.getAllBlocks(false).forEach((block) => {
    if (block.type === 'arduino_servo_write') {
      hasServo = true;
      servoPin = block.getFieldValue('PIN') || 10;
    }
    if (block.type === 'arduino_read_ultrasonic') {
      hasUltrasonic = true;
    }
  });

  const lines: string[] = [];

  // Header and Inclusions
  lines.push('// ==============================================================================');
  lines.push('// Code Arduino généré automatiquement depuis l’Atelier Visuel Blockly');
  lines.push('// Plateforme Jumeau Numérique Mécatronique & Agentic MCP');
  lines.push('// ==============================================================================');
  lines.push('');

  if (hasServo) {
    lines.push('#include <Servo.h>');
    lines.push(`Servo barrierServo;`);
    lines.push(`const int SERVO_PIN = ${servoPin};`);
    lines.push('');
  }

  // Ultrasonic Helper Function if required
  if (hasUltrasonic) {
    lines.push('long measureUltrasonicCm(int trigPin, int echoPin) {');
    lines.push('  digitalWrite(trigPin, LOW);');
    lines.push('  delayMicroseconds(2);');
    lines.push('  digitalWrite(trigPin, HIGH);');
    lines.push('  delayMicroseconds(10);');
    lines.push('  digitalWrite(trigPin, LOW);');
    lines.push('  long duration = pulseIn(echoPin, HIGH, 30000);');
    lines.push('  if (duration == 0) return 400;');
    lines.push('  return duration / 58;');
    lines.push('}');
    lines.push('');
  }

  // Setup Function
  lines.push('void setup() {');
  lines.push('  Serial.begin(115200);');
  if (hasServo) {
    lines.push('  barrierServo.attach(SERVO_PIN);');
    lines.push('  barrierServo.write(0);');
  }

  // Extract setup block statements if present
  if (setupBlocks) {
    let current = setupBlocks.getInputTargetBlock('SETUP');
    while (current) {
      const code = generateStatementCode(current);
      if (code) lines.push('  ' + code);
      current = current.getNextBlock();
    }
  } else {
    // Default fallback setup
    lines.push('  pinMode(13, OUTPUT);');
    lines.push('  pinMode(9, OUTPUT);');
    lines.push('  pinMode(8, INPUT);');
  }

  lines.push('  delay(100);');
  lines.push('}');
  lines.push('');

  // Loop Function
  lines.push('void loop() {');
  if (setupBlocks) {
    let current = setupBlocks.getInputTargetBlock('LOOP');
    while (current) {
      const code = generateStatementCode(current);
      if (code) lines.push('  ' + code);
      current = current.getNextBlock();
    }
  } else {
    // Default smart barrier reactive loop
    lines.push('  long distance = measureUltrasonicCm(9, 8);');
    lines.push('  int targetAngle = (distance > 0 && distance < 20) ? 90 : 0;');
    lines.push('  int ledState = (distance > 0 && distance < 20) ? 1 : 0;');
    lines.push('');
    lines.push('  barrierServo.write(targetAngle);');
    lines.push('  digitalWrite(13, ledState ? HIGH : LOW);');
    lines.push('');
    lines.push('  // Émission de télémétrie JSON pour le jumeau numérique 3D');
    lines.push('  Serial.print("{\\"dist\\":");');
    lines.push('  Serial.print(distance);');
    lines.push('  Serial.print(",\\"angle\\":");');
    lines.push('  Serial.print(targetAngle);');
    lines.push('  Serial.print(",\\"led\\":");');
    lines.push('  Serial.print(ledState);');
    lines.push('  Serial.print(",\\"estop\\":false}\\n");');
    lines.push('  delay(200);');
  }

  lines.push('}');
  lines.push('');

  return lines.join('\n');
}

function generateStatementCode(block: Blockly.Block): string {
  switch (block.type) {
    case 'arduino_pin_mode': {
      const pin = block.getFieldValue('PIN');
      const mode = block.getFieldValue('MODE');
      return `pinMode(${pin}, ${mode});`;
    }
    case 'arduino_digital_write': {
      const pin = block.getFieldValue('PIN');
      const state = block.getFieldValue('STATE');
      return `digitalWrite(${pin}, ${state});`;
    }
    case 'arduino_servo_write': {
      const angle = '90';
      return `barrierServo.write(${angle});`;
    }
    case 'arduino_delay': {
      const ms = block.getFieldValue('MS');
      return `delay(${ms});`;
    }
    case 'arduino_tone': {
      const pin = block.getFieldValue('PIN');
      const freq = block.getFieldValue('FREQ');
      return `tone(${pin}, ${freq});`;
    }
    case 'arduino_telemetry_json': {
      return `Serial.print("{\\"dist\\":15,\\"angle\\":90,\\"led\\":1,\\"estop\\":false}\\n");`;
    }
    case 'module_avance_code': {
      return block.getFieldValue('RAW_CODE') + ';';
    }
    default:
      return '';
  }
}
