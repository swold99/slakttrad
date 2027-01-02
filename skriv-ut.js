/* PDF-filer för vald person. Dokumenten skapas lokalt i webbläsaren. */
(() => {
'use strict';

const language = window.SLAKT_LANG;
const { tr } = language;

const assetRoot = new URL('vendor/pdf/', document.currentScript.src || location.href);
const fontFiles = ['NotoSans-Regular.ttf', 'NotoSans-Bold.ttf'];
let resources;
const margin = 16, width = 178, bottom = 278;
const ink = '#292821', muted = '#5B5B4D', line = '#DBD7CA';
const paper = '#F6F2E8', teal = '#285650', rust = '#A44433', pale = '#EAF0EA';
const thaiScript = /\p{Script=Thai}/u;

function loadFonts() {
  if (window.SLAKT_PDF_FONTS) return Promise.resolve(window.SLAKT_PDF_FONTS);
  return Promise.all(fontFiles.map(async name => {
    const response = await fetch(new URL(name, assetRoot));
    if (!response.ok) throw new Error('PDF-typsnittet kunde inte hämtas.');
    return new Uint8Array(await response.arrayBuffer());
  }));
}

function loadLibrary() {
  if (window.jspdf) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('jspdf.umd.min.js', assetRoot);
    script.onload = resolve;
    script.onerror = () => { script.remove(); reject(new Error('PDF-biblioteket kunde inte hämtas.')); };
    document.head.append(script);
  });
}

function setup() {
  resources ||= Promise.all([loadLibrary(), loadFonts()])
    .then(async ([, fonts]) => {
      const bytes = fonts.map(font => typeof font === 'string' ? Uint8Array.from(atob(font), ch => ch.charCodeAt(0)) : font);
      await Promise.all(bytes.map(async (font, i) => {
        const face = new FontFace('SlaktPdf', font, { weight: i === 0 ? '400' : '700' });
        document.fonts.add(await face.load());
      }));
      return bytes;
    }).catch(error => {
      resources = null;
      throw error;
    });
  return resources;
}

function years(p) {
  return [
    p.born || (!p.private ? p.bornDate?.slice(0, 4) : '') || '',
    !p.private ? p.died || p.diedDate?.slice(0, 4) || '' : ''
  ];
}

function parentSlots(p, person) {
  if (p.parents.length !== 1) return p.parents;
  const [id] = p.parents;
  return person(id)?.sex === 'f' ? [null, id] : [id];
}

function ancestry(center, person, relation) {
  const positions = [{ p: center, number: 1n, generation: 0, path: [], tree: [center.id], certain: true }];
  for (const entry of positions) {
    parentSlots(entry.p, person).forEach((id, index) => {
      const parent = id && person(id);
      if (!parent || parent.unknown || entry.tree.includes(id)) return;
      const path = [...entry.path, parent.sex || (index === 0 ? 'm' : 'f')];
      positions.push({
        p: parent, number: entry.number * 2n + BigInt(index), generation: entry.generation + 1,
        path, tree: [...entry.tree, id], role: relation(path),
        certain: entry.certain && !entry.p.tentative?.includes(id)
      });
    });
  }
  return positions;
}

function label(p, role) {
  return p.private ? role : p.name;
}

function numberOfYear(year) {
  const match = /^(?:(?:ca|uppgivet)\s+)?(\d{4})$/.exec(year);
  return match ? Number(match[1]) : null;
}

function birthRange(p) {
  if (p.caution) return null;
  const [value] = years(p);
  if (!/^\d{4}$/.test(value)) return null;
  const year = Number(value);
  if (!p.private && /^\d{4}-\d{2}-\d{2}$/.test(p.bornDate || '')) {
    const parsed = new Date(p.bornDate + 'T00:00:00Z');
    if (!Number.isNaN(+parsed) && parsed.toISOString().slice(0, 10) === p.bornDate && parsed.getUTCFullYear() === year) {
      const date = p.bornDate.split('-').map(Number);
      return [date, date];
    }
  }
  return [[year, 1, 1], [year, 12, 31]];
}

