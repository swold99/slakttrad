// Bygger den privata familjeutgåvan: en fristående HTML-fil med namn på
// nutida personer. Kör:  node bygg-privat.mjs
// Läser privat/familj.js (pushas aldrig) och skriver privat/simons-slakt-privat.html.
// Finns privat/losenord.txt krypteras samma sida också till familj/index.html,
// som kan pushas: den går bara att läsa med lösenordet.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';
import vm from 'node:vm';
import { encryptPayload, normalizePassword } from './familj-krypto.mjs';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const PRIV_FILE = 'privat/familj.js';
const OUT = 'privat/simons-slakt-privat.html';

if (!existsSync(new URL(PRIV_FILE, import.meta.url))) {
  console.error(`Hittar inte ${PRIV_FILE}.`);
  process.exit(1);
}

const data = read('data.js'), priv = read(PRIV_FILE), app = read('app.js'), css = read('style.css');
const language = read('sprak.js');
const mapData = read('karta-data.js'), map = read('karta.js');

const pdfFonts = ['NotoSans-Regular.ttf', 'NotoSans-Bold.ttf'].map(name =>
  readFileSync(new URL('vendor/pdf/' + name, import.meta.url)).toString('base64'));
const pdfAssets = [
  read('vendor/pdf/jspdf.umd.min.js'),
  'window.SLAKT_PDF_FONTS = ' + JSON.stringify(pdfFonts) + ';',
  read('bok-nb.js'),
  ...(existsSync(new URL('privat/bok-nb.js', import.meta.url)) ? [read('privat/bok-nb.js')] : []),
  read('skriv-ut.js')
];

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
const scripts = [language, data, priv, mapData + map, ...pdfAssets, app]
  .map(source => `<script>\n${inline(source)}\n</script>`).join('\n');
let html = read('index.html')
  .replace(/<link rel="stylesheet" href="style\.css(\?[^"]*)?">/, () => `<style>\n${css}\n</style>`)
  .replace(/\s*<script src="(sprak|data|karta-data|karta|bok-nb|skriv-ut|app)\.js(\?[^"]*)?" defer><\/script>/g, '')
  .replace(/<title>[^<]*<\/title>/, '<title>Simons släkt – privat familjeutgåva</title>\n<meta name="robots" content="noindex, nofollow">')
  .replace('<body>', '<body>\n<div class="priv-banner"><b data-i18n>Privat familjeutgåva.</b> <span data-i18n>Innehåller namn på levande personer – dela bara inom familjen.</span></div>')
  .replace(/<p id="edition-footer">.*?<\/p>/, '<p id="edition-footer"><b data-i18n>Simons släkt – privat familjeutgåva.</b> <span data-i18n>Innehåller namn och årtal för levande personer. Dela bara inom familjen.</span></p>')
  .replace('</body>', () => scripts + '\n</body>');

// Lokala file:-bilder går inte att läsa från en canvas i alla webbläsare.
// Bädda in dem bara i den fristående filen. Webbutgåvan hämtar dem från sajten.
const { photos, stories } = ctx.window.SLAKT;
const offlineImages = {};
for (const photo of [...photos, ...stories.map(s => s.photo)]) {
  const src = photo?.src;
  if (!/^[a-z0-9][a-z0-9.-]*\.(png|jpe?g|webp|avif)$/i.test(src || '') || offlineImages[src]) continue;
  const type = src.split('.').pop().toLowerCase().replace(/^jpg$/, 'jpeg');
  offlineImages[src] = 'data:image/' + type + ';base64,' + readFileSync(new URL(src, import.meta.url)).toString('base64');
}
const offline = html.replace('<body>', () => '<body><script>window.SLAKT_IMAGES = ' + JSON.stringify(offlineImages) + ';</script>');
writeFileSync(new URL(OUT, import.meta.url), offline);
const named = Object.values(P.update || {}).filter(u => u.name).length + (P.add || []).length;
console.log(`Klart: ${OUT} (${Math.round(offline.length / 1024)} kB, ${named} namngivna nutida personer)`);

// ------------------------------------------------------------ krypterad version
const PW_FILE = 'privat/losenord.txt', SALT_FILE = 'privat/salt.txt';
const url = f => new URL(f, import.meta.url);
if (!existsSync(url(PW_FILE))) {
  console.log(`(Ingen ${PW_FILE} – hoppar över den lösenordsskyddade sidan.)`);
} else {
  const pw = normalizePassword(read(PW_FILE));
  if (!pw) { console.error(`${PW_FILE} är tom.`); process.exit(1); }
  if (pw.length < 16) console.warn(`Varning: lösenordet är bara ${pw.length} tecken. Längre är säkrare, t.ex. fyra–fem ord.`);
  // saltet sparas så att "kom ihåg mig" fortsätter fungera efter ombyggen
  if (!existsSync(url(SALT_FILE))) writeFileSync(url(SALT_FILE), Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64') + '\n');
  const salt = Buffer.from(read(SALT_FILE).trim(), 'base64');
  const payload = await encryptPayload(new TextEncoder().encode(html), pw, salt);
  const page = read('familj-las.html').replace('/*PAYLOAD*/null', () => JSON.stringify(payload));
  mkdirSync(url('familj/'), { recursive: true });
  writeFileSync(url('familj/index.html'), page);
  console.log(`Klart: familj/index.html (krypterad, ${Math.round(page.length / 1024)} kB) – committa och pusha för att publicera.`);
}
