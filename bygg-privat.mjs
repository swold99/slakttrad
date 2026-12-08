// Bygger den privata familjeutgåvan: en fristående HTML-fil med namn på
// nutida personer. Kör:  node bygg-privat.mjs
// Läser privat/familj.js (pushas aldrig) och skriver privat/simons-slakt-privat.html.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const PRIV_FILE = 'privat/familj.js';
const OUT = 'privat/simons-slakt-privat.html';

if (!existsSync(new URL(PRIV_FILE, import.meta.url))) {
  console.error(`Hittar inte ${PRIV_FILE}.`);
  process.exit(1);
}

const data = read('data.js'), priv = read(PRIV_FILE), app = read('app.js'), css = read('style.css');

// kontrollera att alla id:n går ihop innan vi bygger
const ctx = { window: {} };
vm.runInNewContext(data + '\n' + priv, ctx);
const { people } = ctx.window.SLAKT, P = ctx.window.SLAKT_PRIVATE;
const ids = new Set([...people.map(p => p.id), ...(P.add || []).map(p => p.id)]);
const problems = [];
for (const [id, u] of Object.entries(P.update || {})) {
  if (!ids.has(id)) problems.push(`update: okänt id "${id}"`);
  for (const par of u.parents || []) if (!ids.has(par)) problems.push(`${id}: okänd förälder "${par}"`);
}
for (const r of P.add || []) for (const par of r.parents || []) if (!ids.has(par)) problems.push(`${r.id}: okänd förälder "${par}"`);
if (problems.length) { console.error('Fel i ' + PRIV_FILE + ':\n  ' + problems.join('\n  ')); process.exit(1); }

const inline = s => s.replace(/<\/script/gi, '<\\/script');
let html = read('index.html')
  .replace(/<link rel="stylesheet" href="style\.css(\?[^"]*)?">/, () => `<style>\n${css}\n</style>`)
  .replace(/\s*<script src="(data|app)\.js(\?[^"]*)?" defer><\/script>/g, '')
  .replace(/<title>[^<]*<\/title>/, '<title>Simons släkt – privat familjeutgåva</title>\n<meta name="robots" content="noindex, nofollow">')
  .replace('<body>', '<body>\n<div class="priv-banner"><b>Privat familjeutgåva.</b> Innehåller namn på levande personer – dela bara inom familjen.</div>')
  .replace(/<p><b>Simons släkt\.<\/b>[^<]*<\/p>/, '<p><b>Simons släkt – privat familjeutgåva.</b> Innehåller namn och årtal för levande personer. Dela bara inom familjen.</p>')
  .replace('</body>', () => `<script>\n${inline(data)}\n</script>\n<script>\n${inline(priv)}\n</script>\n<script>\n${inline(app)}\n</script>\n</body>`);

writeFileSync(new URL(OUT, import.meta.url), html);
const named = Object.values(P.update || {}).filter(u => u.name).length + (P.add || []).length;
console.log(`Klart: ${OUT} (${Math.round(html.length / 1024)} kB, ${named} namngivna nutida personer)`);