function ageAtBirth(parent, child) {
  const a = birthRange(parent), b = birthRange(child);
  if (!a || !b) return null;
  const age = (from, to) => to[0] - from[0] - Number(to[1] < from[1] || (to[1] === from[1] && to[2] < from[2]));
  const min = age(a[1], b[0]), max = age(a[0], b[1]);
  return min > 0 ? { min, max } : null;
}

function facts(positions, person) {
  const known = positions.slice(1);
  if (!known.length) return [];
  const deepest = known.at(-1);
  const dated = known.map(entry => ({ entry, year: numberOfYear(years(entry.p)[0]) }))
    .filter(({ year }) => year !== null)
    .sort((a, b) => a.year - b.year);
  const earliest = dated[0]?.entry;
  const out = [{
    title: tr('Längst bak i trädet'),
    value: tr('Generation ') + deepest.generation,
    detail: label(deepest.p, deepest.role) + (deepest.certain ? '' : tr(' (osäker länk)'))
  }];
  if (earliest) out.push({
    title: tr('Tidigast född enligt uppgifterna'), value: years(earliest.p)[0],
    detail: label(earliest.p, earliest.role) + (earliest.certain ? '' : tr(' (osäker länk)'))
  });

  // Åldrar gäller registrerade förälder-barn-länkar med kända födelseår.
  const compared = new Set(), ages = [];
  const byNumber = new Map(positions.map(entry => [entry.number, entry]));
  for (const entry of known) {
    if (!entry.certain) continue;
    const child = person(entry.tree.at(-2));
    const key = entry.p.id + ':' + child.id;
    if (compared.has(key)) continue;
    compared.add(key);
    const age = ageAtBirth(entry.p, child);
    if (age) ages.push({ ...age, entry, child: byNumber.get(entry.number / 2n) });
  }
  if (ages.length) {
    const youngestMax = Math.min(...ages.map(a => a.max));
    const oldestMin = Math.max(...ages.map(a => a.min));
    for (const [heading, tiedHeading, candidates, sort] of [
      [tr('Yngst när ett barn föddes'), tr('Bland de yngsta vid ett barns födelse'), ages.filter(a => a.min <= youngestMax), (a, b) => a.min - b.min || a.max - b.max],
      [tr('Äldst när ett barn föddes'), tr('Bland de äldsta vid ett barns födelse'), ages.filter(a => a.max >= oldestMin), (a, b) => b.max - a.max || b.min - a.min]
    ]) {
      const first = candidates.sort(sort)[0];
      const childLabel = first.child.generation ? label(first.child.p, first.child.role) : 'du';
      out.push({
        title: candidates.length > 1 ? tiedHeading : heading,
        value: first.min === first.max ? first.min + ' år' : first.min + '-' + first.max + ' år',
        detail: tr('{0} · när {1} föddes', label(first.entry.p, first.entry.role), childLabel),
        age: true
      });
    }
  }
  return out;
}

// Bevara kopierbar text och låt webbläsaren placera thailändska tontecken.
function shapedLine(doc, text, x, y, size, weight, color) {
  const pixelsPerMm = 14, fontSize = size * 25.4 / 72 * pixelsPerMm;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const typeface = (weight === 'bold' ? '700' : '400') + ' ' + fontSize + 'px SlaktPdf';
  ctx.font = typeface;
  const metrics = ctx.measureText(text);
  const left = Math.ceil(Math.max(0, metrics.actualBoundingBoxLeft)) + 2;
  const baseline = Math.ceil(metrics.actualBoundingBoxAscent) + 2;
  canvas.width = Math.ceil(Math.max(metrics.width, metrics.actualBoundingBoxRight)) + left + 2;
  canvas.height = baseline + Math.ceil(metrics.actualBoundingBoxDescent) + 2;
  ctx.font = typeface;
  ctx.fillStyle = color;
  ctx.fillText(text, left, baseline);
  doc.text(text, x, y, { renderingMode: 'invisible' });
  doc.addImage(canvas.toDataURL('image/png'), 'PNG',
    x - left / pixelsPerMm, y - baseline / pixelsPerMm, canvas.width / pixelsPerMm, canvas.height / pixelsPerMm);
}

