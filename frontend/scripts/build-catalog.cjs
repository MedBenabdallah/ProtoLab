const fs = require('fs');
const path = require('path');

const CATALOG_PARTS = [
  // --- MCUs & Dev Boards ---
  {
    type: 'wokwi-arduino-uno',
    name: 'Arduino Uno R3',
    category: 'mcu',
    description: 'Carte microcontrôleur ATmega328P standard avec 14 E/S numériques et 6 entrées analogiques.',
    defaultAttrs: {},
    width: 260,
    height: 195,
    pinInfo: [
      { name: '0', x: 236, y: 12, description: 'RX (Entrée série)' },
      { name: '1', x: 226, y: 12, description: 'TX (Sortie série)' },
      { name: '2', x: 216, y: 12, description: 'Interruption INT0' },
      { name: '3', x: 206, y: 12, description: 'PWM / Interruption INT1' },
      { name: '4', x: 196, y: 12 },
      { name: '5', x: 186, y: 12, description: 'PWM' },
      { name: '6', x: 176, y: 12, description: 'PWM' },
      { name: '7', x: 166, y: 12 },
      { name: '8', x: 151, y: 12 },
      { name: '9', x: 141, y: 12, description: 'PWM' },
      { name: '10', x: 131, y: 12, description: 'PWM / SS' },
      { name: '11', x: 121, y: 12, description: 'PWM / MOSI' },
      { name: '12', x: 111, y: 12, description: 'MISO' },
      { name: '13', x: 101, y: 12, description: 'SCK / LED intégrée' },
      { name: 'GND.1', x: 91, y: 12, description: 'Masse numérique' },
      { name: 'AREF', x: 81, y: 12, description: 'Référence analogique' },
      { name: 'SDA', x: 71, y: 12, description: 'I2C Données' },
      { name: 'SCL', x: 61, y: 12, description: 'I2C Horloge' },
      { name: 'IOREF', x: 75, y: 185 },
      { name: 'RESET', x: 85, y: 185 },
      { name: '3.3V', x: 95, y: 185, description: 'Alimentation 3.3V' },
      { name: '5V', x: 105, y: 185, description: 'Alimentation principale 5V' },
      { name: 'GND.2', x: 115, y: 185, description: 'Masse 1' },
      { name: 'GND.3', x: 125, y: 185, description: 'Masse 2' },
      { name: 'VIN', x: 135, y: 185, description: 'Tension entrée non régulée' },
      { name: 'A0', x: 155, y: 185, description: 'Entrée analogique 0' },
      { name: 'A1', x: 165, y: 185, description: 'Entrée analogique 1' },
      { name: 'A2', x: 175, y: 185, description: 'Entrée analogique 2' },
      { name: 'A3', x: 185, y: 185, description: 'Entrée analogique 3' },
      { name: 'A4', x: 195, y: 185, description: 'Entrée analogique 4 / SDA' },
      { name: 'A5', x: 205, y: 185, description: 'Entrée analogique 5 / SCL' }
    ]
  },
  {
    type: 'wokwi-arduino-mega',
    name: 'Arduino Mega 2560',
    category: 'mcu',
    description: 'Microcontrôleur ATmega2560 haute capacité avec 54 broches E/S et 16 entrées analogiques.',
    defaultAttrs: {},
    width: 380,
    height: 200,
    pinInfo: [
      { name: '5V', x: 105, y: 190 },
      { name: 'GND.1', x: 115, y: 190 },
      { name: 'GND.2', x: 125, y: 190 },
      { name: 'A0', x: 155, y: 190 },
      { name: '2', x: 210, y: 12 },
      { name: '3', x: 200, y: 12 },
      { name: '13', x: 100, y: 12 },
      { name: '20', x: 20, y: 12, description: 'SDA' },
      { name: '21', x: 10, y: 12, description: 'SCL' }
    ]
  },
  {
    type: 'wokwi-arduino-nano',
    name: 'Arduino Nano',
    category: 'mcu',
    description: 'Version compacte breadboard de l’ATmega328P.',
    defaultAttrs: {},
    width: 170,
    height: 70,
    pinInfo: [
      { name: 'D0', x: 15, y: 10 },
      { name: 'D1', x: 25, y: 10 },
      { name: 'D2', x: 35, y: 10 },
      { name: 'D3', x: 45, y: 10 },
      { name: 'D4', x: 55, y: 10 },
      { name: 'D13', x: 145, y: 10 },
      { name: '5V', x: 135, y: 60 },
      { name: 'GND.1', x: 145, y: 60 },
      { name: 'A0', x: 115, y: 60 },
      { name: 'A4', x: 75, y: 60 },
      { name: 'A5', x: 65, y: 60 }
    ]
  },
  {
    type: 'wokwi-attiny85',
    name: 'ATtiny85 DIP8',
    category: 'mcu',
    description: 'Microcontrôleur ultra-compact 8 broches à faible consommation.',
    defaultAttrs: {},
    width: 80,
    height: 70,
    pinInfo: [
      { name: 'PB5', x: 10, y: 15, description: 'RESET' },
      { name: 'PB3', x: 10, y: 30 },
      { name: 'PB4', x: 10, y: 45 },
      { name: 'GND', x: 10, y: 60 },
      { name: 'PB0', x: 70, y: 60, description: 'MOSI / SDA' },
      { name: 'PB1', x: 70, y: 45, description: 'MISO' },
      { name: 'PB2', x: 70, y: 30, description: 'SCK / SCL' },
      { name: 'VCC', x: 70, y: 15 }
    ]
  },
  {
    type: 'wokwi-esp32-devkit-v1',
    name: 'ESP32 DevKit v1',
    category: 'mcu',
    description: 'MCU 32-bit dual-core haute performance avec Wi-Fi et Bluetooth.',
    defaultAttrs: {},
    width: 200,
    height: 100,
    pinInfo: [
      { name: '3V3', x: 15, y: 15 },
      { name: 'GND.1', x: 15, y: 25 },
      { name: 'D15', x: 15, y: 35 },
      { name: 'D2', x: 15, y: 45 },
      { name: 'D4', x: 15, y: 55 },
      { name: 'D21', x: 185, y: 45, description: 'SDA' },
      { name: 'D22', x: 185, y: 35, description: 'SCL' },
      { name: 'VIN', x: 185, y: 85 }
    ]
  },
  {
    type: 'wokwi-pi-pico',
    name: 'Raspberry Pi Pico',
    category: 'mcu',
    description: 'Microcontrôleur RP2040 dual ARM Cortex-M0+ cadencé à 133 MHz.',
    defaultAttrs: {},
    width: 200,
    height: 80,
    pinInfo: [
      { name: 'GP0', x: 15, y: 15 },
      { name: 'GP1', x: 25, y: 15 },
      { name: 'GND.1', x: 35, y: 15 },
      { name: 'GP2', x: 45, y: 15 },
      { name: '3V3', x: 185, y: 65 },
      { name: 'VSYS', x: 175, y: 65 },
      { name: 'VBUS', x: 185, y: 15 }
    ]
  },
  {
    type: 'wokwi-nano-rp2040-connect',
    name: 'Arduino Nano RP2040 Connect',
    category: 'mcu',
    description: 'RP2040 avec module radio u-blox Wi-Fi/BT et capteur IMU 6 axes embarqué.',
    defaultAttrs: {},
    width: 170,
    height: 70,
    pinInfo: [
      { name: 'D2', x: 35, y: 10 },
      { name: '5V', x: 135, y: 60 },
      { name: 'GND', x: 145, y: 60 }
    ]
  },
  {
    type: 'wokwi-franzininho',
    name: 'Franzininho DIY',
    category: 'mcu',
    description: 'Carte open-hardware brésilienne basée sur ATtiny85.',
    defaultAttrs: {},
    width: 80,
    height: 70,
    pinInfo: [
      { name: 'GND', x: 10, y: 60 },
      { name: 'VCC', x: 70, y: 15 }
    ]
  },

  // --- LEDs & Éclairage ---
  {
    type: 'wokwi-led',
    name: 'LED 5mm',
    category: 'leds',
    description: 'Diode électroluminescente 5mm standard avec couleur paramétrable.',
    defaultAttrs: { color: 'red' },
    width: 40,
    height: 50,
    pinInfo: [
      { name: 'A', x: 10, y: 45, description: 'Anode (+)' },
      { name: 'C', x: 30, y: 45, description: 'Cathode (-)' }
    ]
  },
  {
    type: 'wokwi-rgb-led',
    name: 'LED RGB Diffuse',
    category: 'leds',
    description: 'LED RGB 4 broches à cathode ou anode commune.',
    defaultAttrs: { common: 'cathode' },
    width: 50,
    height: 60,
    pinInfo: [
      { name: 'R', x: 10, y: 55, description: 'Rouge' },
      { name: 'COM', x: 22, y: 55, description: 'Commune (GND ou VCC)' },
      { name: 'G', x: 34, y: 55, description: 'Vert' },
      { name: 'B', x: 46, y: 55, description: 'Bleu' }
    ]
  },
  {
    type: 'wokwi-led-bar-graph',
    name: 'Barre de 10 LEDs',
    category: 'leds',
    description: 'Afficheur à barre linéaire de 10 segments LED indépendants.',
    defaultAttrs: { color: 'green' },
    width: 120,
    height: 60,
    pinInfo: [
      { name: 'A1', x: 10, y: 10 },
      { name: 'C1', x: 10, y: 50 },
      { name: 'A10', x: 110, y: 10 },
      { name: 'C10', x: 110, y: 50 }
    ]
  },
  {
    type: 'wokwi-neopixel',
    name: 'NeoPixel WS2812B',
    category: 'leds',
    description: 'LED RVB adressable individuellement par bus série 1-wire.',
    defaultAttrs: {},
    width: 40,
    height: 40,
    pinInfo: [
      { name: 'VDD', x: 5, y: 10 },
      { name: 'DIN', x: 5, y: 30 },
      { name: 'GND', x: 35, y: 10 },
      { name: 'DOUT', x: 35, y: 30 }
    ]
  },
  {
    type: 'wokwi-led-ring',
    name: 'Anneau NeoPixel 16 LEDs',
    category: 'leds',
    description: 'Anneau circulaire de 16 LEDs WS2812B adressables.',
    defaultAttrs: { pixels: 16 },
    width: 120,
    height: 120,
    pinInfo: [
      { name: 'VCC', x: 30, y: 100 },
      { name: 'GND', x: 50, y: 100 },
      { name: 'DIN', x: 70, y: 100 },
      { name: 'DOUT', x: 90, y: 100 }
    ]
  },
  {
    type: 'wokwi-neopixel-matrix',
    name: 'Matrice NeoPixel 8x8',
    category: 'leds',
    description: 'Grille matricielle de 64 LEDs WS2812B adressables.',
    defaultAttrs: { rows: 8, cols: 8 },
    width: 160,
    height: 160,
    pinInfo: [
      { name: 'VCC', x: 40, y: 150 },
      { name: 'GND', x: 60, y: 150 },
      { name: 'DIN', x: 80, y: 150 },
      { name: 'DOUT', x: 100, y: 150 }
    ]
  },
  {
    type: 'wokwi-neopixel-canvas',
    name: 'Panneau NeoPixel Canvas',
    category: 'leds',
    description: 'Toile matricielle LED personnalisable grand format.',
    defaultAttrs: { rows: 16, cols: 16 },
    width: 200,
    height: 200,
    pinInfo: [
      { name: 'VCC', x: 50, y: 190 },
      { name: 'GND', x: 70, y: 190 },
      { name: 'DIN', x: 90, y: 190 }
    ]
  },

  // --- Afficheurs & Écrans ---
  {
    type: 'wokwi-7segment',
    name: 'Afficheur 7 Segments',
    category: 'displays',
    description: 'Afficheur numérique 1 chiffre à LED avec point décimal.',
    defaultAttrs: { color: 'red' },
    width: 60,
    height: 90,
    pinInfo: [
      { name: 'A', x: 38, y: 5 },
      { name: 'B', x: 48, y: 5 },
      { name: 'F', x: 18, y: 5 },
      { name: 'G', x: 8, y: 5 },
      { name: 'COM.2', x: 28, y: 5 },
      { name: 'E', x: 8, y: 85 },
      { name: 'D', x: 18, y: 85 },
      { name: 'COM.1', x: 28, y: 85 },
      { name: 'C', x: 38, y: 85 },
      { name: 'DP', x: 48, y: 85 }
    ]
  },
  {
    type: 'wokwi-lcd1602',
    name: 'Écran LCD 16x2 I2C',
    category: 'displays',
    description: 'Écran alphanumérique 2 lignes de 16 caractères avec sac à dos I2C.',
    defaultAttrs: { pins: 'i2c' },
    width: 240,
    height: 100,
    pinInfo: [
      { name: 'GND', x: 20, y: 90 },
      { name: 'VCC', x: 40, y: 90 },
      { name: 'SDA', x: 60, y: 90 },
      { name: 'SCL', x: 80, y: 90 }
    ]
  },
  {
    type: 'wokwi-lcd2004',
    name: 'Écran LCD 20x4 I2C',
    category: 'displays',
    description: 'Écran alphanumérique 4 lignes de 20 caractères avec interface I2C.',
    defaultAttrs: { pins: 'i2c' },
    width: 260,
    height: 140,
    pinInfo: [
      { name: 'GND', x: 20, y: 130 },
      { name: 'VCC', x: 40, y: 130 },
      { name: 'SDA', x: 60, y: 130 },
      { name: 'SCL', x: 80, y: 130 }
    ]
  },
  {
    type: 'wokwi-ssd1306',
    name: 'Écran OLED SSD1306 128x64',
    category: 'displays',
    description: 'Écran graphique monochrome 0.96" 128x64 pixels piloté en I2C.',
    defaultAttrs: {},
    width: 120,
    height: 110,
    pinInfo: [
      { name: 'GND', x: 25, y: 10 },
      { name: 'VCC', x: 45, y: 10 },
      { name: 'SCL', x: 65, y: 10 },
      { name: 'SDA', x: 85, y: 10 }
    ]
  },
  {
    type: 'wokwi-ili9341',
    name: 'Écran TFT ILI9341 320x240',
    category: 'displays',
    description: 'Écran couleur haute résolution 2.8" TFT SPI.',
    defaultAttrs: {},
    width: 200,
    height: 250,
    pinInfo: [
      { name: 'VCC', x: 20, y: 240 },
      { name: 'GND', x: 35, y: 240 },
      { name: 'CS', x: 50, y: 240 },
      { name: 'RESET', x: 65, y: 240 },
      { name: 'DC', x: 80, y: 240 },
      { name: 'MOSI', x: 95, y: 240 },
      { name: 'SCK', x: 110, y: 240 },
      { name: 'LED', x: 125, y: 240 },
      { name: 'MISO', x: 140, y: 240 }
    ]
  },
  {
    type: 'wokwi-epaper',
    name: 'Écran e-Paper 2.13"',
    category: 'displays',
    description: 'Afficheur ultra basse consommation à encre électronique SPI.',
    defaultAttrs: {},
    width: 140,
    height: 220,
    pinInfo: [
      { name: 'BUSY', x: 20, y: 210 },
      { name: 'RST', x: 35, y: 210 },
      { name: 'DC', x: 50, y: 210 },
      { name: 'CS', x: 65, y: 210 },
      { name: 'CLK', x: 80, y: 210 },
      { name: 'DIN', x: 95, y: 210 },
      { name: 'GND', x: 110, y: 210 },
      { name: 'VCC', x: 125, y: 210 }
    ]
  },

  // --- Entrées & Commandes ---
  {
    type: 'wokwi-pushbutton',
    name: 'Bouton Poussoir 12mm',
    category: 'inputs',
    description: 'Bouton momentané tactile à 4 broches.',
    defaultAttrs: { color: 'red' },
    width: 60,
    height: 60,
    pinInfo: [
      { name: '1.l', x: 10, y: 15 },
      { name: '2.l', x: 10, y: 45 },
      { name: '1.r', x: 50, y: 15 },
      { name: '2.r', x: 50, y: 45 }
    ]
  },
  {
    type: 'wokwi-pushbutton-6mm',
    name: 'Micro Bouton Poussoir 6mm',
    category: 'inputs',
    description: 'Bouton poussoir miniature breadboard-friendly.',
    defaultAttrs: {},
    width: 45,
    height: 45,
    pinInfo: [
      { name: '1.l', x: 8, y: 12 },
      { name: '2.l', x: 8, y: 33 },
      { name: '1.r', x: 37, y: 12 },
      { name: '2.r', x: 37, y: 33 }
    ]
  },
  {
    type: 'wokwi-slide-switch',
    name: 'Interrupteur à Glissière',
    category: 'inputs',
    description: 'Commutateur SPDT à 3 positions pour commutation d’alimentation ou de mode.',
    defaultAttrs: {},
    width: 60,
    height: 35,
    pinInfo: [
      { name: '1', x: 15, y: 30 },
      { name: '2', x: 30, y: 30, description: 'Commun' },
      { name: '3', x: 45, y: 30 }
    ]
  },
  {
    type: 'wokwi-dip-switch-8',
    name: 'DIP Switch 8 Positions',
    category: 'inputs',
    description: 'Bloc de 8 commutateurs miniatures pour configuration binaire.',
    defaultAttrs: {},
    width: 140,
    height: 50,
    pinInfo: [
      { name: '1a', x: 15, y: 10 },
      { name: '1b', x: 15, y: 40 },
      { name: '8a', x: 125, y: 10 },
      { name: '8b', x: 125, y: 40 }
    ]
  },
  {
    type: 'wokwi-potentiometer',
    name: 'Potentiomètre Rotatif 10k',
    category: 'inputs',
    description: 'Résistance variable rotative pour commande analogique fluide.',
    defaultAttrs: { min: '0', max: '1023', value: '512' },
    width: 70,
    height: 80,
    pinInfo: [
      { name: 'GND', x: 15, y: 70, description: 'Masse' },
      { name: 'SIG', x: 35, y: 70, description: 'Signal curseur analogique' },
      { name: 'VCC', x: 55, y: 70, description: 'Alimentation (+)' }
    ]
  },
  {
    type: 'wokwi-slide-potentiometer',
    name: 'Potentiomètre Linéaire (Fader)',
    category: 'inputs',
    description: 'Potentiomètre à glissière linéaire type table de mixage.',
    defaultAttrs: { value: '50' },
    width: 160,
    height: 50,
    pinInfo: [
      { name: 'GND', x: 15, y: 40 },
      { name: 'SIG', x: 80, y: 40 },
      { name: 'VCC', x: 145, y: 40 }
    ]
  },
  {
    type: 'wokwi-analog-joystick',
    name: 'Joystick Analogique 2 Axes + Bouton',
    category: 'inputs',
    description: 'Module joystick double potentiomètre X/Y et interrupteur poussoir.',
    defaultAttrs: {},
    width: 90,
    height: 90,
    pinInfo: [
      { name: 'GND', x: 15, y: 80 },
      { name: 'VCC', x: 30, y: 80 },
      { name: 'VERT', x: 45, y: 80, description: 'Axe Y' },
      { name: 'HORZ', x: 60, y: 80, description: 'Axe X' },
      { name: 'SEL', x: 75, y: 80, description: 'Clic bouton' }
    ]
  },
  {
    type: 'wokwi-membrane-keypad',
    name: 'Clavier Matriciel 4x4',
    category: 'inputs',
    description: 'Pavé numérique 16 touches à membrane pour saisie de code ou menu.',
    defaultAttrs: {},
    width: 140,
    height: 150,
    pinInfo: [
      { name: 'R1', x: 20, y: 140 },
      { name: 'R2', x: 35, y: 140 },
      { name: 'R3', x: 50, y: 140 },
      { name: 'R4', x: 65, y: 140 },
      { name: 'C1', x: 80, y: 140 },
      { name: 'C2', x: 95, y: 140 },
      { name: 'C3', x: 110, y: 140 },
      { name: 'C4', x: 125, y: 140 }
    ]
  },
  {
    type: 'wokwi-ky-040',
    name: 'Encodeur Rotatif KY-040',
    category: 'inputs',
    description: 'Encodeur rotatif incrémental 360° avec bouton-poussoir intégré.',
    defaultAttrs: {},
    width: 70,
    height: 80,
    pinInfo: [
      { name: 'CLK', x: 15, y: 70 },
      { name: 'DT', x: 28, y: 70 },
      { name: 'SW', x: 41, y: 70 },
      { name: '+', x: 54, y: 70 },
      { name: 'GND', x: 67, y: 70 }
    ]
  },
  {
    type: 'wokwi-rotary-dialer',
    name: 'Cadran Rotatif Téléphonique',
    category: 'inputs',
    description: 'Cadran rotatif vintage générant des impulsions décadiques.',
    defaultAttrs: {},
    width: 100,
    height: 100,
    pinInfo: [
      { name: 'SHUNT', x: 30, y: 90 },
      { name: 'PULSE', x: 50, y: 90 },
      { name: 'GND', x: 70, y: 90 }
    ]
  },
  {
    type: 'wokwi-ir-remote',
    name: 'Télécommande Infrarouge Virtuelle',
    category: 'inputs',
    description: 'Télécommande IR virtuelle émettant des trames NEC.',
    defaultAttrs: {},
    width: 70,
    height: 140,
    pinInfo: []
  },
  {
    type: 'wokwi-tilt-switch',
    name: 'Capteur d’Inclinaison à Bille',
    category: 'inputs',
    description: 'Contacteur fermé ou ouvert selon l’angle d’inclinaison mécanique.',
    defaultAttrs: {},
    width: 45,
    height: 45,
    pinInfo: [
      { name: '1', x: 15, y: 35 },
      { name: '2', x: 30, y: 35 }
    ]
  },

  // --- Capteurs ---
  {
    type: 'wokwi-hc-sr04',
    name: 'Capteur Ultrason HC-SR04',
    category: 'sensors',
    description: 'Télémètre ultrason sans contact mesurant de 2 cm à 400 cm.',
    defaultAttrs: { distance: '30' },
    width: 130,
    height: 60,
    pinInfo: [
      { name: 'VCC', x: 35, y: 55, description: 'Alimentation 5V' },
      { name: 'TRIG', x: 52, y: 55, description: 'Impulsion déclenchement (10µs)' },
      { name: 'ECHO', x: 70, y: 55, description: 'Durée impulsion proportionnelle à la distance' },
      { name: 'GND', x: 88, y: 55, description: 'Masse' }
    ]
  },
  {
    type: 'wokwi-dht22',
    name: 'Capteur Température/Humidité DHT22',
    category: 'sensors',
    description: 'Capteur numérique haute précision de température (-40 à +80°C) et d’humidité (0-100%).',
    defaultAttrs: { temperature: '24', humidity: '50' },
    width: 70,
    height: 90,
    pinInfo: [
      { name: 'VCC', x: 15, y: 80 },
      { name: 'SDA', x: 30, y: 80, description: 'Signal données' },
      { name: 'NC', x: 45, y: 80 },
      { name: 'GND', x: 60, y: 80 }
    ]
  },
  {
    type: 'wokwi-pir-motion-sensor',
    name: 'Détecteur de Présence PIR',
    category: 'sensors',
    description: 'Détecteur infrarouge passif signalant le passage ou le mouvement humain.',
    defaultAttrs: {},
    width: 90,
    height: 90,
    pinInfo: [
      { name: 'GND', x: 25, y: 80 },
      { name: 'OUT', x: 45, y: 80, description: 'Signal logique haut sur détection' },
      { name: 'VCC', x: 65, y: 80 }
    ]
  },
  {
    type: 'wokwi-photoresistor-sensor',
    name: 'Module Photorésistance LDR',
    category: 'sensors',
    description: 'Capteur d’intensité lumineuse ambiante avec sorties analogique et seuil numérique.',
    defaultAttrs: { lux: '300' },
    width: 70,
    height: 60,
    pinInfo: [
      { name: 'VCC', x: 15, y: 50 },
      { name: 'GND', x: 30, y: 50 },
      { name: 'DO', x: 45, y: 50, description: 'Seuil numérique' },
      { name: 'AO', x: 60, y: 50, description: 'Tension analogique' }
    ]
  },
  {
    type: 'wokwi-ntc-temperature-sensor',
    name: 'Sonde de Température NTC',
    category: 'sensors',
    description: 'Thermistance à coefficient de température négatif pour mesure thermique.',
    defaultAttrs: { temperature: '25' },
    width: 70,
    height: 60,
    pinInfo: [
      { name: 'VCC', x: 15, y: 50 },
      { name: 'GND', x: 30, y: 50 },
      { name: 'DO', x: 45, y: 50 },
      { name: 'AO', x: 60, y: 50 }
    ]
  },
  {
    type: 'wokwi-mpu6050',
    name: 'Centrale Inertielle 6-Axes MPU6050',
    category: 'sensors',
    description: 'Accéléromètre 3 axes + gyroscope 3 axes I2C avec processeur DMP.',
    defaultAttrs: {},
    width: 80,
    height: 70,
    pinInfo: [
      { name: 'VCC', x: 10, y: 60 },
      { name: 'GND', x: 20, y: 60 },
      { name: 'SCL', x: 30, y: 60 },
      { name: 'SDA', x: 40, y: 60 },
      { name: 'XDA', x: 50, y: 60 },
      { name: 'XCL', x: 60, y: 60 },
      { name: 'AD0', x: 70, y: 60 },
      { name: 'INT', x: 80, y: 60 }
    ]
  },
  {
    type: 'wokwi-ds1307',
    name: 'Horloge Temps Réel RTC DS1307',
    category: 'sensors',
    description: 'Horloge calendrier temps réel I2C sauvegardée sur pile bouton.',
    defaultAttrs: {},
    width: 70,
    height: 60,
    pinInfo: [
      { name: 'SQW', x: 15, y: 50 },
      { name: 'SCL', x: 28, y: 50 },
      { name: 'SDA', x: 41, y: 50 },
      { name: 'VCC', x: 54, y: 50 },
      { name: 'GND', x: 67, y: 50 }
    ]
  },
  {
    type: 'wokwi-hx711',
    name: 'Convertisseur Jauge de Masse HX711',
    category: 'sensors',
    description: 'ADC 24 bits de pesage pour capteur de force / jauge de contrainte.',
    defaultAttrs: {},
    width: 80,
    height: 60,
    pinInfo: [
      { name: 'VCC', x: 15, y: 50 },
      { name: 'DT', x: 30, y: 50 },
      { name: 'SCK', x: 45, y: 50 },
      { name: 'GND', x: 60, y: 50 }
    ]
  },
  {
    type: 'wokwi-gas-sensor',
    name: 'Détecteur de Gaz MQ',
    category: 'sensors',
    description: 'Capteur de fumée, méthane, butane ou GPL.',
    defaultAttrs: { gasLevel: '0' },
    width: 80,
    height: 80,
    pinInfo: [
      { name: 'VCC', x: 15, y: 70 },
      { name: 'GND', x: 30, y: 70 },
      { name: 'DO', x: 45, y: 70 },
      { name: 'AO', x: 60, y: 70 }
    ]
  },
  {
    type: 'wokwi-flame-sensor',
    name: 'Capteur Optique de Flamme',
    category: 'sensors',
    description: 'Photodétecteur IR haute sensibilité pour détection incendie.',
    defaultAttrs: {},
    width: 70,
    height: 60,
    pinInfo: [
      { name: 'VCC', x: 15, y: 50 },
      { name: 'GND', x: 30, y: 50 },
      { name: 'DO', x: 45, y: 50 },
      { name: 'AO', x: 60, y: 50 }
    ]
  },
  {
    type: 'wokwi-small-sound-sensor',
    name: 'Capteur Sonore Miniature (Micro)',
    category: 'sensors',
    description: 'Microphone electret miniature pour détection de clappement ou bruit.',
    defaultAttrs: {},
    width: 70,
    height: 50,
    pinInfo: [
      { name: 'VCC', x: 15, y: 40 },
      { name: 'GND', x: 30, y: 40 },
      { name: 'DO', x: 45, y: 40 },
      { name: 'AO', x: 60, y: 40 }
    ]
  },
  {
    type: 'wokwi-big-sound-sensor',
    name: 'Capteur Sonore Haute Sensibilité',
    category: 'sensors',
    description: 'Microphone amplifié avec potentiomètre d’ajustement de gain.',
    defaultAttrs: {},
    width: 80,
    height: 60,
    pinInfo: [
      { name: 'VCC', x: 15, y: 50 },
      { name: 'GND', x: 30, y: 50 },
      { name: 'DO', x: 45, y: 50 },
      { name: 'AO', x: 60, y: 50 }
    ]
  },
  {
    type: 'wokwi-heart-beat-sensor',
    name: 'Capteur de Rythme Cardiaque (Pulses)',
    category: 'sensors',
    description: 'Capteur optique de pulsation sanguine et fréquence cardiaque.',
    defaultAttrs: {},
    width: 60,
    height: 60,
    pinInfo: [
      { name: 'S', x: 15, y: 50 },
      { name: 'VCC', x: 30, y: 50 },
      { name: 'GND', x: 45, y: 50 }
    ]
  },
  {
    type: 'wokwi-ir-receiver',
    name: 'Récepteur Infrarouge 38kHz',
    category: 'sensors',
    description: 'Photodétecteur IR 38kHz démodulateur pour télécommandes.',
    defaultAttrs: {},
    width: 50,
    height: 50,
    pinInfo: [
      { name: 'OUT', x: 15, y: 40 },
      { name: 'GND', x: 28, y: 40 },
      { name: 'VCC', x: 41, y: 40 }
    ]
  },

  // --- Moteurs & Actionneurs ---
  {
    type: 'wokwi-servo',
    name: 'Servomoteur SG90 (Micro-Servo)',
    category: 'actuators',
    description: 'Servomoteur rotatif standard 0° à 180° commandé par signal PWM.',
    defaultAttrs: {},
    width: 90,
    height: 90,
    pinInfo: [
      { name: 'GND', x: 25, y: 80, description: 'Masse (Fil brun/noir)' },
      { name: 'V+', x: 45, y: 80, description: 'Alimentation 5V (Fil rouge)' },
      { name: 'PWM', x: 65, y: 80, description: 'Signal de commande PWM (Fil orange/jaune)' }
    ]
  },
  {
    type: 'wokwi-stepper-motor',
    name: 'Moteur Pas-à-Pas NEMA 17',
    category: 'actuators',
    description: 'Moteur pas-à-pas 4 fils bipolaire pour positionnement de précision.',
    defaultAttrs: { size: '17' },
    width: 110,
    height: 110,
    pinInfo: [
      { name: 'A+', x: 25, y: 100 },
      { name: 'A-', x: 45, y: 100 },
      { name: 'B+', x: 65, y: 100 },
      { name: 'B-', x: 85, y: 100 }
    ]
  },
  {
    type: 'wokwi-biaxial-stepper',
    name: 'Moteur Pas-à-Pas Biaxial',
    category: 'actuators',
    description: 'Double axe motorisé pour jauges et instrumentation de tableau de bord.',
    defaultAttrs: {},
    width: 100,
    height: 100,
    pinInfo: [
      { name: '1A', x: 20, y: 90 },
      { name: '1B', x: 40, y: 90 },
      { name: '2A', x: 60, y: 90 },
      { name: '2B', x: 80, y: 90 }
    ]
  },
  {
    type: 'wokwi-buzzer',
    name: 'Buzzer Piézoélectrique',
    category: 'actuators',
    description: 'Transducteur sonore pour signaux d’alerte et mélodies PWM tone().',
    defaultAttrs: {},
    width: 50,
    height: 50,
    pinInfo: [
      { name: '1', x: 15, y: 40, description: 'Signal / Positif (+)' },
      { name: '2', x: 35, y: 40, description: 'Masse (-)' }
    ]
  },
  {
    type: 'wokwi-relay-module',
    name: 'Module Relais 5V 1 Canal',
    category: 'actuators',
    description: 'Relais électromécanique avec isolation optocouplée (250VAC/10A).',
    defaultAttrs: {},
    width: 100,
    height: 70,
    pinInfo: [
      { name: 'VCC', x: 15, y: 60 },
      { name: 'GND', x: 30, y: 60 },
      { name: 'IN', x: 45, y: 60, description: 'Déclencheur logique' },
      { name: 'NO', x: 65, y: 15, description: 'Normalement Ouvert' },
      { name: 'COM', x: 80, y: 15, description: 'Commun' },
      { name: 'NC', x: 95, y: 15, description: 'Normalement Fermé' }
    ]
  },

  // --- Passifs, Stockage & Debug ---
  {
    type: 'wokwi-resistor',
    name: 'Résistance 1/4W',
    category: 'passives',
    description: 'Résistance traversante avec bague de couleurs et valeur personnalisable (Ohms).',
    defaultAttrs: { value: '220' },
    width: 60,
    height: 20,
    pinInfo: [
      { name: '1', x: 5, y: 10, description: 'Borne 1' },
      { name: '2', x: 55, y: 10, description: 'Borne 2' }
    ]
  },
  {
    type: 'wokwi-microsd-card',
    name: 'Module Lecteur Carte MicroSD',
    category: 'passives',
    description: 'Lecteur de carte mémoire SD / FAT32 piloté par bus SPI.',
    defaultAttrs: {},
    width: 80,
    height: 70,
    pinInfo: [
      { name: 'CS', x: 15, y: 60 },
      { name: 'DI', x: 26, y: 60 },
      { name: 'VDD', x: 37, y: 60 },
      { name: 'CLK', x: 48, y: 60 },
      { name: 'VSS', x: 59, y: 60 },
      { name: 'DO', x: 70, y: 60 }
    ]
  },
  {
    type: 'wokwi-logic-analyzer',
    name: 'Analyseur Logique 8 Canaux',
    category: 'passives',
    description: 'Sonde de capture de signaux numériques pour export de chronogrammes VCD.',
    defaultAttrs: {},
    width: 120,
    height: 60,
    pinInfo: [
      { name: 'D0', x: 15, y: 50 },
      { name: 'D1', x: 27, y: 50 },
      { name: 'D2', x: 39, y: 50 },
      { name: 'D3', x: 51, y: 50 },
      { name: 'D4', x: 63, y: 50 },
      { name: 'D5', x: 75, y: 50 },
      { name: 'D6', x: 87, y: 50 },
      { name: 'D7', x: 99, y: 50 },
      { name: 'GND', x: 111, y: 50 }
    ]
  }
];

function generateCatalogJson() {
  const catalog = {
    version: '1.0.0',
    totalParts: CATALOG_PARTS.length,
    updatedAt: new Date().toISOString(),
    parts: CATALOG_PARTS
  };

  const sharedDir = path.resolve(__dirname, '../../shared');
  if (!fs.existsSync(sharedDir)) {
    fs.mkdirSync(sharedDir, { recursive: true });
  }

  const outputPath = path.join(sharedDir, 'catalog.json');
  fs.writeFileSync(outputPath, JSON.stringify(catalog, null, 2), 'utf-8');
  console.log(`[Catalog] Generated ${CATALOG_PARTS.length} components into ${outputPath}`);

}

generateCatalogJson();
