import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { Script } from 'node:vm';

const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8').trim();
const version = read('CHANGELOG.md').match(/^## (\d+\.\d+\.\d+)$/m)?.[1];
if (!version) throw new Error('Missing release version');
const css = ['card', 'compact', 'full', 'west', 'east', 'layout'].map(name => read('src/' + name + '.css')).join('\n');
const code = ['temperature', 'core', 'icons', 'scenes', 'panoramas', 'west', 'east', 'layout', 'template', 'placement', 'editor', 'card']
  .map(name => read('src/' + name + '.js')).join('\n');
const marker = "/*STYLE*/''";
if (code.split(marker).length !== 2) throw new Error('Missing or duplicate style placeholder');
const output = `// AutoPulse ${version}\n(() => {\n'use strict';\n${code.replace(marker, () => JSON.stringify(css))}\n})();\n`;
new Script(output);
mkdirSync(new URL('dist/', root), {recursive:true});
writeFileSync(new URL('dist/autopulse-card.js', root), output);