function painter(doc) {
  const font = (size, weight = 'normal', color = ink) => doc.setFont('Noto', weight).setFontSize(size).setTextColor(color);
  const wrap = (text, max, size, weight) => {
    font(size, weight);
    return text ? doc.splitTextToSize(text.normalize('NFC'), max) : [];
  };
  const write = (value, x, y, size, weight = 'normal', color = ink) => {
    font(size, weight, color);
    const lines = Array.isArray(value) ? value : [String(value).normalize('NFC')];
    if (!lines.some(text => thaiScript.test(text))) {
      doc.text(lines, x, y, { lineHeightFactor: 1.24 });
      return;
    }
    for (const [i, text] of lines.entries()) {
      const baseline = y + i * size * 25.4 / 72 * 1.24;
      if (thaiScript.test(text)) shapedLine(doc, text, x, baseline, size, weight, color);
      else doc.text(text, x, baseline);
    }
  };
  const rule = (x1, y1, x2, y2, color = line) => doc.setDrawColor(color).setLineWidth(0.28).line(x1, y1, x2, y2);
  const box = (x, y, w, h, color) => doc.setFillColor(color).roundedRect(x, y, w, h, 2, 2, 'F');
  return { font, wrap, write, rule, box };
}

function footer(doc, draw, edition) {
  const count = doc.getNumberOfPages();
  for (let page = 1; page <= count; page++) {
    doc.setPage(page);
    draw.rule(margin, 282, 194, 282);
    draw.write(tr('Simons släkt  /  ') + edition, margin, 287, 8, 'normal', muted);
    draw.font(8, 'normal', muted);
    doc.text(page + ' / ' + count, 194, 287, { align: 'right' });
  }
}

function heading(draw, title, { p, life }, extra, continuation = false) {
  draw.write(tr('SIMONS SLÄKT'), margin, 20, 9, 'bold', teal);
  const titleY = 33;
  draw.write(title, margin, titleY, continuation ? 23 : 29, 'bold');
  const name = draw.wrap([p.private ? tr(p.name) : p.name, life].filter(Boolean).join(' · '), width, 15, 'bold');
  draw.write(name, margin, 44, 15, 'bold', rust);
  const noteY = 44 + (name.length - 1) * 6.6;
  if (extra) draw.write(extra, margin, noteY + 8, 10, 'normal', muted);
  return noteY + (extra ? 17 : 12);
}

