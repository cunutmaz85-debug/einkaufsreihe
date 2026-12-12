// Einstieg für `node --test tests/` (Node löst das Verzeichnis zu dieser Datei auf).
// Lädt alle *.test.js dieses Ordners, jede Datei als eigener Block (describe) mit eigenem Server und Browser.
// Alternativ laufen die Dateien mit `node --test tests/*.test.js` parallel in getrennten Prozessen.
'use strict';
const { describe } = require('node:test');
const fs = require('fs');
const path = require('path');

const nur = process.env.TESTS ? process.env.TESTS.split(',').map(s => s.trim()) : null; // z. B. TESTS=liste,preise
fs.readdirSync(__dirname)
  .filter(f => f.endsWith('.test.js'))
  .filter(f => !nur || nur.includes(f.replace(/\.test\.js$/, '')))
  .sort()
  .forEach(f => describe(f.replace(/\.test\.js$/, ''), () => { require(path.join(__dirname, f)); }));
