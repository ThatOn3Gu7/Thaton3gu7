// Generates every profile SVG into ../assets. Run: node tools/build.mjs [name…]
// assets/github-stats-dark.svg and assets/github-stats-light.svg are NEVER touched:
// they are not produced here and the writer below refuses to write to them.
// (Their numbers are refreshed separately by tools/update-stats.mjs.)
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES } from './lib.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'assets');
mkdirSync(out, { recursive: true });

const only = process.argv.slice(2);
const mods = ['hero', 'sections', 'about', 'stack', 'projects', 'connect', 'footer'];

(async () => {
  for (const m of mods) {
    const mod = await import(`./${m}.mjs`).catch((e) => { if (e.code === 'ERR_MODULE_NOT_FOUND') return null; throw e; });
    if (!mod) { console.log('skip', m); continue; }
    for (const [name, fn] of Object.entries(mod)) {
      if (typeof fn !== 'function') continue;
      if (only.length && !only.some((o) => m.startsWith(o) || name.startsWith(o))) continue;
      // each export is (theme) => svg  OR  () => { [file]: (theme)=>svg }
      const items = fn.length === 0 ? fn() : { [name]: fn };
      for (const [file, gen] of Object.entries(items)) {
        for (const t of Object.values(THEMES)) {
          const path = join(out, `${file}-${t.name}.svg`);
          if (/github-stats-/.test(path)) throw new Error('refusing to touch stats artwork');
          const svg = gen(t);
          writeFileSync(path, svg);
          console.log('wrote', `assets/${file}-${t.name}.svg`, (svg.length / 1024).toFixed(1) + ' KB');
        }
      }
    }
  }
})().catch((e) => { console.error(e); process.exit(1); });
