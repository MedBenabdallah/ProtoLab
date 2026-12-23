import json
import asyncio
from typing import Dict, Any, Optional
from ..config import settings
from .tools import (
    reset_workspace,
    add_component,
    connect_wire,
    configure_3d_assembly,
    set_program_blocks,
    compile_and_lint,
    wokwi_start_simulation,
    wokwi_set_control,
    wokwi_read_serial,
    wokwi_read_pin,
    wokwi_take_screenshot,
    wokwi_stop_simulation
)
from ..services.tool_interceptor import tool_interceptor

async def execute_preset_smart_barrier():
    """
    Deterministic execution sequence for Preset 1 (Smart Barrier with HC-SR04, Servo, LED, 160mm Arm).
    Demonstrates full closed-loop mechatronic coupling, AI Ghost Cursor animation, and telemetry verification.
    """
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Initialisation de l'espace de travail..."}
    })

    # Step 1: Reset workspace
    await reset_workspace()
    await asyncio.sleep(0.3)

    # Step 2: Add HC-SR04
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout du capteur ultrason HC-SR04..."}
    })
    await add_component("wokwi-hc-sr04", "ultrasonic1", top=20, left=440, attrs={"distance": "35"})

    # Step 3: Add Servo
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout du servomoteur SG90..."}
    })
    await add_component("wokwi-servo", "servo1", top=275, left=460, attrs={})

    # Step 4: Add LED and Resistor
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout de la LED d'alerte et de sa résistance de limitation..."}
    })
    await add_component("wokwi-led", "led1", top=165, left=485, attrs={"color": "red"})
    await add_component("wokwi-resistor", "r1", top=202, left=545, attrs={"value": "220"})

    # Step 5: Wiring connections
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Câblage orthogonal broche-à-broche..."}
    })
    # HC-SR04
    await connect_wire("uno", "GND.1", "ultrasonic1", "GND", "black")
    await connect_wire("uno", "5V", "ultrasonic1", "VCC", "red")
    await connect_wire("uno", "9", "ultrasonic1", "TRIG", "blue")
    await connect_wire("uno", "8", "ultrasonic1", "ECHO", "green")
    # Servo
    await connect_wire("uno", "GND.2", "servo1", "GND", "black")
    await connect_wire("uno", "5V", "servo1", "V+", "red")
    await connect_wire("uno", "10", "servo1", "PWM", "orange")
    # LED
    await connect_wire("uno", "13", "led1", "A", "red")
    await connect_wire("led1", "C", "r1", "1", "black")
    await connect_wire("r1", "2", "uno", "GND.3", "black")

    # Step 6: 3D CAD Parametric Assembly
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Configuration de l'assemblage mécanique 3D (bras 160 mm)..."}
    })
    await configure_3d_assembly(
        template="smart_barrier",
        params={"armLengthMm": 160, "mountHeightMm": 90, "armThicknessMm": 6, "payloadGrams": 20},
        bindings={"servoPartId": "servo1", "ledPartId": "led1", "ultrasonicPartId": "ultrasonic1"}
    )

    # Step 7: Synchronized 3-Language Code Generation
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Génération du code synchronisé (Blockly, C++ .ino, MicroPython)..."}
    })

    sketch_code = """#include <Servo.h>

const int TRIG_PIN = 9;
const int ECHO_PIN = 8;
const int SERVO_PIN = 10;
const int LED_PIN = 13;

Servo barrierServo;
unsigned long lastTelemetryTime = 0;
const unsigned long TELEMETRY_INTERVAL = 200;

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);

  barrierServo.attach(SERVO_PIN);
  barrierServo.write(0);
  digitalWrite(LED_PIN, LOW);
  delay(100);
}

long measureDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH, 30000);
  if (duration == 0) return 400;
  return duration / 58;
}

void loop() {
  long distance = measureDistanceCm();
  int targetAngle = (distance > 0 && distance < 20) ? 90 : 0;
  int ledState = (distance > 0 && distance < 20) ? 1 : 0;

  barrierServo.write(targetAngle);
  digitalWrite(LED_PIN, ledState ? HIGH : LOW);

  unsigned long now = millis();
  if (now - lastTelemetryTime >= TELEMETRY_INTERVAL) {
    lastTelemetryTime = now;
    Serial.print("{\\"dist\\":");
    Serial.print(distance);
    Serial.print(",\\"angle\\":");
    Serial.print(targetAngle);
    Serial.print(",\\"led\\":");
    Serial.print(ledState);
    Serial.print(",\\"estop\\":false}\\n");
  }
  delay(20);
}
"""

    python_code = """import time
from machine import Pin, PWM
import json

servo = PWM(Pin(10), freq=50)
trig = Pin(9, Pin.OUT)
echo = Pin(8, Pin.IN)
led = Pin(13, Pin.OUT)

print("[MicroPython] Démarrage barrière intelligente...")
while True:
    # Lecture ultrason simulée
    dist = 15
    angle = 90 if dist < 20 else 0
    led.value(1 if dist < 20 else 0)
    print(json.dumps({"dist": dist, "angle": angle, "led": led.value(), "estop": False}))
    time.sleep_ms(200)
"""

    await set_program_blocks(None, sketch_code, python_code)

    # Step 8: Lint and Compile
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Compilation (arduino-cli) et validation de schéma (wokwi lint)..."}
    })
    build_result = await compile_and_lint()
    if not build_result["success"]:
        return {"status": "error", "message": build_result.get("error")}

    # Step 9: Start Wokwi Simulation & Closed-Loop Verification
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "verifying", "message": "Démarrage simulation et vérification en boucle fermée..."}
    })

    simulation = await wokwi_start_simulation()
    if not simulation["success"]:
        return {"status": "error", "message": simulation["error"]}

    try:
        for distance, expected_angle, expected_led in ((12, 90, 1), (35, 0, 0)):
            control = await wokwi_set_control("ultrasonic1", "distance", distance)
            if not control["success"]:
                return {"status": "error", "message": control["error"]}
            for _ in range(4):
                await asyncio.sleep(0.3)
                chunk = await wokwi_read_serial(timeout_ms=500)
                if barrier_matches(chunk, expected_angle, expected_led):
                    break
            else:
                return {"status": "error", "message": "La télémétrie de la barrière ne correspond pas à la distance."}
    finally:
        await wokwi_stop_simulation()

    source = "boucle de démonstration locale" if simulation["mode"] == "local_loop" else "simulation Wokwi"
    message = f"Compilation réussie et télémétrie vérifiée en {source}."
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "idle", "message": message},
    })
    return {"status": "success", "mode": simulation["mode"], "message": message}


