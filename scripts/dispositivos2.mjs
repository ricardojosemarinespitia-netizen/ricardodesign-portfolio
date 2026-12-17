// Minifica css/dispositivos2.css y lo anexa (o reemplaza) al final de css/dispositivos.min.css entre /*disp2:ini*/ y /*disp2:fin*/;
// minifica js/pantallas.js -> js/pantallas.min.js; luego regenera resto.min.css. Uso: node scripts/dispositivos2.mjs
import fs from 'fs'; import { createRequire } from 'module'; import { execSync } from 'child_process';
const { transformSync } = createRequire('D:/DOCUMENTOS/COWORK GENERAL/AGENTES/node_modules/')('esbuild');
const min = transformSync(fs.readFileSync('css/dispositivos2.css', 'utf8'), { loader: 'css', minify: true }).code.trim();
let s = fs.readFileSync('css/dispositivos.min.css', 'utf8').replace(/\n?\/\*disp2:ini\*\/[\s\S]*?\/\*disp2:fin\*\//, '');
fs.writeFileSync('css/dispositivos.min.css', s.trimEnd() + '\n/*disp2:ini*/' + min + '/*disp2:fin*/\n'); console.log('disp2', min.length, 'bytes');
const js = transformSync(fs.readFileSync('js/pantallas.js', 'utf8'), { loader: 'js', minify: true, target: 'es2017' }).code;
fs.writeFileSync('js/pantallas.min.js', js); console.log('js/pantallas.min.js', js.length, 'bytes');
execSync('node scripts/resto.mjs', { stdio: 'inherit' });
