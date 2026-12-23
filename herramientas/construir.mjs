/* Arma la versión que se publica: sin comentarios, con nombres internos acortados y sin archivos internos.
   Uso: npm i --no-save terser@5.51.4 && node construir.mjs <carpeta del programa> <carpeta de salida> [nombres,que,se,conservan] */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { minify } = createRequire(path.join(process.cwd(), 'x.js'))('terser');
const [src, out, keep = ''] = process.argv.slice(2);
if (!src || !out || path.resolve(src) === path.resolve(out)) throw new Error('Indica la carpeta del programa y otra de salida');
const QUITA = new Set(['.git', 'index.html', 'sw.js', 'README.md', 'LEEME.txt', 'CLAUDE.md', 'AGENTS.md', 'screenshots', '.github', 'herramientas', 'node_modules']);
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(src)) if (!QUITA.has(f)) fs.cpSync(path.join(src, f), path.join(out, f), { recursive: true });
if (/screenshots\//.test(fs.readFileSync(path.join(src, 'manifest.webmanifest'), 'utf8'))) fs.cpSync(path.join(src, 'screenshots'), path.join(out, 'screenshots'), { recursive: true });
const js = async (t, top) => (await minify(t, { ecma: 2020, compress: { passes: 2, toplevel: top, unsafe: false }, mangle: { toplevel: top, reserved: keep.split(',') }, format: { comments: false, ascii_only: false } })).code;
let h = fs.readFileSync(path.join(src, 'index.html'), 'utf8'), aviso = (h.match(/<!--[\s\S]*?-->/) || [''])[0], res = '', i = 0;
/* la copia publicada no lleva el interruptor de la licencia */
const sinLlave = t => t.replace(/const LIC = \{ on: true, /, 'const LIC = { ').replace(/\bLIC\.on\b/g, 'true');
for (const m of h.matchAll(/<script>([\s\S]*?)<\/script>/g)) { res += h.slice(i, m.index) + '<script>' + (await js(sinLlave(m[1]), true)).replace(/<\/script/gi, '<\\/script') + '</script>'; i = m.index + m[0].length; }
h = res + h.slice(i);
h = h.replace(/<style>([\s\S]*?)<\/style>/g, (_, c) => '<style>' + c.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '') + '</style>').replace(/<!--[\s\S]*?-->/, aviso);
fs.writeFileSync(path.join(out, 'index.html'), h);
fs.writeFileSync(path.join(out, 'sw.js'), await js(fs.readFileSync(path.join(src, 'sw.js'), 'utf8'), true));
console.log(path.basename(src), (fs.statSync(path.join(src, 'index.html')).size / 1024 | 0) + ' KB →', (h.length / 1024 | 0) + ' KB');