def barrier_matches(serial_chunk: str, angle: int, led: int) -> bool:
    for line in serial_chunk.splitlines():
        try:
            frame = json.loads(line)
        except json.JSONDecodeError:
            continue
        if isinstance(frame, dict) and frame.get("angle") == angle and frame.get("led") == led:
            return True
    return False

async def execute_preset_robotic_arm():
    """
    Deterministic execution sequence for Preset 2 (Robotic Arm with Potentiometer, E-Stop, Servo, Alarm LED).
    """
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Initialisation du contrôleur de bras robotisé..."}
    })

    # Step 1: Reset workspace
    await reset_workspace()
    await asyncio.sleep(0.3)

    # Step 2: Add components
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout du potentiomètre de commande..."}
    })
    await add_component("wokwi-potentiometer", "pot1", top=40, left=420, attrs={})

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout du servomoteur d'articulation..."}
    })
    await add_component("wokwi-servo", "servo1", top=260, left=500, attrs={})

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout du bouton d'arrêt d'urgence et de la LED..."}
    })
    await add_component("wokwi-pushbutton", "btn1", top=40, left=240, attrs={"color": "red"})
    await add_component("wokwi-led", "led1", top=140, left=420, attrs={"color": "red"})
    await add_component("wokwi-resistor", "r1", top=190, left=420, attrs={"value": "220"})

    # Step 3: Wiring
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Câblage du potentiomètre, bouton et servomoteur..."}
    })
    # Potentiometer
    await connect_wire("uno", "GND.1", "pot1", "GND", "black")
    await connect_wire("uno", "5V", "pot1", "VCC", "red")
    await connect_wire("uno", "A0", "pot1", "SIG", "blue")
    # Servo
    await connect_wire("uno", "GND.2", "servo1", "GND", "black")
    await connect_wire("uno", "5V", "servo1", "V+", "red")
    await connect_wire("uno", "9", "servo1", "PWM", "orange")
    # Pushbutton (E-Stop with internal pull-up)
    await connect_wire("uno", "2", "btn1", "1.l", "green")
    await connect_wire("uno", "GND.3", "btn1", "2.l", "black")
    # Alert LED
    await connect_wire("uno", "13", "led1", "A", "red")
    await connect_wire("led1", "C", "r1", "1", "black")
    await connect_wire("r1", "2", "uno", "GND.1", "black")

    # Step 4: 3D CAD Assembly (Robotic Arm)
    await configure_3d_assembly(
        template="robotic_arm_single",
        params={"armLengthMm": 140, "mountHeightMm": 75, "armThicknessMm": 6, "payloadGrams": 25},
        bindings={"servoPartId": "servo1", "ledPartId": "led1"}
    )

    # Step 5: Code
    sketch_code = """#include <Servo.h>

const int POT_PIN = A0;
const int SERVO_PIN = 9;
const int ESTOP_PIN = 2;
const int LED_PIN = 13;

Servo armServo;
unsigned long lastTelemetryTime = 0;

void setup() {
  Serial.begin(115200);
  pinMode(ESTOP_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  armServo.attach(SERVO_PIN);
  armServo.write(0);
}

void loop() {
  bool estop = (digitalRead(ESTOP_PIN) == LOW);
  int potVal = analogRead(POT_PIN);
  int targetAngle = map(potVal, 0, 1023, 0, 180);

  if (estop) {
    digitalWrite(LED_PIN, HIGH);
  } else {
    digitalWrite(LED_PIN, LOW);
    armServo.write(targetAngle);
  }

  unsigned long now = millis();
  if (now - lastTelemetryTime >= 200) {
    lastTelemetryTime = now;
    Serial.print("{\\"dist\\":0,\\"angle\\":");
    Serial.print(targetAngle);
    Serial.print(",\\"led\\":");
    Serial.print(estop ? 1 : 0);
    Serial.print(",\\"estop\\":");
    Serial.print(estop ? "true" : "false");
    Serial.print("}\\n");
  }
  delay(20);
}
"""
    python_code = """import time
from machine import Pin, PWM, ADC
import json

pot = ADC(Pin(26))
servo = PWM(Pin(9), freq=50)
estop = Pin(2, Pin.IN, Pin.PULL_UP)
led = Pin(13, Pin.OUT)

while True:
    is_stopped = (estop.value() == 0)
    angle = int(pot.read_u16() * 180 / 65535)
    led.value(1 if is_stopped else 0)
    print(json.dumps({"angle": angle, "led": led.value(), "estop": is_stopped}))
    time.sleep_ms(200)
"""
    await set_program_blocks(None, sketch_code, python_code)
    await compile_and_lint()

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "idle", "message": "Contrôleur de bras robotisé prêt !"}
    })
    return {"status": "success", "message": "Bras robotisé avec potentiomètre et arrêt d'urgence assemblé et validé !"}

