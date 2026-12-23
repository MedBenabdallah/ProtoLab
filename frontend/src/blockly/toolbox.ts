export const BLOCKLY_TOOLBOX = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: '⚙️ Structure',
      colour: '#0284c7',
      contents: [
        { kind: 'block', type: 'arduino_setup_loop' },
        { kind: 'block', type: 'arduino_delay' }
      ]
    },
    {
      kind: 'category',
      name: '💡 E/S & Actionneurs',
      colour: '#10b981',
      contents: [
        { kind: 'block', type: 'arduino_pin_mode' },
        { kind: 'block', type: 'arduino_digital_write' },
        { kind: 'block', type: 'arduino_servo_write' },
        { kind: 'block', type: 'arduino_tone' }
      ]
    },
    {
      kind: 'category',
      name: '📡 Capteurs & Entrées',
      colour: '#8b5cf6',
      contents: [
        { kind: 'block', type: 'arduino_read_ultrasonic' },
        { kind: 'block', type: 'arduino_analog_read' },
        { kind: 'block', type: 'arduino_digital_read' }
      ]
    },
    {
      kind: 'category',
      name: '📊 Jumeau 3D & Télémétrie',
      colour: '#ec4899',
      contents: [{ kind: 'block', type: 'arduino_telemetry_json' }]
    },
    {
      kind: 'category',
      name: '🧩 Module Avancé (55+)',
      colour: '#475569',
      contents: [{ kind: 'block', type: 'module_avance_code' }]
    }
  ]
};
