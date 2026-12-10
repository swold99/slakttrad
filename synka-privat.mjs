import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const privateDir = join(root, 'privat');
const archive = join(root, 'familj', 'kallmaterial.age');
const key = join(homedir(), '.config', 'slakttrad', 'age-key.txt');
const names = ['familj.js', 'losenord.txt', 'salt.txt'];

function age(operation, input) {
  const result = spawnSync('age', [operation, '--identity', key], {
    input,
    maxBuffer: Math.max(input.length * 2, 1024 * 1024)
  });
  if (result.error?.code === 'ENOENT') {
    throw new Error('Installera age 1.3 eller senare.');
  }
  if (result.status !== 0) {
    throw new Error(`age ${operation} misslyckades. Kontrollera arkivet och nyckeln i ${key}.`);
  }
  return result.stdout;
}

function readIfPresent(path) {
  try {
    return readFileSync(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

function writeAtomic(path, contents) {
  const temp = `${path}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temp, contents, { flag: 'wx', mode: 0o600 });
    renameSync(temp, path);
  } finally {
    rmSync(temp, { force: true });
  }
}

function save() {
  const files = Object.fromEntries(names.map(name => [
    name, readFileSync(join(privateDir, name)).toString('base64')
  ]));
  const payload = Buffer.from(JSON.stringify(files));
  const previous = readIfPresent(archive);
  if (previous && payload.equals(age('--decrypt', previous))) {
    console.log('Arkivet innehåller redan de lokala filerna.');
    return;
  }
  writeAtomic(archive, age('--encrypt', payload));
  console.log('Sparade familj/kallmaterial.age.');
}

function restore(replace) {
  const payload = age('--decrypt', readFileSync(archive));
  let files;
  try {
    files = JSON.parse(payload.toString('utf8'));
  } catch {
    throw new Error('Arkivet har ogiltigt innehåll.');
  }

  const updates = [];
  for (const name of names) {
    const encoded = files?.[name];
    if (typeof encoded !== 'string') throw new Error(`Arkivet saknar ${name}.`);
    const contents = Buffer.from(encoded, 'base64');
    if (contents.toString('base64') !== encoded) throw new Error(`Ogiltigt innehåll för ${name}.`);

    const path = join(privateDir, name);
    const current = readIfPresent(path);
    if (current?.equals(contents)) continue;
    if (current && !replace) {
      throw new Error(`${name} skiljer sig från arkivet. Spara dina lokala ändringar före import med --replace.`);
    }
    updates.push({ path, contents });
  }

  mkdirSync(privateDir, { recursive: true, mode: 0o700 });
  for (const { path, contents } of updates) writeAtomic(path, contents);
  console.log('Filerna i privat/ motsvarar arkivet.');
}

try {
  const args = process.argv.slice(2).join(' ');
  if (args === 'export') save();
  else if (args === 'import' || args === 'import --replace') restore(args.endsWith('--replace'));
  else throw new Error('Använd node synka-privat.mjs export eller node synka-privat.mjs import [--replace].');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