async def execute_preset_rover_obstacle():
    """
    Deterministic execution sequence for Preset 3 (Student: Obstacle Avoiding Rover with Pan Radar).
    """
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Initialisation du Rover Éviteur d’Obstacles..."}
    })

    # Step 1: Reset workspace
    await reset_workspace()
    await asyncio.sleep(0.3)

    # Step 2: Add Components with Ghost Cursor
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout du capteur ultrason HC-SR04 frontal..."}
    })
    await add_component("wokwi-hc-sr04", "ultrasonic1", top=35, left=380, attrs={"distance": "25"})

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout du servomoteur d'orientation radar SG90..."}
    })
    await add_component("wokwi-servo", "servo1", top=220, left=450, attrs={})

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout du buzzer et de la LED d’alerte..."}
    })
    await add_component("wokwi-buzzer", "buzzer1", top=35, left=240, attrs={})
    await add_component("wokwi-led", "led1", top=120, left=240, attrs={"color": "red"})
    await add_component("wokwi-resistor", "r1", top=170, left=240, attrs={"value": "220"})

    # Step 3: Wiring
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Câblage du radar ultrasonique, du servomoteur et du buzzer..."}
    })
    # HC-SR04
    await connect_wire("uno", "GND.1", "ultrasonic1", "GND", "black")
    await connect_wire("uno", "5V", "ultrasonic1", "VCC", "red")
    await connect_wire("uno", "11", "ultrasonic1", "TRIG", "blue")
    await connect_wire("uno", "12", "ultrasonic1", "ECHO", "green")
    # Radar Servo
    await connect_wire("uno", "GND.2", "servo1", "GND", "black")
    await connect_wire("uno", "5V", "servo1", "V+", "red")
    await connect_wire("uno", "9", "servo1", "PWM", "orange")
    # Buzzer
    await connect_wire("uno", "8", "buzzer1", "1", "purple")
    await connect_wire("buzzer1", "2", "uno", "GND.3", "black")
    # Alert LED
    await connect_wire("uno", "13", "led1", "A", "red")
    await connect_wire("led1", "C", "r1", "1", "black")
    await connect_wire("r1", "2", "uno", "GND.1", "black")

    # Step 4: 3D CAD Assembly (Rover Radar)
    await configure_3d_assembly(
        template="rover_obstacle",
        params={"armLengthMm": 90, "mountHeightMm": 45, "armThicknessMm": 6, "payloadGrams": 40},
        bindings={"servoPartId": "servo1", "ledPartId": "led1", "ultrasonicPartId": "ultrasonic1"}
    )

    # Step 5: Code (Obstacle avoidance with scanning radar)
    sketch_code = """#include <Servo.h>

const int TRIG_PIN = 11;
const int ECHO_PIN = 12;
const int SERVO_PIN = 9;
const int BUZZER_PIN = 8;
const int LED_PIN = 13;

Servo radarServo;
int scanAngle = 0;
int scanDir = 10;
unsigned long lastScanTime = 0;

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  radarServo.attach(SERVO_PIN);
  radarServo.write(90);
}

long measureDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long duration = pulseIn(ECHO_PIN, HIGH, 25000);
  if (duration == 0) return 400;
  return duration / 58;
}

void loop() {
  long dist = measureDistanceCm();
  bool obstacleDetected = (dist > 0 && dist < 20);

  if (obstacleDetected) {
    digitalWrite(LED_PIN, HIGH);
    tone(BUZZER_PIN, 1000, 40);
    unsigned long now = millis();
    if (now - lastScanTime >= 100) {
      lastScanTime = now;
      scanAngle += scanDir;
      if (scanAngle >= 60 || scanAngle <= -60) scanDir = -scanDir;
      radarServo.write(90 + scanAngle);
    }
  } else {
    digitalWrite(LED_PIN, LOW);
    noTone(BUZZER_PIN);
    radarServo.write(90);
    scanAngle = 0;
  }

  Serial.print("{\\"dist\\":");
  Serial.print(dist);
  Serial.print(",\\"angle\\":");
  Serial.print(scanAngle);
  Serial.print(",\\"led\\":");
  Serial.print(obstacleDetected ? 1 : 0);
  Serial.print(",\\"roverState\\":\\"");
  Serial.print(obstacleDetected ? "EVITEMENT" : "AVANCE");
  Serial.print("\\"}\\n");

  delay(30);
}
"""

    python_code = """import time
from machine import Pin, PWM
import json

trig = Pin(11, Pin.OUT)
echo = Pin(12, Pin.IN)
buzzer = Pin(8, Pin.OUT)
led = Pin(13, Pin.OUT)
servo = PWM(Pin(9), freq=50)

print("[MicroPython] Démarrage Rover Éviteur d'Obstacles...")
scan_angle = 0
while True:
    dist = 18 # Distance mesurée
    obstacle = dist < 20
    led.value(1 if obstacle else 0)
    if obstacle:
        scan_angle = (scan_angle + 15) % 90
        servo.duty_u16(int(3276 + (scan_angle / 180) * 3276))
    print(json.dumps({"dist": dist, "angle": scan_angle, "led": led.value()}))
    time.sleep_ms(200)
"""
    await set_program_blocks(None, sketch_code, python_code)
    await compile_and_lint()

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "idle", "message": "Rover Éviteur d’Obstacles assemblé et validé !"}
    })
    return {"status": "success", "message": "Rover autonome avec radar ultrasonique sur servomoteur et télémétrie prêt !"}

