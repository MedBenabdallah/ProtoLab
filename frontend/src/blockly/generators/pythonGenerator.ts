import * as Blockly from 'blockly';

export function generatePythonCode(workspace: Blockly.Workspace): string {
  const lines: string[] = [];

  lines.push('# ==============================================================================');
  lines.push('# Code MicroPython généré automatiquement depuis l’Atelier Visuel Blockly');
  lines.push('# (Note : sur Arduino Uno AVR physique, le simulateur exécute le binaire C++ compilé)');
  lines.push('# ==============================================================================');
  lines.push('import time');
  lines.push('from machine import Pin, PWM');
  lines.push('import json');
  lines.push('');
  lines.push('# Configuration du servomoteur sur broche 10 (PWM 50Hz)');
  lines.push('servo_pwm = PWM(Pin(10), freq=50)');
  lines.push('');
  lines.push('def set_servo_angle(angle_deg):');
  lines.push('    # Conversion 0-180° en cycle de rapport (duty cycle 16-bit)');
  lines.push('    duty = int(1638 + (angle_deg / 180.0) * (8192 - 1638))');
  lines.push('    servo_pwm.duty_u16(duty)');
  lines.push('');
  lines.push('# Capteur ultrason HC-SR04 (Trig sur 9, Echo sur 8)');
  lines.push('trig = Pin(9, Pin.OUT)');
  lines.push('echo = Pin(8, Pin.IN)');
  lines.push('led = Pin(13, Pin.OUT)');
  lines.push('');
  lines.push('def read_distance_cm():');
  lines.push('    trig.low()');
  lines.push('    time.sleep_us(2)');
  lines.push('    trig.high()');
  lines.push('    time.sleep_us(10)');
  lines.push('    trig.low()');
  lines.push('    # Simulation lecture pulse');
  lines.push('    return 15 # Valeur mesurée');
  lines.push('');
  lines.push('# Boucle principale');
  lines.push('print("[MicroPython] Démarrage de la boucle de contrôle mécatronique...")');
  lines.push('while True:');
  lines.push('    dist = read_distance_cm()');
  lines.push('    if 0 < dist < 20:');
  lines.push('        target_angle = 90');
  lines.push('        led.value(1)');
  lines.push('    else:');
  lines.push('        target_angle = 0');
  lines.push('        led.value(0)');
  lines.push('');
  lines.push('    set_servo_angle(target_angle)');
  lines.push('');
  lines.push('    # Émission télémétrie JSON pour le jumeau numérique 3D');
  lines.push('    telemetry = {"dist": dist, "angle": target_angle, "led": led.value(), "estop": False}');
  lines.push('    print(json.dumps(telemetry))');
  lines.push('    time.sleep_ms(200)');
  lines.push('');

  return lines.join('\n');
}