function fullList(doc, draw, positions, book) {
  const withPlaces = Boolean(book);
  const [start] = positions;
  let y = heading(draw, tr('Fullständig anlista'), start, tr('Utgångspunkt nr 1  /  Far 2, mor 3'));
  const groups = new Map();
  for (const entry of positions.slice(1)) {
    if (!groups.has(entry.generation)) groups.set(entry.generation, new Map());
    const group = groups.get(entry.generation);
    const entries = group.get(entry.p.id) || [];
    entries.push(entry);
    group.set(entry.p.id, entries);
  }
  if (!groups.size) {
    draw.write(tr('Inga anor finns registrerade för den här personen ännu.'), margin, y, 12);
    return;
  }
  const containsUncertain = positions.some(entry => !entry.certain);
  const explanation = tr('En fars nummer är dubbelt barnets nummer. En mors nummer är dubbelt plus ett.')
    + (containsUncertain ? tr(' * markerar en osäker länk på vägen.') : '');
  const lines = draw.wrap(explanation, width, 9);
  draw.write(lines, margin, y, 9, 'normal', muted);
  y += lines.length * 4 + 8;

  const startGeneration = (generation, continued = false) => {
    draw.write(tr('Generation ') + generation + (continued ? ' (forts.)' : ''), margin, y, 15, 'bold', teal);
    y += 7;
    draw.write(tr('NR OCH SLÄKTSKAP'), margin, y, 8, 'bold', muted);
    if (withPlaces) {
      draw.write(tr('Namn och år').toUpperCase(), 83, y, 8, 'bold', muted);
      draw.write(tr('Orter').toUpperCase(), 142, y, 8, 'bold', muted);
    } else {
      draw.write(tr('NAMN'), 91, y, 8, 'bold', muted);
      draw.write(tr('FÖDD'), 154, y, 8, 'bold', muted);
      draw.write(tr('DÖD'), 174, y, 8, 'bold', muted);
    }
    draw.rule(margin, y + 2.5, 194, y + 2.5);
    y += 9;
  };
  const next = () => {
    doc.addPage();
    y = heading(draw, tr('Fullständig anlista'), start, '', true);
  };
  for (const [generation, group] of groups) {
    if (y + 29 > bottom) next();
    startGeneration(generation);
    for (const entries of group.values()) {
      const [first] = entries;
      const role = [...new Set(entries.map(e => e.role))].join(', ');
      const refs = entries.map(e => String(e.number) + (e.certain ? '' : '*')).join(', ');
      const p = first.p;
      const places = p.private ? [] : [...new Set([p.bornPlace, p.diedPlace, p.place].filter(Boolean))];
      if (withPlaces && !places.length) places.push(...book.eventPlaces(p));
      const columns = withPlaces ? [
        draw.wrap(refs + '  ' + role, 64, 10),
        draw.wrap([label(p, first.role), book.bookDetail(first.life)].filter(Boolean).join(' · '), 56, 10, 'bold'),
        draw.wrap(book.bookDetail(places.join(' · ')), 51, 10)
      ] : [
        draw.wrap(refs + '  ' + role, 70, 10),
        draw.wrap(label(first.p, first.role), 59, 10, 'bold'),
        ...years(first.p).map(year => draw.wrap(year, 18, 9))
      ];
      const height = Math.max(...columns.map(col => col.length)) * 4.5 + 3;
      if (y + height > bottom) { next(); startGeneration(generation, true); }
      for (const [i, x] of (withPlaces ? [margin, 83, 142] : [margin, 91, 154, 174]).entries()) {
        if (columns[i].length) draw.write(columns[i], x, y, !withPlaces && i >= 2 ? 9 : 10, i === 1 ? 'bold' : 'normal');
      }
      draw.rule(margin, y + height - 4.5, 194, y + height - 4.5);
      y += height;
    }
    y += 6;
  }
}

function miniTree(draw, positions, y) {
  draw.write(tr('Närmast i trädet'), margin, y, 15, 'bold', teal);
  y += 5;
  const byNumber = new Map(positions.map(entry => [Number(entry.number), entry]));
  const nodes = [];
  const setRow = (start, count, rowY) => {
    const w = width / count - 5, row = [];
    for (let i = 0; i < count; i++) {
      const number = start + i;
      const entry = byNumber.get(number);
      if (!entry) continue;
      const x = margin + (i + 0.5) * width / count;
      const name = number === 1 ? (entry.p.private ? tr(entry.p.name) : entry.p.name) : label(entry.p, entry.role);
      const lines = draw.wrap(name, w - 6, 9, 'bold');
      const detail = [number === 1 || entry.p.private ? '' : entry.role, entry.life, entry.certain ? '' : tr('Osäker länk')].filter(Boolean).join(' · ');
      const below = draw.wrap(detail, w - 6, 8);
      row.push({ number, x, y: rowY, w, lines, below });
    }
    if (!row.length) return rowY;
    const h = Math.max(...row.map(n => 6 + n.lines.length * 4 + n.below.length * 3.5));
    nodes.push(...row.map(n => ({ ...n, h })));
    return rowY + h + 5;
  };
  let end = setRow(1, 1, y);
  end = setRow(2, 2, end);
  end = setRow(4, 4, end);
  for (const node of nodes.slice(1)) {
    const parent = nodes.find(n => n.number === Math.floor(node.number / 2));
    if (!parent) continue;
    const base = parent.y + parent.h;
    const middle = (base + node.y) / 2;
    draw.rule(parent.x, base, parent.x, middle, teal);
    draw.rule(parent.x, middle, node.x, middle, teal);
    draw.rule(node.x, middle, node.x, node.y, teal);
  }
  for (const { number, x, y: top, w, h, lines, below } of nodes) {
    draw.box(x - w / 2, top, w, h, number === 1 ? pale : paper);
    draw.write(lines, x - w / 2 + 3, top + 5, 9, 'bold');
    if (below.length) draw.write(below, x - w / 2 + 3, top + 5 + lines.length * 4, 8, 'normal', muted);
  }
  return end + 5;
}