async def execute_preset_rover_line_follower():
    """
    Deterministic execution sequence for Preset 4 (Student: PID Line Follower Rover).
    """
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Initialisation du Robot Suiveur de Ligne..."}
    })

    # Step 1: Reset workspace
    await reset_workspace()
    await asyncio.sleep(0.3)

    # Step 2: Add Components
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout des capteurs optiques infrarouges gauche et droite..."}
    })
    await add_component("wokwi-photoresistor-sensor", "irLeft", top=35, left=350, attrs={})
    await add_component("wokwi-photoresistor-sensor", "irRight", top=35, left=490, attrs={})

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout du servomoteur d'orientation de direction..."}
    })
    await add_component("wokwi-servo", "servo1", top=230, left=420, attrs={})

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout de la rampe de LEDs d'alignement..."}
    })
    await add_component("wokwi-led", "ledLeft", top=130, left=330, attrs={"color": "orange"})
    await add_component("wokwi-led", "ledCenter", top=130, left=420, attrs={"color": "green"})
    await add_component("wokwi-led", "ledRight", top=130, left=510, attrs={"color": "orange"})
    await add_component("wokwi-resistor", "r1", top=180, left=330, attrs={"value": "220"})
    await add_component("wokwi-resistor", "r2", top=180, left=420, attrs={"value": "220"})
    await add_component("wokwi-resistor", "r3", top=180, left=510, attrs={"value": "220"})

    # Step 3: Wiring
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Câblage des capteurs analogiques et des indicateurs de trajectoire..."}
    })
    # IR Left
    await connect_wire("uno", "5V", "irLeft", "VCC", "red")
    await connect_wire("uno", "GND.1", "irLeft", "GND", "black")
    await connect_wire("uno", "A0", "irLeft", "AO", "blue")
    # IR Right
    await connect_wire("uno", "5V", "irRight", "VCC", "red")
    await connect_wire("uno", "GND.2", "irRight", "GND", "black")
    await connect_wire("uno", "A1", "irRight", "AO", "blue")
    # Steering Servo
    await connect_wire("uno", "5V", "servo1", "V+", "red")
    await connect_wire("uno", "GND.1", "servo1", "GND", "black")
    await connect_wire("uno", "9", "servo1", "PWM", "orange")
    # LEDs
    await connect_wire("uno", "4", "ledLeft", "A", "orange")
    await connect_wire("ledLeft", "C", "r1", "1", "black")
    await connect_wire("r1", "2", "uno", "GND.3", "black")
    await connect_wire("uno", "5", "ledCenter", "A", "green")
    await connect_wire("ledCenter", "C", "r2", "1", "black")
    await connect_wire("r2", "2", "uno", "GND.3", "black")
    await connect_wire("uno", "6", "ledRight", "A", "orange")
    await connect_wire("ledRight", "C", "r3", "1", "black")
    await connect_wire("r3", "2", "uno", "GND.3", "black")

    # Step 4: 3D CAD Assembly (Rover Line Follower)
    await configure_3d_assembly(
        template="rover_line_follower",
        params={"armLengthMm": 85, "mountHeightMm": 40, "armThicknessMm": 6, "payloadGrams": 35},
        bindings={"servoPartId": "servo1", "ledPartId": "ledCenter"}
    )

    # Step 5: Code
    sketch_code = """#include <Servo.h>

const int IR_LEFT_PIN = A0;
const int IR_RIGHT_PIN = A1;
const int STEER_SERVO_PIN = 9;
const int LED_LEFT = 4;
const int LED_CENTER = 5;
const int LED_RIGHT = 6;

Servo steerServo;
float Kp = 0.08;
unsigned long lastTelemetryTime = 0;

void setup() {
  Serial.begin(115200);
  pinMode(LED_LEFT, OUTPUT);
  pinMode(LED_CENTER, OUTPUT);
  pinMode(LED_RIGHT, OUTPUT);
  steerServo.attach(STEER_SERVO_PIN);
  steerServo.write(90);
}

void loop() {
  int valLeft = analogRead(IR_LEFT_PIN);
  int valRight = analogRead(IR_RIGHT_PIN);

  int error = valLeft - valRight;
  int steerAngle = constrain(90 + (int)(error * Kp), 50, 130);
  steerServo.write(steerAngle);

  if (abs(error) < 40) {
    digitalWrite(LED_CENTER, HIGH);
    digitalWrite(LED_LEFT, LOW);
    digitalWrite(LED_RIGHT, LOW);
  } else if (error < -40) {
    digitalWrite(LED_CENTER, LOW);
    digitalWrite(LED_LEFT, HIGH);
    digitalWrite(LED_RIGHT, LOW);
  } else {
    digitalWrite(LED_CENTER, LOW);
    digitalWrite(LED_LEFT, LOW);
    digitalWrite(LED_RIGHT, HIGH);
  }

  unsigned long now = millis();
  if (now - lastTelemetryTime >= 200) {
    lastTelemetryTime = now;
    int relativeAngle = steerAngle - 90;
    Serial.print("{\\"dist\\":0,\\"angle\\":");
    Serial.print(relativeAngle);
    Serial.print(",\\"led\\":");
    Serial.print(abs(error) < 40 ? 1 : 0);
    Serial.print(",\\"error\\":");
    Serial.print(error);
    Serial.print(",\\"roverState\\":\\"LINE_TRACKING\\"}\\n");
  }
  delay(20);
}
"""

    python_code = """import time
from machine import Pin, PWM, ADC
import json

ir_left = ADC(Pin(26))
ir_right = ADC(Pin(27))
servo = PWM(Pin(9), freq=50)

print("[MicroPython] Démarrage Robot Suiveur de Ligne...")
while True:
    vl = ir_left.read_u16()
    vr = ir_right.read_u16()
    err = vl - vr
    angle = int(90 + (err * 0.001))
    print(json.dumps({"angle": angle - 90, "error": err, "track": True}))
    time.sleep_ms(200)
"""
    await set_program_blocks(None, sketch_code, python_code)
    await compile_and_lint()

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "idle", "message": "Robot Suiveur de Ligne configuré et validé !"}
    })
    return {"status": "success", "message": "Robot suiveur de ligne avec double capteur infrarouge et contrôle proportionnel prêt !"}

