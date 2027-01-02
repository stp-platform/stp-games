// Local review only. A classic inline script also works from a file URL,
// where ES module requests for neighbouring files can be denied.
import assert from 'node:assert/strict';
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../../..');
if (!process.argv[2]) throw Error('Pass the private circuits research directory');
const out = resolve(process.argv[2], 'jouable');
assert(!out.startsWith(root + '/'), 'Keep the review outside the site');
const result = await build({
  root, configFile: false, cacheDir: '.h2a/vite-jouable', publicDir: false, logLevel: 'error',
  define: { __KART_REVIEW__: 'true' },
  build: {
    write: false, target: 'es2022', minify: true, modulePreload: false,
    lib: { entry: join(here, 'play.mjs'), formats: ['iife'], name: 'Paris' },
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
const output = (Array.isArray(result) ? result : [result]).flatMap(r => r.output);
assert.equal(output.length, 1, output.map(f => f.fileName).join(', '));
const [chunk] = output;
assert(chunk.type === 'chunk' && !chunk.imports.length && !chunk.dynamicImports.length);
const template = await readFile(join(here, 'page.html'), 'utf8');
const html = template.replace('/* BUNDLE */', () => chunk.code.replace(/<\/script/gi, '<\\/script'));
const bytes = Buffer.byteLength(html);
assert(bytes > chunk.code.length && bytes < 32_000_000);
await mkdir(out, { recursive: true });
assert((await readdir(out)).every(f => f === 'index.html' || f === 'index.html.new'), 'Unexpected contents in ' + out);
await writeFile(join(out, 'index.html.new'), html);
await rename(join(out, 'index.html.new'), join(out, 'index.html'));
console.log(out, { files: 1, bytes });