function factCards(draw, items, y) {
  if (!items.length) return y;
  draw.write(tr('Upptäckter i din släkt'), margin, y, 15, 'bold', teal);
  y += 5;
  for (let i = 0; i < items.length; i += 2) {
    const row = items.slice(i, i + 2).map(item => ({
      ...item, titleLines: draw.wrap(item.title, 76, 9, 'bold'), detailLines: draw.wrap(item.detail, 76, 10)
    }));
    const h = Math.max(...row.map(item => 17 + 4 * (item.titleLines.length + item.detailLines.length)));
    row.forEach(({ titleLines, value, detailLines }, index) => {
      const x = margin + index * 91;
      draw.box(x, y, 87, h, index ? paper : pale);
      draw.write(titleLines, x + 5, y + 6, 9, 'bold', teal);
      const valueY = y + 10 + titleLines.length * 4;
      draw.write(value, x + 5, valueY, 20, 'bold', rust);
      draw.write(detailLines, x + 5, valueY + 6, 10);
    });
    y += h + 4;
  }
  if (items.some(item => item.age)) {
    draw.write(tr('Åldrar gäller kända födelseår. Intervall visar att ett exakt datum saknas.'), margin, y + 1.5, 8, 'normal', muted);
    y += 8;
  }
  return y + 5;
}

function placeMap(doc, draw, places, y, large = false) {
  const mapWidth = 121, mapHeight = large ? 134 : 59, top = y + 5;
  const xs = places.map(p => p.x), ys = places.map(p => p.y);
  const left = Math.min(...xs), right = Math.max(...xs), low = Math.min(...ys), high = Math.max(...ys);
  const scale = Math.min((mapWidth - 14) / Math.max(50, right - left), (mapHeight - 14) / Math.max(50, high - low));
  const offsetX = mapWidth / 2 - (left + right) / 2 * scale;
  const offsetY = mapHeight / 2 - (low + high) / 2 * scale;
  const canvas = document.createElement('canvas');
  canvas.width = mapWidth * 10;
  canvas.height = mapHeight * 10;
  const ctx = canvas.getContext('2d');
  ctx.scale(10, 10);
  ctx.fillStyle = '#E7EDF0';
  ctx.fillRect(0, 0, mapWidth, mapHeight);
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  const geometry = window.SLAKT_MAP_GEOMETRY;
  ctx.fillStyle = '#FAF8EF';
  ctx.fill(new Path2D(geometry.land.join('')));
  ctx.fillStyle = '#E7EDF0';
  ctx.fill(new Path2D(geometry.lakes.join('')));
  ctx.strokeStyle = '#B7BAAC';
  ctx.lineWidth = 0.23 / scale;
  ctx.stroke(new Path2D(geometry.borders.join('')));

  draw.write(tr('Platser i din släkt'), margin, y, 15, 'bold', teal);
  doc.addImage(canvas.toDataURL('image/png'), 'PNG', margin, top, mapWidth, mapHeight);
  const dots = places.map(p => ({ ...p, x: margin + offsetX + p.x * scale, y: top + offsetY + p.y * scale }));
  const numbered = [];
  for (const dot of dots) {
    doc.setFillColor(teal).circle(dot.x, dot.y, 0.9, 'F');
    if (numbered.length < 5 && numbered.every(p => Math.hypot(p.x - dot.x, p.y - dot.y) >= 8)) numbered.push(dot);
  }
  let keyY = top + 5;
  numbered.forEach((dot, i) => {
    const number = String(i + 1);
    doc.setFillColor(teal).circle(dot.x, dot.y, 2.4, 'F');
    draw.font(7, 'bold', '#FFFFFF');
    doc.text(number, dot.x, dot.y + 0.85, { align: 'center' });
    const text = draw.wrap(number + '  ' + dot.name, 50, 9);
    draw.write(text, margin + mapWidth + 5, keyY, 9);
    keyY += Math.max(text.length * 3.9 + 2, 8);
  });
  if (!large) draw.write(tr('Kartpunkter: GeoNames och Kartverket. Kartunderlag: Natural Earth.'), margin, top + mapHeight + 5, 8, 'normal', muted);
  return top + mapHeight + 15;
}