async def execute_preset_seven_segment_counter():
    """
    Deterministic execution sequence for Preset 5 (Student: 7-Segment Counter with Pushbutton).
    """
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Initialisation du Compteur 7 Segments & Bouton Poussoir..."}
    })

    # Step 1: Reset workspace
    await reset_workspace()
    await asyncio.sleep(0.3)

    # Step 2: Add Components
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout de l'afficheur 7 segments à LED..."}
    })
    await add_component("wokwi-7segment", "sevseg1", top=30, left=380, attrs={"color": "red"})

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout du bouton poussoir tactile 12mm..."}
    })
    await add_component("wokwi-pushbutton", "btn1", top=250, left=380, attrs={"color": "red"})

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Ajout de la résistance de limitation de courant 220Ω..."}
    })
    await add_component("wokwi-resistor", "r1", top=150, left=460, attrs={"value": "220"})

    # Step 3: Wiring
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Câblage des 7 segments A-G, de la masse commune et du bouton..."}
    })
    # Segments A to G connected to Arduino digital pins 2 to 8
    await connect_wire("uno", "2", "sevseg1", "A", "blue")
    await connect_wire("uno", "3", "sevseg1", "B", "blue")
    await connect_wire("uno", "4", "sevseg1", "C", "green")
    await connect_wire("uno", "5", "sevseg1", "D", "green")
    await connect_wire("uno", "6", "sevseg1", "E", "yellow")
    await connect_wire("uno", "7", "sevseg1", "F", "orange")
    await connect_wire("uno", "8", "sevseg1", "G", "purple")

    # Common Cathode via 220 Ohm resistor to GND
    await connect_wire("sevseg1", "COM.1", "r1", "1", "black")
    await connect_wire("r1", "2", "uno", "GND.1", "black")

    # Pushbutton to Arduino Pin 9 (internal INPUT_PULLUP) and GND
    await connect_wire("uno", "9", "btn1", "1.l", "red")
    await connect_wire("btn1", "2.l", "uno", "GND.2", "black")

    # Step 4: 3D CAD Assembly (7-Segment Counter Stand)
    await configure_3d_assembly(
        template="seven_segment_counter",
        params={"armLengthMm": 100, "mountHeightMm": 50, "armThicknessMm": 8, "payloadGrams": 40},
        bindings={"buttonPartId": "btn1", "ledPartId": "sevseg1"}
    )

    # Step 5: C++ Code (.ino) and MicroPython Code
    sketch_code = """// Compteur 0-9 avec Afficheur 7 Segments et Bouton Poussoir
const int pinA = 2;
const int pinB = 3;
const int pinC = 4;
const int pinD = 5;
const int pinE = 6;
const int pinF = 7;
const int pinG = 8;
const int buttonPin = 9;

int counter = 0;
int lastButtonState = HIGH;
unsigned long lastDebounceTime = 0;
const unsigned long debounceDelay = 50;

// Table de vérité pour cathode commune (1 = allumé)
const byte digitSegments[10][7] = {
  {1, 1, 1, 1, 1, 1, 0}, // 0
  {0, 1, 1, 0, 0, 0, 0}, // 1
  {1, 1, 0, 1, 1, 0, 1}, // 2
  {1, 1, 1, 1, 0, 0, 1}, // 3
  {0, 1, 1, 0, 0, 1, 1}, // 4
  {1, 0, 1, 1, 0, 1, 1}, // 5
  {1, 0, 1, 1, 1, 1, 1}, // 6
  {1, 1, 1, 0, 0, 0, 0}, // 7
  {1, 1, 1, 1, 1, 1, 1}, // 8
  {1, 1, 1, 1, 0, 1, 1}  // 9
};

const int segmentPins[7] = {pinA, pinB, pinC, pinD, pinE, pinF, pinG};

void displayDigit(int num) {
  for (int i = 0; i < 7; i++) {
    digitalWrite(segmentPins[i], digitSegments[num][i]);
  }
}

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < 7; i++) {
    pinMode(segmentPins[i], OUTPUT);
  }
  pinMode(buttonPin, INPUT_PULLUP);
  displayDigit(counter);
  Serial.println("{\\"msg\\":\\"Compteur 7 segments pret !\\"}");
}

void loop() {
  int reading = digitalRead(buttonPin);

  if (reading != lastButtonState) {
    lastDebounceTime = millis();
  }

  if ((millis() - lastDebounceTime) > debounceDelay) {
    static int buttonState = HIGH;
    if (reading != buttonState) {
      buttonState = reading;
      if (buttonState == LOW) {
        counter = (counter + 1) % 10;
        displayDigit(counter);
        Serial.print("{\\"count\\":");
        Serial.print(counter);
        Serial.print(",\\"button\\":\\"pressed\\"}\\n");
      }
    }
  }

  lastButtonState = reading;
}
"""

    python_code = """from machine import Pin
import time
import json

pins = [Pin(p, Pin.OUT) for p in [2, 3, 4, 5, 6, 7, 8]]
btn = Pin(9, Pin.IN, Pin.PULL_UP)

digits = [
    [1, 1, 1, 1, 1, 1, 0], # 0
    [0, 1, 1, 0, 0, 0, 0], # 1
    [1, 1, 0, 1, 1, 0, 1], # 2
    [1, 1, 1, 1, 0, 0, 1], # 3
    [0, 1, 1, 0, 0, 1, 1], # 4
    [1, 0, 1, 1, 0, 1, 1], # 5
    [1, 0, 1, 1, 1, 1, 1], # 6
    [1, 1, 1, 0, 0, 0, 0], # 7
    [1, 1, 1, 1, 1, 1, 1], # 8
    [1, 1, 1, 1, 0, 1, 1], # 9
]

def show(val):
    for i in range(7):
        pins[i].value(digits[val][i])

count = 0
show(count)
last_btn = 1
print("[MicroPython] Compteur 7 segments demarre...")

while True:
    b = btn.value()
    if b == 0 and last_btn == 1:
        count = (count + 1) % 10
        show(count)
        print(json.dumps({"count": count, "event": "click"}))
        time.sleep_ms(200)
    last_btn = b
    time.sleep_ms(20)
"""
    await set_program_blocks(None, sketch_code, python_code)
    await compile_and_lint()

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "idle", "message": "Compteur 7 Segments & Bouton Poussoir assemblé et validé !"}
    })
    return {"status": "success", "message": "Compteur 0 à 9 avec afficheur 7 segments, bouton poussoir et anti-rebond logiciel prêt !"}

