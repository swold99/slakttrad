import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { decryptPayload, encryptPayload, iterations, normalizePassword } from './familj-krypto.mjs';

const privateDir = new URL('privat/', import.meta.url);
const archive = new URL('familj/kallmaterial.json', import.meta.url);
const names = ['familj.js', 'salt.txt'];
const passwordFile = new URL('losenord.txt', privateDir);

function readIfPresent(path) {
  try {
    return readFileSync(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

function writeAtomic(path, contents) {
  const temp = new URL(path.href + '.' + randomUUID() + '.tmp');
  try {
    writeFileSync(temp, contents, { flag: 'wx', mode: 0o600 });
    renameSync(temp, path);
  } finally {
    rmSync(temp, { force: true });
  }
}

function parseJson(contents) {
  try {
    return JSON.parse(contents.toString('utf8'));
  } catch {
    throw new Error('Arkivet har ogiltigt innehåll.');
  }
}

async function openArchive(contents, password) {
  const encrypted = parseJson(contents);
  if (encrypted?.iter !== iterations) throw new Error('Arkivet har okänt format.');
  try {
    return await decryptPayload(encrypted, password);
  } catch {
    throw new Error('Kontrollera familjelösenordet och arkivet.');
  }
}

async function save() {
  const password = normalizePassword(readFileSync(passwordFile, 'utf8'));
  if (!password) throw new Error('privat/losenord.txt är tom.');
  const files = Object.fromEntries(names.map(name => [
    name, readFileSync(new URL(name, privateDir)).toString('base64')
  ]));
  const payload = Buffer.from(JSON.stringify(files));
  const previous = readIfPresent(archive);
  if (previous) {
    const restored = await openArchive(previous, password).catch(() => null);
    if (restored?.equals(payload)) {
      console.log('Arkivet innehåller redan de lokala filerna.');
      return;
    }
  }
  const encrypted = await encryptPayload(payload, password);
  writeAtomic(archive, JSON.stringify(encrypted) + '\n');
  console.log('Sparade familj/kallmaterial.json.');
}

async function readPassword() {
  const output = new Writable({ write(_chunk, _encoding, done) { done(); } });
  const lines = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY === true });
  lines.on('SIGINT', () => lines.close());
  process.stderr.write('Familjelösenord: ');
  try {
    for await (const line of lines) {
      if (normalizePassword(line)) return line;
      break;
    }
    throw new Error('Inget familjelösenord angavs.');
  } finally {
    lines.close();
    process.stderr.write('\n');
  }
}

async function restore(replace) {
  const encrypted = readFileSync(archive);
  const entered = await readPassword();
  const password = normalizePassword(entered);
  const files = parseJson(await openArchive(encrypted, password));
  const updates = [];

  function prepare(path, name, contents) {
    const current = readIfPresent(path);
    if (current?.equals(contents)) return;
    if (current && !replace) {
      throw new Error(name + ' skiljer sig från arkivet. Spara lokala ändringar före import med --replace.');
    }
    updates.push({ path, contents });
  }

  for (const name of names) {
    const encoded = files?.[name];
    if (typeof encoded !== 'string') throw new Error('Arkivet saknar ' + name + '.');
    const contents = Buffer.from(encoded, 'base64');
    if (contents.toString('base64') !== encoded) throw new Error('Ogiltigt innehåll för ' + name + '.');
    prepare(new URL(name, privateDir), name, contents);
  }
  const currentPassword = readIfPresent(passwordFile);
  if (!currentPassword || normalizePassword(currentPassword.toString('utf8')) !== password) {
    prepare(passwordFile, 'losenord.txt', Buffer.from(entered + '\n'));
  }

  mkdirSync(privateDir, { recursive: true, mode: 0o700 });
  for (const { path, contents } of updates) writeAtomic(path, contents);
  console.log('Filerna i privat/ motsvarar arkivet.');
}

try {
  const args = process.argv.slice(2).join(' ');
  if (args === 'export') await save();
  else if (args === 'import' || args === 'import --replace') await restore(args.endsWith('--replace'));
  else throw new Error('Använd node synka-privat.mjs export eller node synka-privat.mjs import [--replace].');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
