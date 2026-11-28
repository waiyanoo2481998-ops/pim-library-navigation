// Library Map page: zone dots, bookcases, legend, info card and route.
// Data: data/zones.json, data/shelves.json, data/books.json.

const els = {
  map: document.getElementById('map'),
  route: document.getElementById('route'),
  info: document.getElementById('info'),
  legend: document.getElementById('legend'),
  back: document.getElementById('back-results'),
  zoomIn: document.getElementById('zoom-in'),
  zoomOut: document.getElementById('zoom-out'),
  answer: document.getElementById('answer'),
  origin: document.getElementById('origin'),
};

let zones = [];
let shelves = [];
let books = [];
let start = null;   // the entrance ("You are here" unless a bookcase QR code says otherwise)
let origin = null;  // bookcase the student is standing at, from a bookcase QR code (?from=S5)

const ORIGIN_KEY = 'pim:from';
let bookCounts = {};
let shelfCounts = {};

const ZOOM_LEVELS = [1, 1.5, 2, 3];
let zoomIndex = 0;

async function init() {
  try {
    const [zoneData, shelfData, bookData] = await Promise.all([
      loadJSON('data/zones.json'),
      loadJSON('data/shelves.json'),
      loadJSON('data/books.json'),
    ]);
    zones = zoneData.zones;
    start = zoneData.youAreHere;
    shelves = shelfData;
    books = bookData;
    books.forEach(b => {
      bookCounts[b.zone] = (bookCounts[b.zone] || 0) + 1;
      if (b.shelf) shelfCounts[b.shelf] = (shelfCounts[b.shelf] || 0) + 1;
    });
  } catch (err) {
    console.error(err);
    showDataError(els.info);
    return;
  }

  const params = new URLSearchParams(location.search);
  origin = readOrigin(params.get('from'));
  drawYouAreHere();
  showOriginNote();
  zones.forEach(drawZone);
  shelves.forEach(drawShelf);
  setupBackLink();
  setupZoom();
  els.info.querySelectorAll('[data-quick]').forEach(btn => {
    btn.addEventListener('click', () => select(Number(btn.dataset.quick)));
  });

  const book = books.find(b => b.id === Number(params.get('book')));
  const zoneParam = Number(params.get('zone'));
  const shelfParam = params.get('shelf');
  if (book && findShelf(book.shelf)) selectShelf(book.shelf, book);
  else if (findShelf(shelfParam)) selectShelf(shelfParam);
  else if (book && findZone(book.zone)) select(book.zone, book);
  else if (findZone(zoneParam)) select(zoneParam);
  else if (origin && params.get('from')) selectShelf(origin.id); // just scanned: show the bookcase you're at
}

const findZone = id => zones.find(z => z.id === id);
const findShelf = id => shelves.find(s => s.id === id);
const zoneShelves = zoneId => shelves.filter(s => s.zone === zoneId);

function placeAt(el, point) {
  el.style.left = `${point.x}%`;
  el.style.top = `${point.y}%`;
}

function drawYouAreHere() {
  const pin = document.createElement('div');
  pin.className = 'you-are-here';
  pin.innerHTML = `<span>${t('map.youAreHere')}</span>`;
  placeAt(pin, origin ? aislePoint(origin) : start);
  els.map.appendChild(pin);
}

function drawZone(zone) {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.className = 'zone-dot';
  dot.dataset.zone = zone.id;
  dot.textContent = zone.id;
  dot.setAttribute('aria-label', `${zone.id}. ${tr(zone, 'name')}`);
  dot.title = tr(zone, 'name');
  placeAt(dot, zone);
  dot.addEventListener('click', () => select(zone.id));
  els.map.appendChild(dot);

  const li = document.createElement('li');
  li.innerHTML = `<button type="button" data-zone="${zone.id}" title="${escapeHTML(tr(zone, 'name'))}"><span class="n">${zone.id}</span><span class="nm">${escapeHTML(tr(zone, 'name'))}</span></button>`;
  li.querySelector('button').addEventListener('click', () => select(zone.id));
  els.legend.appendChild(li);
}