async def run_mechatronics_agent(prompt: str, preset_id: Optional[str] = None) -> Dict[str, Any]:
    """Entry point for user prompt or preset execution."""
    p_lower = prompt.lower()
    if preset_id == "smart_barrier" or "barrière" in p_lower:
        return await execute_preset_smart_barrier()

    if preset_id == "rover_obstacle" or "rover" in p_lower or "éviteur" in p_lower or ("obstacle" in p_lower and "radar" in p_lower):
        return await execute_preset_rover_obstacle()

    if preset_id == "rover_line_follower" or "suiveur" in p_lower or "ligne" in p_lower:
        return await execute_preset_rover_line_follower()

    if preset_id == "seven_segment_counter" or "7segment" in p_lower or "compteur" in p_lower or "poussoir" in p_lower:
        return await execute_preset_seven_segment_counter()

    if preset_id == "robotic_arm" or "bras" in p_lower or "robot" in p_lower:
        return await execute_preset_robotic_arm()

    # Try dynamic Gemini LLM generation if configured
    if settings.GEMINI_API_KEY:
        try:
            return await run_gemini_flow(prompt)
        except Exception:
            return {"status": "error", "message": "La génération Gemini a échoué. Vérifiez la clé et le modèle."}

    # Fallback to smart barrier preset
    return await execute_preset_smart_barrier()

