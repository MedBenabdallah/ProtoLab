const { cpSync } = require('node:fs');
const { resolve } = require('node:path');

cpSync(
  resolve(__dirname, '../node_modules/blockly/media'),
  resolve(__dirname, '../public/blockly-media'),
  { recursive: true }
);
