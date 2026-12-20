// Rigenera api/_icone.js (icone pixel per Satori) da src/icons-data.js e src/catalog.js: node tools/icone-api.mjs
import { writeFileSync } from 'node:fs';
import { ICONS } from '../src/icons-data.js';
import { BY_KEY } from '../src/catalog.js';
const CIBI = Object.fromEntries(Object.entries(BY_KEY).map(([k, f]) => [k, f.icon]));
writeFileSync(new URL('../api/_icone.js', import.meta.url),
  '// Generato da tools/icone-api.mjs: non modificare a mano.\nexport const ICONS = ' + JSON.stringify(ICONS) + ';\nexport const CIBI = ' + JSON.stringify(CIBI) + ';\n');