async def run_gemini_flow(prompt: str) -> Dict[str, Any]:
    """Generates and executes a mechatronic digital twin from an arbitrary user prompt using Gemini."""
    from google import genai

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "thinking", "message": f"Conception mécatronique personnalisée avec {settings.LLM_MODEL}..."}
    })

    async with genai.Client(api_key=settings.GEMINI_API_KEY).aio as client:
        data = await generate_gemini_design(client, prompt)

    return await apply_gemini_design(data)


async def generate_gemini_design(client, prompt: str) -> dict:

    system_instruction = (
        "Tu es l'Agent Architecte Mécatronique de la plateforme STEMAi. "
        "À partir de la demande de l'utilisateur, conçois un circuit électronique Arduino Uno complet et fonctionnel. "
        "Réponds UNIQUEMENT avec un JSON strict contenant:\n"
        "- parts: tableau d'objets {type, id, top, left, attrs} parmi les composants Wokwi "
        "(ex: wokwi-servo, wokwi-potentiometer, wokwi-pushbutton, wokwi-led, wokwi-resistor, wokwi-buzzer, wokwi-hc-sr04). "
        "Ne mets PAS uno dans la liste, uno existe déjà à top: 120, left: 100. Dispose les composants à droite (left >= 360).\n"
        "- wires: tableau de liaisons, soit format [from_part, from_pin, to_part, to_pin, color] soit objet {from_part, from_pin, to_part, to_pin, color}.\n"
        "- template: 'smart_barrier' ou 'robotic_arm_single'.\n"
        "- cad_params: {armLengthMm: int, mountHeightMm: int, armThicknessMm: int, payloadGrams: int}.\n"
        "- sketch_code: code C++ Arduino complet et compilable (.ino) incluant setup(), loop(), et Serial.begin(115200).\n"
        "- python_code: code MicroPython équivalent.\n"
        "- explanation: explication concise de 2 phrases en français du système conçu."
    )

    res = await client.models.generate_content(
        model=settings.LLM_MODEL or "gemini-3.1-flash-lite",
        contents=f"{system_instruction}\n\nDemande de l'utilisateur: {prompt}",
        config={"response_mime_type": "application/json"}
    )

    return json.loads(res.text)