function drawShelf(shelf) {
  const marker = document.createElement('button');
  marker.type = 'button';
  marker.className = 'shelf-marker';
  marker.dataset.shelf = shelf.id;
  marker.title = `${shelf.id}: ${tr(shelf, 'category')}`;
  marker.setAttribute('aria-label', t('map.bookcaseAria', { id: shelf.id, category: tr(shelf, 'category') }));
  placeAt(marker, shelf);
  marker.addEventListener('click', () => selectShelf(shelf.id));
  els.map.appendChild(marker);
}

// Highlight a zone's dot + legend item and show/hide its bookcases.
function setActiveZone(zoneId, shelfId = null) {
  document.querySelectorAll('[data-zone]').forEach(el => {
    el.classList.toggle('active', Number(el.dataset.zone) === zoneId);
  });
  document.querySelectorAll('.shelf-marker').forEach(el => {
    el.classList.toggle('active', el.dataset.shelf === shelfId);
  });
  els.map.classList.toggle('show-shelves', zoneShelves(zoneId).length > 0);

  // Phones show the areas as a swipeable row: keep the chosen one in view.
  const chip = els.legend.querySelector(`[data-zone="${zoneId}"]`);
  if (chip && els.legend.scrollWidth > els.legend.clientWidth) {
    els.legend.scrollLeft = chip.offsetLeft - (els.legend.clientWidth - chip.offsetWidth) / 2;
  }
}

function drawRoute(target, via) {
  const points = origin ? routeFromBookcase(origin, via, target) : [start, ...via.map(toPoint), target];
  els.route.setAttribute('points', points.map(p => `${p.x},${p.y}`).join(' '));
}

const toPoint = ([x, y]) => ({ x, y });
const samePoint = (a, b) => Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01;

// Where a bookcase's route meets the corridor: the aisle in front of it.
function aislePoint(shelf) {
  return toPoint(shelf.route[shelf.route.length - 1]);
}

// Every route is entrance → corridor points → target. From a bookcase, walk back along
// its own route to where it meets the target's route, then follow that route onwards.
function routeFromBookcase(shelf, via, target) {
  let shared = 0;
  while (shared < shelf.route.length && shared < via.length && samePoint(shelf.route[shared], via[shared])) shared++;
  const back = shelf.route.slice(shared).reverse();
  const junction = shared > 0 ? [shelf.route[shared - 1]] : [];
  return removeBacktracks([...back, ...junction, ...via.slice(shared)].map(toPoint).concat(target));
}

// Drop a point where the path doubles back on itself (e.g. walking past the aisle and back).
function removeBacktracks(points) {
  const out = [];
  for (const p of points) {
    out.push(p);
    while (out.length >= 3) {
      const [a, b, c] = out.slice(-3);
      const d1 = [b.x - a.x, b.y - a.y], d2 = [c.x - b.x, c.y - b.y];
      const len = Math.hypot(...d1) * Math.hypot(...d2);
      if (len && (d1[0] * d2[0] + d1[1] * d2[1]) / len < -0.95) out.splice(-2, 1); // remove b
      else break;
    }
  }
  return out;
}

// ?from=S5 (printed on bookcase S5's QR code) sets where the student is for this visit.
function readOrigin(fromParam) {
  if (findShelf(fromParam)) {
    try { sessionStorage.setItem(ORIGIN_KEY, fromParam); } catch (e) { /* ignore */ }
    return findShelf(fromParam);
  }
  try { return findShelf(sessionStorage.getItem(ORIGIN_KEY)) || null; } catch (e) { return null; }
}

function showOriginNote() {
  if (!origin) return;
  els.origin.innerHTML = `
    <span>${escapeHTML(t('map.origin', { id: origin.id }))}</span>
    <button type="button" class="text-link">${t('map.originReset')}</button>`;
  els.origin.querySelector('button').addEventListener('click', () => {
    try { sessionStorage.removeItem(ORIGIN_KEY); } catch (e) { /* ignore */ }
    const url = new URL(location.href);
    url.searchParams.delete('from');
    location.replace(url);
  });
  els.origin.hidden = false;
}

