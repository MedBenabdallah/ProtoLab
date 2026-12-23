import * as Blockly from 'blockly';

// Register custom Arduino mechatronic blocks in Blockly
export function registerArduinoBlocks() {
  // Setup & Loop Main Structure Block
  Blockly.Blocks['arduino_setup_loop'] = {
    init: function () {
      this.appendDummyInput().appendField('⚙️ Structure Arduino Principale');
      this.appendStatementInput('SETUP').appendField('Au démarrage (setup) :');
      this.appendStatementInput('LOOP').appendField('Répéter indéfiniment (loop) :');
      this.setColour('#0284c7');
      this.setTooltip('Point d’entrée standard Arduino : code d’initialisation puis boucle infinie.');
      this.setDeletable(false);
    }
  };

  // Configure Pin Mode
  Blockly.Blocks['arduino_pin_mode'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('Configurer la broche')
        .appendField(new Blockly.FieldNumber(13, 0, 13), 'PIN')
        .appendField('en mode')
        .appendField(
          new Blockly.FieldDropdown([
            ['SORTIE (OUTPUT)', 'OUTPUT'],
            ['ENTRÉE (INPUT)', 'INPUT'],
            ['ENTRÉE PULLUP (INPUT_PULLUP)', 'INPUT_PULLUP']
          ]),
          'MODE'
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#0284c7');
      this.setTooltip('Définit la direction numérique d’une broche (pinMode).');
    }
  };

  // Digital Write (LED / Digital Output)
  Blockly.Blocks['arduino_digital_write'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('Écrire sur broche')
        .appendField(new Blockly.FieldNumber(13, 0, 13), 'PIN')
        .appendField('état')
        .appendField(
          new Blockly.FieldDropdown([
            ['HAUT / ALLUMÉ (HIGH)', 'HIGH'],
            ['BAS / ÉTEINT (LOW)', 'LOW']
          ]),
          'STATE'
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#10b981');
      this.setTooltip('Active ou désactive une sortie numérique (digitalWrite).');
    }
  };

  // Turn Servo Motor
  Blockly.Blocks['arduino_servo_write'] = {
    init: function () {
      this.appendValueInput('ANGLE')
        .setCheck('Number')
        .appendField('🦾 Tourner Servomoteur (pin')
        .appendField(new Blockly.FieldNumber(10, 0, 13), 'PIN')
        .appendField(') à angle (°) :');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#f97316');
      this.setTooltip('Positionne le servomoteur à l’angle spécifié (0 à 180°).');
    }
  };

  // Read Ultrasonic Sensor (HC-SR04)
  Blockly.Blocks['arduino_read_ultrasonic'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('📡 Lire Distance Ultrason (cm) [TRIG:')
        .appendField(new Blockly.FieldNumber(9, 0, 13), 'TRIG')
        .appendField('ECHO:')
        .appendField(new Blockly.FieldNumber(8, 0, 13), 'ECHO')
        .appendField(']');
      this.setOutput(true, 'Number');
      this.setColour('#8b5cf6');
      this.setTooltip('Mesure la distance en centimètres via impulsion ultrason HC-SR04.');
    }
  };

  // Read Analog Pin (Potentiometer)
  Blockly.Blocks['arduino_analog_read'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('Lire entrée analogique')
        .appendField(
          new Blockly.FieldDropdown([
            ['A0', 'A0'],
            ['A1', 'A1'],
            ['A2', 'A2'],
            ['A3', 'A3'],
            ['A4', 'A4'],
            ['A5', 'A5']
          ]),
          'PIN'
        );
      this.setOutput(true, 'Number');
      this.setColour('#06b6d4');
      this.setTooltip('Lit la valeur de tension sur une entrée analogique (0 à 1023).');
    }
  };

  // Read Digital Button
  Blockly.Blocks['arduino_digital_read'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('Lire bouton broche')
        .appendField(new Blockly.FieldNumber(2, 0, 13), 'PIN');
      this.setOutput(true, 'Boolean');
      this.setColour('#06b6d4');
      this.setTooltip('Renvoie vrai si le bouton / la broche est à l’état HAUT.');
    }
  };

  // Send Telemetry JSON (for 3D Twin coupling)
  Blockly.Blocks['arduino_telemetry_json'] = {
    init: function () {
      this.appendDummyInput().appendField('📊 Émettre Télémétrie Jumeau 3D (JSON Série)');
      this.appendValueInput('DIST').setCheck('Number').appendField('Distance (cm) :');
      this.appendValueInput('ANGLE').setCheck('Number').appendField('Angle Servo (°) :');
      this.appendValueInput('LED').setCheck(['Number', 'Boolean']).appendField('État LED :');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#ec4899');
      this.setTooltip('Émet une trame {"dist":X,"angle":Y,"led":Z} sur le port série à 115200 bauds.');
    }
  };

  // Delay Milliseconds
  Blockly.Blocks['arduino_delay'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('⏳ Attendre')
        .appendField(new Blockly.FieldNumber(200, 1, 10000), 'MS')
        .appendField('millisecondes');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#64748b');
      this.setTooltip('Pause l’exécution pendant la durée indiquée (delay).');
    }
  };

  // Buzzer Tone
  Blockly.Blocks['arduino_tone'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('🔔 Faire sonner buzzer (pin')
        .appendField(new Blockly.FieldNumber(11, 0, 13), 'PIN')
        .appendField(') à')
        .appendField(new Blockly.FieldNumber(1000, 50, 10000), 'FREQ')
        .appendField('Hz');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#f59e0b');
      this.setTooltip('Émet une tonalité sonore sur la broche (tone).');
    }
  };

  // Universal Advanced Code Module (Covers any of the 55 components without blocking Blockly)
  Blockly.Blocks['module_avance_code'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('🧩 Module Avancé (C++ brut) :')
        .appendField(new Blockly.FieldTextInput('// Code spécifique composant'), 'RAW_CODE');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#475569');
      this.setTooltip('Permet d’insérer du code direct pour n’importe lequel des 55+ composants Wokwi.');
    }
  };
}