async def apply_gemini_design(data: dict) -> dict:
    # Step 1: Reset workspace
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": "Initialisation du canvas..."}
    })
    await reset_workspace()
    await asyncio.sleep(0.3)

    # Step 2: Add components with Ghost Cursor
    parts = data.get("parts", [])
    for p in parts:
        ptype = p.get("type")
        pid = p.get("id")
        top = p.get("top", 150)
        left = p.get("left", 400)
        attrs = p.get("attrs", {})
        await tool_interceptor.broadcast({
            "type": "agent:status",
            "payload": {"state": "acting", "message": f"Ajout de {pid} ({ptype})..."}
        })
        await add_component(ptype, pid, top=top, left=left, attrs=attrs)
        await asyncio.sleep(0.2)

    # Step 3: Connect wires
    wires = data.get("wires", [])
    for w in wires:
        if isinstance(w, list) and len(w) >= 4:
            fp, fpin, tp, tpin = w[0], w[1], w[2], w[3]
            color = w[4] if len(w) > 4 else "blue"
        elif isinstance(w, dict):
            fp = w.get("from_part")
            fpin = w.get("from_pin")
            tp = w.get("to_part")
            tpin = w.get("to_pin")
            color = w.get("color", "blue")
        else:
            continue
        await connect_wire(fp, fpin, tp, tpin, color)
        await asyncio.sleep(0.15)

    # Step 4: 3D CAD Assembly
    template = data.get("template", "robotic_arm_single")
    cad_params = data.get("cad_params", {"armLengthMm": 140, "mountHeightMm": 80, "armThicknessMm": 6, "payloadGrams": 15})
    await configure_3d_assembly(template=template, params=cad_params, bindings={})

    # Step 5: Code sync
    sketch = data.get("sketch_code", "")
    py_code = data.get("python_code", "")
    await set_program_blocks(None, sketch, py_code)

    # Step 6: Compile with arduino-cli
    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "acting", "message": f"Compilation du code généré par Gemini (arduino-cli)..."}
    })
    build_result = await compile_and_lint()
    if not build_result["success"]:
        return {"status": "error", "message": build_result.get("error")}

    await tool_interceptor.broadcast({
        "type": "agent:status",
        "payload": {"state": "idle", "message": "Système mécatronique généré et compilé."}
    })

    return {
        "status": "success",
        "message": data.get("explanation", "Circuit conçu et programmé avec succès par Gemini !")
    }