// On narrow screens the map scrolls sideways; bring the target into view.
// The map box can be smaller than the plan (phones, or zoomed in); centre the target in it.
function scrollMapTo(point) {
  const scroller = els.map.parentElement;
  scroller.scrollLeft = (point.x / 100) * els.map.offsetWidth - scroller.clientWidth / 2;
  scroller.scrollTop = (point.y / 100) * els.map.offsetHeight - scroller.clientHeight / 2;
}

const PIN_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>';

function bookLines(book, where) {
  const bookNo = book.bookNo || `BK-${String(book.id).padStart(3, '0')}`;
  return `<p class="book-author">${escapeHTML(book.author)}</p>
    <p class="book-number">${escapeHTML(t('map.bookNo', { n: bookNo }))}</p>
    <p class="book-call">${escapeHTML(t('map.callNo', { n: book.codeNo || book.callNumber || '—' }))}</p>
    ${book.language || book.format ? `<p class="book-meta">${escapeHTML([book.language, book.format].filter(Boolean).join(' · '))}</p>` : ''}
    ${where ? `<p class="book-where location">${PIN_ICON}<span>${escapeHTML(where)}</span></p>` : ''}
    ${borrowedNote(book)}`;
}

function select(id, book = null) {
  const zone = findZone(id);
  setActiveZone(id);
  drawRoute(zone, zone.route);
  scrollMapTo(zone);
  showAnswer(book, t('loc.area', { id: zone.id, name: tr(zone, 'name') }));

  const count = bookCounts[zone.id] || 0;
  els.info.innerHTML = `
    <div class="zone-num">${book ? escapeHTML(t('loc.area', { id: zone.id, name: tr(zone, 'name') })) : t('map.area', { id: zone.id })}</div>
    <h3>${escapeHTML(book ? book.title : tr(zone, 'name'))}</h3>
    ${book ? bookLines(book, null) : ''}
    <p>${escapeHTML(tr(zone, 'description'))}</p>
    ${shelfPicker(zone.id)}
    ${count > 0
      ? `<div class="book-actions"><a class="text-link" href="search.html?zone=${zone.id}">${count === 1 ? t('map.seeArea1') : t('map.seeArea', { n: count })} <span aria-hidden="true">→</span></a></div>`
      : ''}`;
  bindShelfPicker();

  history.replaceState(null, '', book ? `?book=${book.id}` : `?zone=${zone.id}`);
}

// Bookcases grouped by what they hold (e.g. Thai S1–S3, English S4–S8).
function shelfPicker(zoneId) {
  const cases = zoneShelves(zoneId);
  if (!cases.length) return '';
  const groups = [];
  cases.forEach(s => {
    const last = groups[groups.length - 1];
    if (last && last.category === s.category) last.items.push(s);
    else groups.push({ category: s.category, items: [s] });
  });
  return `<p class="shelf-pick-title">${t('map.bookcases')}</p>
    ${groups.map(g => `<div class="shelf-group">
      <span class="shelf-group-label">${escapeHTML(tr(g.items[0], 'category'))}</span>
      <div class="shelf-pick">${g.items.map(s => `<button type="button" data-pick="${s.id}">${s.id}</button>`).join('')}</div>
    </div>`).join('')}`;
}

