/* Сборка скрипта: node tools/bundle.mjs */
import { dirname, resolve } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { existsSync } from 'node:fs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), nm = [process.env.NM, resolve(root, 'node_modules')].find(p => p && existsSync(p)); if (!nm) throw new Error('Сначала выполните npm install в папке source');
export async function bundle() { const { build } = await import(pathToFileURL(resolve(nm, 'esbuild/lib/main.js'))); await build({ entryPoints: [resolve(root, 'src/main.js')], bundle: true, minify: true, format: 'iife', charset: 'utf8', legalComments: 'none', outfile: resolve(root, '../presentation/js/hardware-lab.js'), nodePaths: [nm], loader: { '.json': 'json' }, logLevel: 'error' }); }
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await bundle();