function summary(doc, draw, positions, person, places, stories) {
  const [start] = positions;
  const unique = new Set(positions.slice(1).map(entry => entry.p.id)).size;
  const generations = positions.at(-1).generation;
  const count = unique ? unique + (unique === 1 ? tr(' registrerad ana') : tr(' registrerade anor'))
    + '  /  ' + generations + (generations === 1 ? tr(' generation') : tr(' generationer')) : '';
  let y = heading(draw, tr('Din släktöversikt'), start, count);
  if (!unique) {
    draw.write(tr('Inga anor finns registrerade för den här personen ännu.'), margin, y, 12);
    return;
  }
  const next = title => {
    doc.addPage();
    y = heading(draw, title, start, '', true);
  };
  y = miniTree(draw, positions, y);
  y = factCards(draw, facts(positions, person), y);
  if (places.length) {
    if (y + 79 > bottom) next(stories.length ? tr('Platser och berättelser') : tr('Din släktöversikt'));
    y = placeMap(doc, draw, places, y);
  }

  for (const [i, story] of stories.slice(0, 2).entries()) {
    const title = draw.wrap(story.title, width, 14, 'bold');
    const connection = draw.wrap(story.connection, width, 10);
    const paragraphs = story.text.split(/\n\s*\n/).map(text => text.trim()).filter(Boolean);
    const historical = paragraphs.find(text => /\b1[5-9]\d{2}\b/.test(text) && !/\bSimons?\b/i.test(text));
    const paragraph = historical || paragraphs.find(text => !/\bSimons?\b/i.test(text)) || '';
    const sentences = paragraph.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [paragraph];
    const excerpt = sentences.slice(0, 3).join('').trim();
    const text = draw.wrap(excerpt, width, 11);
    const body = text.length > 5 ? [...text.slice(0, 4), text[4].trimEnd() + ' ...'] : text;
    const height = 14 + title.length * 6 + connection.length * 4.4 + body.length * 4.9;
    if (y + height + (i === 0 ? 9 : 0) > bottom) {
      if (doc.getNumberOfPages() >= 2) break;
      next(tr('Berättelser ur arkiven'));
    } else if (i === 0) {
      draw.write(tr('Berättelser ur arkiven'), margin, y, 15, 'bold', teal);
      y += 9;
    }
    draw.write(title, margin, y, 14, 'bold');
    y += title.length * 6;
    if (connection.length) {
      draw.write(connection, margin, y, 10, 'normal', rust);
      y += connection.length * 4.4;
    }
    draw.write(body, margin, y, 11);
    y += body.length * 4.9 + 8;
  }
}