function selectShelf(shelfId, book = null) {
  const shelf = findShelf(shelfId);
  const zone = findZone(shelf.zone);
  setActiveZone(shelf.zone, shelf.id);
  drawRoute(shelf, shelf.route);
  scrollMapTo(shelf);
  showAnswer(book, book && shelfLocation(book));
  const count = shelfCounts[shelf.id] || 0;

  els.info.innerHTML = `
    <div class="zone-num">${escapeHTML(t('loc.area', { id: zone.id, name: tr(shelf, 'category') }))}</div>
    <h3>${book ? escapeHTML(book.title) : t('map.bookcase', { id: shelf.id })}</h3>
    ${book ? bookLines(book, shelfLocation(book)) : ''}
    ${shelfDiagram(shelf, book)}
    <p class="map-note">${t('map.shelfNote', { id: shelf.id })}</p>
    <div class="book-actions">
      ${count > 0
        ? `<a class="text-link" href="search.html?shelf=${shelf.id}">${count === 1 ? t('map.seeShelf1') : t('map.seeShelf', { n: count })} <span aria-hidden="true">→</span></a>`
        : ''}
      <button type="button" class="text-link" id="back-to-zone"><span aria-hidden="true">←</span> ${t('map.allBookcases')}</button>
    </div>`;
  document.getElementById('back-to-zone').addEventListener('click', () => select(zone.id));

  history.replaceState(null, '', book ? `?book=${book.id}` : `?shelf=${shelf.id}`);
}

// Front view of a bookcase: rows top→bottom, columns left→right.
// Each section is filled with decorative book spines; the book's own spine is highlighted.
function shelfDiagram(shelf, book) {
  const head = ['<span></span>'];
  for (let c = 1; c <= shelf.columns; c++) head.push(`<span class="col-h">${c}</span>`);

  const rows = [];
  for (let r = 1; r <= shelf.rows; r++) {
    const cells = [];
    for (let c = 1; c <= shelf.columns; c++) {
      const hit = Boolean(book) && book.row === r && book.column === c;
      cells.push(`<div class="cell${hit ? ' hit' : ''}${hit && r === 1 ? ' first-row' : ''}">
        ${hit ? `<span class="you-tag">${t('map.yourBook')}</span>` : ''}
        <div class="spines">${spines(`${shelf.id}-${r}-${c}`, hit)}</div>
      </div>`);
    }
    rows.push(`<div class="bc-row"><span class="row-h">${r}</span>${cells.join('')}</div>`);
  }

  const label = t('map.diagramAria', { id: shelf.id, rows: shelf.rows, columns: shelf.columns }) +
    (book ? t('map.diagramBookAria', { row: book.row, column: book.column }) : '');
  return `<div class="shelf-diagram${book ? ' has-book' : ''}" style="--cols: ${shelf.columns}" role="img" aria-label="${label}">
    <div class="bc-top">${head.join('')}</div>
    ${rows.join('')}
  </div>`;
}

const SPINE_COLORS = ['#7a4b3a', '#2f5d34', '#c9b48a', '#3d4f6b', '#a3543f', '#e3d6b4', '#5c8c3e', '#46604d', '#b98a4e', '#6d6a8a'];

// Same seed → same spines, so a bookcase looks identical every time it is shown.
function spines(seed, withBook) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296);

  const count = 5 + Math.floor(rand() * 3);
  const target = withBook ? Math.floor(count / 2) : -1;
  let html = '';
  for (let i = 0; i < count; i++) {
    if (i === target) {
      html += '<span class="spine-book you"></span>';
      continue;
    }
    const height = 62 + Math.floor(rand() * 34);
    const width = 5 + Math.floor(rand() * 4);
    const color = SPINE_COLORS[Math.floor(rand() * SPINE_COLORS.length)];
    html += `<span class="spine-book" style="height:${height}%;width:${width}px;background:${color}"></span>`;
  }
  return html;
}

function bindShelfPicker() {
  els.info.querySelectorAll('[data-pick]').forEach(btn => {
    btn.addEventListener('click', () => selectShelf(btn.dataset.pick));
  });
}

