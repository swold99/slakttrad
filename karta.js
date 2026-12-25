/* Simons släkt – karta över släktens historiska platser */
(() => {
'use strict';

const language = window.SLAKT_LANG;
const { tr } = language;

const places = Object.entries(window.SLAKT_MAP_PLACES).flatMap(([country, rows]) =>
  rows.map(([id, name, lat, lon, registryId, aliases = []]) =>
    ({ id, name, country, registryId, aliases, ...project(lon, lat) })));
const byId = new Map(places.map(place => [place.id, place]));
const countries = { s: 'Sverige', n: 'Norge', d: 'Danmark', fi: 'Finland', x: 'Tyskland', us: 'USA' };
const FATHER = 1, MOTHER = 2, BOTH = FATHER | MOTHER;
const branches = {
  [FATHER]: { style: 'atlas-father', label: 'Pappas sida' },
  [MOTHER]: { style: 'atlas-mother', label: 'Mammas sida' },
  [BOTH]: { style: 'atlas-both', label: 'Båda sidor' },
  0: { style: 'side-x', label: 'Okänd föräldragren' }
};
const aliases = new Map();
for (const place of places) for (const name of [place.name, ...place.aliases]) {
  if (!aliases.has(name)) aliases.set(name, []);
  aliases.get(name).push(place);
}
const placeLists = window.SLAKT_MAP_PLACE_LISTS;
const regions = {
  all: 'Hela kartan',
  west: 'Västergötland',
  oslo: 'Oslofjorden',
  more: 'Møre og Romsdal',
  usa: 'USA'
};
const bounds = {
  west: [12.4, 57.65, 14, 58.6],
  oslo: [9.5, 59.35, 11.55, 60.15],
  more: [5.9, 62.35, 7.5, 62.95],
  usa: [-119, 27, -72.5, 42]
};
const geography = window.SLAKT_MAP_GEOMETRY;
const state = { viewerId: null, period: 'all', region: 'all', selected: null, group: null, manual: null, relatives: false };

function project(lon, lat) {
  return { x: (lon - 12) * 50, y: (70 - lat) * 100 };
}

function yearNumber(str) {
  const match = /^(?:(?:ca|uppgivet)\s+)?(\d{4})$/.exec(str);
  return match ? Number(match[1]) : null;
}

function placeNames(text, matches) {
  return Object.hasOwn(placeLists, text) ? placeLists[text] : (matches(text) ? [text] : text.split(' och '));
}

function collectEvents(people, extra) {
  return people.flatMap(person => {
    const { id, side, private: isPrivate, living, unknown } = person;
    if (isPrivate || living || unknown) return [];
    const rows = [];
    function add(place, date, kind, detail, sourceTitle) {
      if (!place && !detail) return;
      rows.push({
        person, place, date, kind, detail, year: yearNumber(date),
        source: sourceTitle && person.sources.find(([title]) => title.toLowerCase().includes(sourceTitle.toLowerCase()))
      });
    }
    const match = name => {
      const candidates = aliases.get(name) || [];
      return (candidates.length === 1 ? candidates[0] : candidates.find(place => place.country === side))?.id;
    };
    add(match(person.bornPlace), person.born || person.bornDate?.slice(0, 4), 'Födelse', person.bornPlace);
    add(match(person.diedPlace), person.died || person.diedDate?.slice(0, 4), 'Död', person.diedPlace);
    for (const [place, date, kind, detail, source] of extra[id] || []) add(place, date, kind, detail, source);

    // Dela listor över orter, men behåll gårdsnamn och socken som en uppgift.
    for (const name of placeNames(person.place || '', match)) {
      const place = match(name);
      if (!rows.some(row => row.place === place && (row.detail === name || (place && name === byId.get(place).name)))) {
        add(place, null, 'Plats i personkortet', name);
      }
    }
    return rows;
  });
}

function uniquePeople(rows) {
  return new Set(rows.map(row => row.person.id)).size;
}

function countriesForPlace(name) {
  const country = Object.keys(countries).find(key => countries[key] === name);
  return country ? [country] : (aliases.get(name) || []).map(place => place.country);
}

function archiveCountry(url) {
  const host = new URL(url).hostname;
  if (host === 'sok.riksarkivet.se') return 's';
  if (host === 'digitalarkivet.no' || host.endsWith('.digitalarkivet.no')) return 'n';
}

function birthCountryEstimate(person, events) {
  const births = new Set(countriesForPlace(person.bornPlace));
  const otherPlaces = new Set([person.diedPlace, ...placeNames(person.place || '', name => aliases.has(name))]
    .flatMap(countriesForPlace));
  for (const [id, , kind] of events) {
    const place = byId.get(id);
    if (place) (kind === 'Födelse' ? births : otherPlaces).add(place.country);
  }

  if (births.size === 1) return [births.values().next().value, 'birth'];
  if (births.size > 1 || otherPlaces.size > 1) return ['', 'unknown'];

  const placeCountry = otherPlaces.values().next().value;
  if (placeCountry && !person.bornPlace) return [placeCountry, 'place'];
  const archives = new Set(person.sources.map(([, url]) => archiveCountry(url)).filter(Boolean));
  if (person.bornPlace) {
    // En oklar ort kräver samstämmiga platsuppgifter och arkivlänkar.
    return !person.caution && placeCountry && archives.size === 1 && archives.has(placeCountry)
      ? [placeCountry, 'place'] : ['', 'unknown'];
  }
  return archives.size === 1 ? [archives.values().next().value, 'archive'] : ['', 'unknown'];
}

// Samma ordning och mönster i täckningsstapeln, tabellhuvudet och landstaplarna.
const evidenceTypes = {
  birth: { label: 'Registrerad födelseplats', short: 'Registrerade' },
  place: { label: 'Uppskattat från andra platser', short: 'Andra platser' },
  archive: { label: 'Uppskattat från arkivlänkar', short: 'Arkivlänkar' },
  unknown: { label: 'Okänt födelseland' }
};
const evidenceMark = type => `<span class="origin-mark origin-${type}" aria-hidden="true"></span>`;

function evidenceBar(count, total) {
  return `<span class="origin-bar" style="width:${count.total / total * 100}%" aria-hidden="true">${
    Object.keys(evidenceTypes).filter(type => count[type])
      .map(type => `<span class="origin-${type}" style="flex-grow:${count[type]}"></span>`).join('')}</span>`;
}

function renderBirthCountries(ancestors, confirmed, extra, esc) {
  const counts = new Map();
  const emptyCount = () => ({ total: 0, birth: 0, place: 0, archive: 0, unknown: 0 });
  const all = emptyCount();
  const citizenshipNotes = [];
  for (const person of ancestors) {
    if (person.private || person.living || person.unknown || !confirmed.has(person.id)) continue;
    const [country, evidence] = birthCountryEstimate(person, extra[person.id] || []);
    if (!counts.has(country)) counts.set(country, emptyCount());
    for (const count of [counts.get(country), all]) {
      count[evidence]++;
      count.total++;
    }
    const citizenship = person.citizenship;
    const citizenshipCountry = countries[citizenship?.country];
    if (evidence === 'birth' && citizenshipCountry && citizenship.country !== country) {
      const source = person.sources.find(([title]) => title === citizenship.source);
      if (source) citizenshipNotes.push(`<li>
        <a class="origin-person" href="#/person/${encodeURIComponent(person.id)}">${esc(person.name)}</a>
        <dl>
          <div><dt>${tr('Födelseland')}</dt><dd>${tr(countries[country])}</dd></div>
          <div><dt>${tr('Medborgarskap {0}', citizenship.year)}</dt><dd>${tr(citizenshipCountry)}</dd></div>
        </dl>
        <a class="origin-source" href="${esc(source[1])}" target="_blank" rel="noopener">${tr('Källa från {0}', citizenship.year)}</a>
      </li>`);
    }
  }
  const { total } = all;
  const assigned = total - all.unknown;
  const percent = new Intl.NumberFormat(language.lang, { style: 'percent', maximumFractionDigits: 1 });
  const items = [...counts].sort(([a, x], [b, y]) => Number(!a) - Number(!b) || y.total - x.total);
  const estimates = ['birth', 'place', 'archive'];
  // Rollerna behåller tabellens betydelse när raderna staplas på smala skärmar.
  return `<section class="atlas-origins" aria-labelledby="map-origins-title">
    <h2 id="map-origins-title">${tr('Anornas födelseländer')}</h2>
    ${total ? `<p class="origin-lead">${tr('Födelseland registrerat eller uppskattat för {0} av {1} anor ({2}).', assigned, total, percent.format(assigned / total))}</p>
      <div class="origin-coverage">
        ${evidenceBar(all, total)}
        <dl>${Object.entries(evidenceTypes).map(([type, { label }]) => `<div>
          <dt>${evidenceMark(type)}${tr(label)}</dt>
          <dd><b>${all[type]}</b> <span>${percent.format(all[type] / total)}</span></dd>
        </div>`).join('')}</dl>
      </div>
      <table class="origin-table" role="table">
        <caption>${tr('Fördelning per land')}</caption>
        <thead role="rowgroup"><tr role="row">
          <th role="columnheader" scope="col">${tr('Land')}</th>
          <th role="columnheader" scope="col">${tr('Andel av alla anor')}</th>
          <th role="columnheader" scope="col">${tr('Antal anor')}</th>
          ${estimates.map(type => `<th role="columnheader" scope="col">${evidenceMark(type)}${tr(evidenceTypes[type].label)}</th>`).join('')}
        </tr></thead>
        <tbody role="rowgroup">${items.map(([country, count]) => `<tr role="row">
          <th role="rowheader" scope="row">${tr(countries[country] || 'Okänt land')}</th>
          <td role="cell" class="origin-share"><span class="origin-track">${evidenceBar(count, total)}</span><b>${percent.format(count.total / total)}</b></td>
          <td role="cell" class="origin-total">${count.total} <span class="origin-unit" aria-hidden="true">${count.total === 1 ? tr('ana') : tr('anor')}</span></td>
          ${country ? estimates.map(type => `<td role="cell" class="origin-count${count[type] ? '' : ' is-zero'}">${evidenceMark(type)}${count[type]} <span class="origin-unit" aria-hidden="true">${tr(evidenceTypes[type].short)}</span></td>`).join('')
            : `<td role="cell" class="origin-reason" colspan="${estimates.length}" aria-colspan="${estimates.length}">${tr('Uppgifterna räcker inte för att ange ett land.')}</td>`}
        </tr>`).join('')}</tbody>
      </table>
      <p>${tr('Varje känd avliden ana med en säker släktlinje räknas en gång. Länderna följer dagens gränser. Översikten gäller alla år.')}</p>`
      : `<p>${tr('Det finns inga kända avlidna anor med en säker släktlinje.')}</p>`}
    ${citizenshipNotes.length ? `<div class="origin-citizenship">
      <h3>${tr('Dokumenterat medborgarskap')}</h3>
      <p>${tr('Visas när en källa anger ett annat land än födelselandet. Medborgarskapet påverkar inte siffrorna ovan.')}</p>
      <ul>${citizenshipNotes.join('')}</ul>
    </div>` : ''}
  </section>`;
}

function combinedBranch(rows) {
  return rows.reduce((branch, row) => branch | row.branch, 0);
}

function groupPlaces(rows) {
  const grouped = new Map();
  for (const row of rows) {
    if (!row.place) continue;
    if (!grouped.has(row.place)) grouped.set(row.place, []);
    grouped.get(row.place).push(row);
  }
  return [...grouped].map(([id, events]) =>
    ({ ...byId.get(id), events, count: uniquePeople(events) }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, language.lang));
}

function periodLabel(period) {
  if (period === 'all') return tr('Alla år');
  if (period === 'unknown') return tr('År saknas');
  return `${period}–${Number(period) + 49}`;
}

function inPeriod(row, period) {
  if (period === 'all') return true;
  if (period === 'unknown') return row.year === null;
  return row.year !== null && row.year >= Number(period) && row.year < Number(period) + 50;
}

function limits(points) {
  return {
    left: Math.min(...points.map(p => p.x)), right: Math.max(...points.map(p => p.x)),
    top: Math.min(...points.map(p => p.y)), bottom: Math.max(...points.map(p => p.y))
  };
}

function fit(points, width, height, maxScale = 20) {
  const { left, right, top, bottom } = limits(points);
  return {
    x: (left + right) / 2, y: (top + bottom) / 2,
    scale: Math.min(maxScale, (width - 100) / Math.max(50, right - left), (height - 90) / Math.max(55, bottom - top))
  };
}

function clusterPins(visible) {
  const groups = [];
  for (const place of visible) {
    const nearby = groups.find(pin => pin.places[0].country === place.country &&
      Math.hypot(pin.left - place.left, pin.top - place.top) < 49);
    if (nearby) nearby.places.push(place);
    else groups.push({ left: place.left, top: place.top, places: [place] });
  }
  return groups;
}

function scaleBar(scale, y) {
  const lat = (70 - y / 100) * Math.PI / 180;
  const km = 111.195 * Math.cos(lat) / 50 / scale;
  const target = 74 * km;
  const step = 10 ** Math.floor(Math.log10(target));
  const length = ([5, 2, 1].find(n => n * step <= target) || 1) * step;
  return { width: length / km, label: length < 1 ? `${Math.round(length * 1000)} m` : `${length} km` };
}

function mount(root, { ancestors, relatives, commonAncestor, relationTo, confirmed, fatherAncestors, motherAncestors, esc, extra, id, personal }) {
  if (state.viewerId !== id) {
    Object.assign(state, { viewerId: id, period: 'all', region: 'all', selected: null, group: null, manual: null, relatives: false });
  }
  const ancestorRows = collectEvents(ancestors, extra);
  const relativeRows = collectEvents(relatives, extra);
  for (const row of relativeRows) row.relative = true;
  const rows = [...ancestorRows, ...relativeRows];
  const title = personal ? tr('Karta över dina anor') : tr('Karta över Simons anor');
  const birthCountries = renderBirthCountries(ancestors, confirmed, extra, esc);
  if (!rows.length) {
    root.innerHTML = `<header class="page-head"><h1>${title}</h1></header><p>${tr('Inga platser finns registrerade ännu.')}</p>${birthCountries}`;
    return;
  }
  for (const row of rows) {
    const line = row.relative ? commonAncestor(row.person.id) : row.person.id;
    row.branch = (Object.hasOwn(fatherAncestors, line) ? FATHER : 0) |
      (Object.hasOwn(motherAncestors, line) ? MOTHER : 0);
  }
  let events, unmapped, allPlaces, extent, hasUSA;
  function load() {
    const shown = state.relatives ? rows : ancestorRows;
    events = shown.filter(row => row.place);
    unmapped = shown.filter(row => !row.place);
    allPlaces = groupPlaces(events);
    extent = limits(allPlaces.length ? allPlaces : [project(15, 62)]);
    hasUSA = allPlaces.some(place => place.country === 'us');
    if (!hasUSA && (state.region === 'usa' || state.manual?.x < project(-60, 0).x)) {
      Object.assign(state, { region: 'all', manual: null });
    }
  }
  load();
  root.innerHTML = `
    <header class="page-head map-head">
      <h1>${title}</h1>
      <p class="lead">${tr('Välj en tidsperiod och öppna en plats för att se vem som är knuten till den.')}</p>
    </header>
    <div class="map-layout">
      <section class="atlas" aria-label="${tr('Karta och tidslinje')}">
        <div class="atlas-toolbar" role="group" aria-label="Kartutsnitt">
          ${Object.entries(regions).map(([id, label]) => `<button type="button" data-map-region="${id}" aria-pressed="false">${tr(label)}</button>`).join('')}
          ${relativeRows.length ? `<label class="atlas-relatives"><input type="checkbox" data-map-relatives${state.relatives ? ' checked' : ''}> ${tr('Visa sidogrenar')}</label>` : ''}
        </div>
        <div class="atlas-stage">
          <div class="atlas-pan" tabindex="0" role="group" aria-label="${tr('Karta. Använd piltangenterna för att flytta och plus eller minus för att zooma.')}">
            <svg class="atlas-base" aria-hidden="true">
              <g class="atlas-grid"></g>
              <g class="atlas-geography">
                ${Object.entries(geography).map(([key, paths]) => `<path class="atlas-${key}" d="${paths.join('')}"/>`).join('')}
              </g>
              <g class="atlas-labels"></g>
            </svg>
          </div>
          <div class="atlas-pins" role="group" aria-label="${tr('Platser på kartan')}"></div>
          <p class="atlas-no-pins" hidden>${tr('Inga platser i det här kartutsnittet.')}</p>
          <div class="atlas-north" aria-hidden="true"><span>N</span><svg viewBox="0 0 24 28"><path d="M12 2 21 24 12 19 3 24Z"/><path d="M12 2v17l-9 5z"/></svg></div>
          <div class="atlas-zoom" role="group" aria-label="Zoom">
            <button type="button" data-map-zoom="in" aria-label="${tr('Zooma in')}">+</button>
            <button type="button" data-map-zoom="out" aria-label="${tr('Zooma ut')}">−</button>
          </div>
          <div class="atlas-scale" aria-hidden="true"></div>
          <div class="atlas-key"></div>
        </div>
        <div class="atlas-time">
          <div class="atlas-time-head">
            <h2>Tidslinje</h2>
            <div class="atlas-time-options" role="group" aria-label="${tr('Årtal')}">
              <button type="button" data-map-period="all" aria-pressed="false">${tr('Alla år')}</button>
              <button type="button" data-map-period="unknown" aria-pressed="false">${tr('År saknas')}</button>
            </div>
          </div>
          <div class="atlas-periods" role="group" aria-label="Tidsperioder"></div>
        </div>
      </section>
      <aside class="atlas-details" aria-labelledby="map-details-title">
        <div class="atlas-details-head">
          <div class="atlas-details-period" role="status"></div>
          <h2 id="map-details-title" tabindex="-1"></h2>
          <p class="atlas-summary"></p>
          <button type="button" class="linklike atlas-back" hidden>${tr('Visa alla platser')}</button>
        </div>
        <div class="atlas-records"></div>
      </aside>
    </div>
    ${birthCountries}
    <details class="atlas-unmapped" hidden>
      <summary></summary>
      <ul></ul>
    </details>
    <div class="atlas-note">
      <p>${tr('Årtalen gäller enskilda uppgifter, som en födelse eller en bostad i en folkräkning. Staplarna visar antalet daterade uppgifter per period. Siffran på en kartnål visar antalet personer. Äldre gårdar kan visas vid orten eller socknen.')}</p>
      <p>${tr('Kartunderlag från')} <a href="https://www.naturalearthdata.com/">Natural Earth</a> ${tr('· Kartpunkter från')} <a href="https://www.geonames.org/export/">GeoNames</a> ${tr('och')} <a href="https://www.kartverket.no/api-og-data/stedsnavndata">Kartverket</a>.</p>
    </div>`;

  const find = (selector) => root.querySelector(selector);
  const stage = find('.atlas-stage');
  const key = find('.atlas-key');
  const pan = find('.atlas-pan');
  const pins = find('.atlas-pins');
  const records = find('.atlas-records');
  const detailsTitle = find('#map-details-title');
  let activePlaces = [], viewport, groups, drag;

  function drawKey() {
    const mapped = combinedBranch(events);
    const shown = [FATHER, MOTHER, BOTH].filter(branch => (mapped & branch) === branch);
    if (events.some(row => row.branch === 0)) shown.push(0);
    key.hidden = !shown.length;
    key.innerHTML = shown.map(branch => `<span class="${branches[branch].style}">${tr(branches[branch].label)}</span>`).join('') +
      (events.some(row => row.relative) ? `<span class="atlas-key-relative">${tr('Bara sidogrenar')}</span>` : '');
  }

  function drawMap() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    const dots = activePlaces.length ? activePlaces : allPlaces;
    const region = bounds[state.region];
    const fitted = region ? fit([project(region[0], region[1]), project(region[2], region[3])], width, height)
      : fit(dots.length ? dots : [project(15, 62)], width, height, 3.2);
    viewport = state.manual || fitted;
    const { x, y, scale } = viewport;
    const offsetX = width / 2 - x * scale, offsetY = height / 2 - y * scale;
    const screen = (point) => ({ left: point.x * scale + offsetX, top: point.y * scale + offsetY });
    find('.atlas-geography').setAttribute('transform', `translate(${offsetX} ${offsetY}) scale(${scale})`);
    pan.classList.toggle('is-zoomed', Boolean(region || state.manual));
    for (const button of root.querySelectorAll('[data-map-region]')) {
      if (button.dataset.mapRegion === 'usa') button.hidden = !hasUSA;
      button.setAttribute('aria-pressed', String(button.dataset.mapRegion === state.region));
    }

    const gridStep = scale < .35 ? 10 : scale < 1 ? 2 : scale < 4 ? 1 : .25;
    const west = Math.max(-180, 12 - offsetX / (50 * scale));
    const east = Math.min(180, 12 + (width - offsetX) / (50 * scale));
    const south = Math.max(-90, 70 - (height - offsetY) / (100 * scale));
    const north = Math.min(90, 70 + offsetY / (100 * scale));
    const grid = [];
    for (let lat = Math.ceil(south / gridStep) * gridStep; lat <= north; lat += gridStep) {
      const { top } = screen(project(12, lat));
      if (top > 0 && top < height) grid.push(`M0,${top}H${width}`);
    }
    for (let lon = Math.ceil(west / gridStep) * gridStep; lon <= east; lon += gridStep) {
      const { left } = screen(project(lon, 60));
      if (left > 0 && left < width) grid.push(`M${left},0V${height}`);
    }
    find('.atlas-grid').innerHTML = `<path d="${grid.join('')}"/>`;

    const selectedPlace = activePlaces.find(place => place.id === state.selected);
    const ordered = selectedPlace ? [selectedPlace, ...activePlaces.filter(place => place !== selectedPlace)] : activePlaces;
    const visible = ordered.map(place => ({ ...place, ...screen(place) }))
      .filter(({ left, top }) => left >= 18 && left < width - 18 && top >= 18 && top < height - 19);
    groups = clusterPins(visible);
    find('.atlas-no-pins').hidden = groups.length > 0;
    const occupied = groups.map(({ left, top }) => [left - 22, top - 22, left + 22, top + 22]);
    occupied.push([width - 63, 0, width, 105],
      [width - key.offsetWidth - 14, height - key.offsetHeight - 14, width, height], [0, height - 36, 124, height]);
    const fits = box => box[0] >= 5 && box[1] >= 5 && box[2] <= width - 5 && box[3] <= height - 5 &&
      !occupied.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]);
    const focused = document.activeElement?.dataset.mapMarkerKey;
    pins.innerHTML = groups.map(({ left, top, places: cluster }, index) => {
      const place = cluster[0];
      const selected = cluster.some(p => p.id === state.selected) || cluster.every(p => state.group?.includes(p.id));
      const label = cluster.length > 1 ? `${place.name} +${cluster.length - 1}` : place.name;
      const nameWidth = label.length * 7.1 + 12;
      const rightBox = [left + 22, top - 10, left + 22 + nameWidth, top + 10];
      const leftBox = [left - 22 - nameWidth, top - 10, left - 22, top + 10];
      const topBox = [left - nameWidth / 2, top - 43, left + nameWidth / 2, top - 22];
      const bottomBox = [left - nameWidth / 2, top + 22, left + nameWidth / 2, top + 43];
      const placement = [[rightBox, ''], [leftBox, 'label-left'], [topBox, 'label-top'], [bottomBox, 'label-bottom']]
        .find(([box]) => fits(box));
      if (placement) occupied.push(placement[0]);
      const events = cluster.flatMap(p => p.events);
      const count = uniquePeople(events);
      const branch = branches[combinedBranch(events)];
      const onlyRelatives = events.every(row => row.relative);
      const description = `${count} ${count === 1 ? 'person' : 'personer'} på ${cluster.length} ${cluster.length === 1 ? tr('plats') : tr('platser')}`;
      return `<button type="button" class="atlas-pin ${branch.style}${onlyRelatives ? ' is-relative' : ''}" data-map-marker="${index}" data-map-marker-key="${place.id}" style="left:${left}px;top:${top}px" aria-label="${count} ${esc(label)}" aria-description="${description} · ${tr(branch.label)}${onlyRelatives ? ` · ${tr('Bara sidogrenar')}` : ''}" aria-pressed="${selected}"><span>${count}</span> ${placement ? `<span class="atlas-pin-label ${placement[1]}" aria-hidden="true">${esc(label)}</span>` : ''}</button>`;
    }).join('');
    if (focused) pins.querySelector(`[data-map-marker-key="${focused}"]`)?.focus({ preventScroll: true });

    const labels = [['NORGE', 9.4, 63.8], ['SVERIGE', 17.4, 61.6], ['FINLAND', 25.8, 65.3], ['DANMARK', 9.2, 56.15], ['USA', -96, 38],
      [tr('Nordsjön'), 4.1, 58.7], [tr('Bottenviken'), 22.2, 64.35], ['Vänern', 13.23, 58.85], ['Oslofjorden', 10.59, 59.49]];
    find('.atlas-labels').innerHTML = labels.map(([label, lon, lat], index) => {
      const { left, top } = screen(project(lon, lat));
      const half = label.length * 5.7;
      if (!fits([left - half, top - 10, left + half, top + 7])) return '';
      return `<text class="${index >= 5 ? 'atlas-water-label' : ''}" x="${left}" y="${top}">${label}</text>`;
    }).join('');
    const bar = scaleBar(scale, y);
    find('.atlas-scale').innerHTML = `<span style="width:${bar.width}px"></span>${bar.label}`;
    find('[data-map-zoom="in"]').disabled = scale >= 20;
    find('[data-map-zoom="out"]').disabled = scale <= .18;
  }

  function drawDetails() {
    const place = activePlaces.find(p => p.id === state.selected);
    const list = state.group ? activePlaces.filter(p => state.group.includes(p.id)) : activePlaces;
    const personCount = place?.count ?? uniquePeople(list.flatMap(p => p.events));
    const locationLabel = place ? countries[place.country] : `${list.length} ${list.length === 1 ? tr('plats') : tr('platser')}`;
    find('.atlas-details-period').textContent = periodLabel(state.period);
    detailsTitle.textContent = place?.name || (state.group ? tr('Platser i området') : tr('Platser'));
    find('.atlas-summary').textContent = `${locationLabel} · ${personCount} ${personCount === 1 ? 'person' : 'personer'}`;
    find('.atlas-back').hidden = !place && !state.group;
    records.scrollTop = 0;
    if (!place) {
      records.innerHTML = list.length ? `<ul class="atlas-place-list">${list.map(p => {
        const branch = branches[combinedBranch(p.events)];
        return `
        <li><button type="button" data-map-place="${p.id}" class="${branch.style}">
          <span><b>${esc(p.name)}</b><small>${countries[p.country]} · ${tr(branch.label)}</small></span><span class="atlas-place-count">${p.count}</span>
        </button></li>`;
      }).join('')}</ul>` : `<p class="atlas-empty">${tr('Det finns inga uppgifter för den här perioden.')}</p>`;
      return;
    }

    const sorted = [...place.events].sort((a, b) => (a.year ?? Infinity) - (b.year ?? Infinity)
      || a.person.name.localeCompare(b.person.name, language.lang));
    const norwegian = place.country === 'n';
    const geodata = norwegian ? `https://stadnamn.kartverket.no/fakta/${place.registryId}`
      : `https://www.geonames.org/${place.registryId}`;
    records.innerHTML = `<ol class="atlas-event-list">${sorted.map(({ person, date, kind, detail, source, branch, relative }) => `
      <li class="${branches[branch].style}">
        <span class="atlas-event-date">${esc(date ?? tr('År saknas'))} <span>·</span> ${esc(tr(kind))} <span>·</span> ${tr(branches[branch].label)}</span>
        <a class="atlas-person" href="#/person/${encodeURIComponent(person.id)}">${esc(person.name)}</a>
        ${relative ? `<small class="atlas-relation">${tr('Sidogren')} · ${esc(relationTo(person.id))}</small>` : ''}
        ${confirmed.has(person.id) ? '' : `<small class="atlas-uncertain">${tr('Osäker släktlänk')}</small>`}
        ${person.caution ? `<small class="atlas-uncertain">${tr('Osäker personuppgift')}</small>` : ''}
        ${detail ? `<small>${esc(detail)}</small>` : ''}
        ${source ? `<small><a href="${esc(source[1])}" target="_blank" rel="noopener">${tr('Källa')}</a></small>` : ''}
      </li>`).join('')}</ol>
      <p class="atlas-place-source"><a href="${geodata}" target="_blank" rel="noopener">${tr('Kartpunkt i {0}', norwegian ? tr('Kartverkets ortnamnsregister') : 'GeoNames')}</a></p>`;
  }

  function drawTimeline() {
    const years = events.map(row => row.year).filter(year => year !== null);
    const periods = [];
    for (let year = Math.floor(Math.min(...years) / 50) * 50; year <= Math.max(...years); year += 50) {
      periods.push({ year, count: events.filter(row => inPeriod(row, String(year))).length });
    }
    const maxCount = Math.max(1, ...periods.map(period => period.count));
    find('.atlas-periods').innerHTML = periods.map(({ year, count }) =>
      `<button type="button" data-map-period="${year}" aria-label="${tr('{0}, {1} uppgifter', periodLabel(year), count)}" title="${tr('{0} · {1} uppgifter', periodLabel(year), count)}">
        <span class="atlas-bar-track" aria-hidden="true"><span class="atlas-bar" style="--volume:${Math.max(3, count / maxCount * 100)}%"></span></span>
        <span aria-hidden="true">${year}</span>
      </button>`).join('');
  }

  function drawUnmapped() {
    const rows = unmapped.filter(row => inPeriod(row, state.period))
      .sort((a, b) => a.detail.localeCompare(b.detail, language.lang) || a.person.name.localeCompare(b.person.name, language.lang));
    const list = find('.atlas-unmapped');
    list.hidden = !rows.length;
    list.querySelector('summary').textContent = tr('Platsuppgifter utan kartpunkt ({0})', rows.length);
    list.querySelector('ul').innerHTML = rows.map(({ person, date, detail, kind }) =>
      `<li><b>${esc(detail)}</b> · <a href="#/person/${encodeURIComponent(person.id)}">${esc(person.name)}</a> · ${esc([tr(kind), date].filter(Boolean).join(' '))}</li>`).join('');
  }

  function refresh() {
    activePlaces = groupPlaces(events.filter(row => inPeriod(row, state.period)));
    if (!activePlaces.some(p => p.id === state.selected)) state.selected = null;
    if (state.group && !activePlaces.some(p => state.group.includes(p.id))) state.group = null;
    for (const button of root.querySelectorAll('[data-map-period]')) {
      button.setAttribute('aria-pressed', String(button.dataset.mapPeriod === state.period));
    }
    drawMap();
    drawDetails();
    drawUnmapped();
  }

  function setView(next) {
    state.manual = {
      ...next,
      x: Math.max(Math.min(-570, extent.left), Math.min(Math.max(970, extent.right), next.x)),
      y: Math.max(Math.min(75, extent.top), Math.min(Math.max(1400, extent.bottom), next.y))
    };
    state.region = null;
    drawMap();
  }

  function zoom(factor) {
    setView({ ...viewport, scale: Math.max(.18, Math.min(20, viewport.scale * factor)) });
  }

  root.onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    const { mapRegion, mapPeriod, mapZoom, mapMarker, mapPlace } = button.dataset;
    if (mapRegion) {
      Object.assign(state, { region: mapRegion, manual: null, selected: null, group: null });
      drawMap();
      drawDetails();
    } else if (mapPeriod) {
      state.period = mapPeriod;
      refresh();
    } else if (mapZoom) {
      zoom(mapZoom === 'in' ? 1.65 : 1 / 1.65);
    } else if (mapMarker !== undefined) {
      const cluster = groups[Number(mapMarker)].places;
      state.selected = cluster.length === 1 ? cluster[0].id : null;
      state.group = cluster.length > 1 ? cluster.map(p => p.id) : null;
      drawMap();
      drawDetails();
      detailsTitle.focus({ preventScroll: true });
      if (matchMedia('(max-width: 760px)').matches) detailsTitle.scrollIntoView({ block: 'nearest' });
    } else if (mapPlace) {
      const place = byId.get(mapPlace);
      state.selected = mapPlace;
      setView({ x: place.x, y: place.y, scale: Math.max(3.2, viewport.scale) });
      drawDetails();
      detailsTitle.focus();
    } else if (button.classList.contains('atlas-back')) {
      state.selected = null;
      state.group = null;
      drawMap();
      drawDetails();
      detailsTitle.focus();
    }
  };

  find('[data-map-relatives]')?.addEventListener('change', e => {
    state.relatives = e.target.checked;
    load();
    drawKey();
    drawTimeline();
    refresh();
  });

  pan.addEventListener('keydown', e => {
    if (e.key === '+' || e.key === '=') zoom(1.65);
    else if (e.key === '-') zoom(1 / 1.65);
    else {
      const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (!steps[e.key]) return;
      const [dx, dy] = steps[e.key];
      setView({ ...viewport, x: viewport.x + dx * 48 / viewport.scale, y: viewport.y + dy * 48 / viewport.scale });
    }
    e.preventDefault();
  });

  pan.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    drag = { view: viewport, x: e.clientX, y: e.clientY };
    pan.setPointerCapture(e.pointerId);
  });
  pan.addEventListener('pointermove', e => {
    if (!drag || !e.isPrimary) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) < 4 && !pan.classList.contains('is-dragging')) return;
    pan.classList.add('is-dragging');
    const { x, y, scale } = drag.view;
    setView({ x: x - dx / scale, y: y - dy / scale, scale });
  });
  pan.addEventListener('lostpointercapture', () => {
    drag = null;
    pan.classList.remove('is-dragging');
  });

  const resize = new ResizeObserver(drawMap);
  resize.observe(stage);
  drawKey();
  drawTimeline();
  refresh();
  return () => {
    root.onclick = null;
    resize.disconnect();
  };
}

function ancestorPlaces(people, extra) {
  return groupPlaces(collectEvents(people, extra)).map(({ name, x, y }) => ({ name, x, y }));
}

window.SLAKT_MAP = { mount, ancestorPlaces };
})();