async function familyBook(doc, draw, positions, options) {
  const { places, profiles, stories, photos } = options;
  const title = tr('Släktbok');
  heading(draw, title, positions[0]);
  const contents = [];
  if (places.length) placeMap(doc, draw, places, 128, true);
  else draw.write(tr('Inga platser finns registrerade ännu.'), margin, 128, 12, 'normal', muted);

  let section, y;
  function page() {
    doc.addPage();
    draw.write(section, margin, 21, 17, 'bold', teal);
    draw.rule(margin, 25, 194, 25, teal);
    y = 35;
  }
  function chapter(name) {
    section = tr(name);
    contents.push([section, doc.getNumberOfPages() + 1]);
    page();
  }

  // Håll korta kort och berättelser samman. Dela långa stycken mellan hela rader.
  function article(title, subtitle, facts, body, bodySize = 12) {
    const blocks = [];
    function block(text, size, weight, color, gap) {
      if (!text) return;
      const lines = draw.wrap(text, width - 2, size, weight);
      blocks.push({ lines, size, weight, color, gap, step: size * 0.49 });
    }
    block(title, 15, 'bold', ink, 1);
    block(subtitle, 11, 'bold', rust, 2);
    for (const row of facts) block(row, 11, 'normal', muted, 0.7);
    for (const paragraph of body?.split(/\n\n+/) || []) block(paragraph, bodySize, 'normal', ink, 2);
    const height = blocks.reduce((sum, b) => sum + b.lines.length * b.step + b.gap, 0);
    if (y + Math.min(height, 100) > bottom) page();
    for (const { lines, size, weight, color, gap, step } of blocks) {
      for (let i = 0; i < lines.length; i++) {
        if (y > bottom || (lines.length - i === 2 && y + step > bottom)) page();
        draw.write(lines[i], margin, y, size, weight, color);
        y += step;
      }
      y += gap;
    }
    if (y < bottom) draw.rule(margin, y, 194, y);
    y += 9;
  }

  chapter('Personkort');
  for (const p of profiles) article(p.title, p.role, p.rows, p.note);
  contents.push([tr('Fullständig anlista'), doc.getNumberOfPages() + 1]);
  doc.addPage();
  fullList(doc, draw, positions, options);
  if (stories.length) chapter('Berättelser');
  for (const story of stories) article(story.title, [story.place, story.connection].filter(Boolean).join(' · '), [], story.text, 10.5);

  if (photos.length) chapter('Bilder');
  for (const { src, caption } of photos) {
    const image = new Image();
    image.src = src;
    await image.decode();
    const scale = Math.min(166 / image.naturalWidth, 94 / image.naturalHeight);
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    const lines = draw.wrap(caption, 166, 10);
    if (y + h + lines.length * 4.5 + 6 > bottom) page();
    const canvas = document.createElement('canvas');
    const ratio = Math.min(1, scale * 10);
    canvas.width = Math.round(image.naturalWidth * ratio);
    canvas.height = Math.round(image.naturalHeight * ratio);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    doc.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', (210 - w) / 2, y, w, h);
    y += h + 6;
    if (lines.length) draw.write(lines, 22, y, 10, 'normal', muted);
    y += lines.length * 4.5 + 10;
  }
  doc.setPage(1);
  contents.forEach(([name, number], i) => {
    const top = 67 + i * 12;
    draw.write(name, margin, top, 13, 'bold', teal);
    doc.text(String(number), 194, top, { align: 'right' });
    draw.rule(margin, top + 4, 194, top + 4);
    doc.link(margin, top - 7, width, 11, { pageNumber: number });
  });
}

async function download(kind, options) {
  const { center, person, relation, places, stories, family, lifeYears } = options;
  const fonts = await setup();
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true, putOnlyUsedFonts: true });
  for (const [i, name] of fontFiles.entries()) {
    const data = Array.from(fonts[i], byte => String.fromCharCode(byte)).join('');
    doc.addFileToVFS(name, data);
    doc.addFont(name, 'Noto', i === 0 ? 'normal' : 'bold');
  }
  const draw = painter(doc);
  const positions = ancestry(center, person, relation);
  for (const entry of positions) entry.life = lifeYears(entry.p);
  const full = kind === 'complete', book = kind === 'book';
  doc.setProperties({ title: book ? tr('Släktbok') : full ? tr('Fullständig anlista') : tr('Din släktöversikt'), author: tr('Simons släkt') });
  doc.setLanguage(language.lang);
  if (book) await familyBook(doc, draw, positions, options);
  else if (full) fullList(doc, draw, positions);
  else summary(doc, draw, positions, person, places, stories);
  footer(doc, draw, family ? tr('Familjeutgåva') : tr('Publik utgåva'));
  doc.save(book ? 'slaktbok.pdf' : full ? 'anlista.pdf' : 'slaktoversikt.pdf');
}

window.SLAKT_PDF = { download };
})();