// + / − zoom inside a fixed-size map box, and drag-to-pan with the mouse
// (fingers already pan natively). The box keeps the unzoomed plan's height,
// so zooming never makes the page longer.
function setupZoom() {
  const scroller = els.map.parentElement;
  const img = els.map.querySelector('img');
  const ratio = img.getAttribute('height') / img.getAttribute('width');

  const fitBox = () => {
    const baseWidth = Math.max(600, scroller.clientWidth); // same rule as .map-frame's min-width
    scroller.style.height = `${Math.round(baseWidth * ratio)}px`;
    scroller.classList.toggle('can-pan',
      scroller.scrollWidth > scroller.clientWidth + 1 || scroller.scrollHeight > scroller.clientHeight + 1);
  };

  const zoomTo = index => {
    // Keep whatever is in the middle of the box in the middle after zooming.
    const cx = (scroller.scrollLeft + scroller.clientWidth / 2) / scroller.scrollWidth;
    const cy = (scroller.scrollTop + scroller.clientHeight / 2) / scroller.scrollHeight;
    zoomIndex = index;
    els.map.style.setProperty('--zoom', ZOOM_LEVELS[zoomIndex]);
    els.zoomIn.disabled = zoomIndex === ZOOM_LEVELS.length - 1;
    els.zoomOut.disabled = zoomIndex === 0;
    fitBox();
    scroller.scrollLeft = cx * scroller.scrollWidth - scroller.clientWidth / 2;
    scroller.scrollTop = cy * scroller.scrollHeight - scroller.clientHeight / 2;
  };

  els.zoomIn.addEventListener('click', () => zoomTo(Math.min(zoomIndex + 1, ZOOM_LEVELS.length - 1)));
  els.zoomOut.addEventListener('click', () => zoomTo(Math.max(zoomIndex - 1, 0)));
  window.addEventListener('resize', fitBox);
  zoomTo(0);

  // Mouse drag to pan. A drag must not count as a click on a dot or bookcase.
  let drag = null;
  let justDragged = false;
  scroller.addEventListener('click', e => {
    if (justDragged) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  scroller.addEventListener('pointerdown', e => {
    justDragged = false;
    if (e.pointerType !== 'mouse' || e.button !== 0 || !scroller.classList.contains('can-pan')) return;
    drag = { x: e.clientX, y: e.clientY, left: scroller.scrollLeft, top: scroller.scrollTop, moved: false };
  });
  window.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 5) {
      drag.moved = true;
      scroller.classList.add('dragging');
    }
    if (drag.moved) {
      scroller.scrollLeft = drag.left - dx;
      scroller.scrollTop = drag.top - dy;
    }
  });
  window.addEventListener('pointerup', () => {
    if (!drag) return;
    justDragged = drag.moved; // the click that follows a drag is swallowed above
    drag = null;
    scroller.classList.remove('dragging');
  });
}

function borrowedNote(book) {
  return book.available ? '' : `<p class="borrowed-note">${t('map.borrowedNote')}</p>`;
}

// Phones: the map pushes the info card below the fold, so repeat the answer on top.
function showAnswer(book, where) {
  if (!book) {
    els.answer.hidden = true;
    return;
  }
  els.answer.innerHTML = `
    <div>
      <strong>${escapeHTML(book.title)}</strong>
      <span>${escapeHTML(t('map.bookNo', { n: book.bookNo || `BK-${String(book.id).padStart(3, '0')}` }))}</span>
      <span>${escapeHTML(where)}</span>
      ${book.available ? '' : `<span class="badge borrowed">${t('book.borrowed')}</span>`}
    </div>
    <button type="button" class="btn btn-small">${t('map.details')}</button>`;
  els.answer.querySelector('button').addEventListener('click', () => {
    els.info.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  els.answer.hidden = false;
}

// "Back to search results": return to the exact list the student came from.
function setupBackLink() {
  const url = lastSearch();
  if (!url) return;
  els.back.href = url;
  els.back.hidden = false;
  els.back.addEventListener('click', e => {
    // Coming straight from Search, go back in history to keep the scroll position.
    const fromSearch = document.referrer.startsWith(location.origin) &&
      new URL(document.referrer).pathname.replace(/\.html$/, '').endsWith('/search');
    if (fromSearch && history.length > 1) {
      e.preventDefault();
      history.back();
    }
  });
}

init();
