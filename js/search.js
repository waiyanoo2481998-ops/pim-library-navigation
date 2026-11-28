// Book Search page: text, area, A–Z, availability and bookcase filters over data/books.json.
// Filters live in the URL (search.html?q=…&letter=…&zone=…&avail=1&shelf=…) so "Back to
// results" on the map, the browser Back button and shared links restore them.

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const state = { query: '', letter: null, zone: '', available: false, shelf: '' };
let books = [];
let zonesById = {};
let shelvesById = {};

const els = {
  q: document.getElementById('q'),
  zone: document.getElementById('zone'),
  az: document.getElementById('az'),
  azToggle: document.getElementById('az-toggle'),
  azPop: document.getElementById('az-pop'),
  avail: document.getElementById('avail'),
  chips: document.getElementById('chips'),
  count: document.getElementById('count'),
  results: document.getElementById('results'),
};

async function init() {
  try {
    const [bookData, zoneData, shelfData] = await Promise.all([
      loadJSON('data/books.json'),
      loadJSON('data/zones.json'),
      loadJSON('data/shelves.json'),
    ]);
    books = bookData.map(b => ({ ...b, letter: titleLetter(b.title) }));
    zoneData.zones.forEach(z => { zonesById[z.id] = z; });
    shelfData.forEach(s => { shelvesById[s.id] = s; });
    buildZoneSelect(zoneData.zones);
    buildAZ();
  } catch (err) {
    console.error(err);
    showDataError(els.results);
    return;
  }

  readURL();

  els.q.addEventListener('input', () => {
    state.query = els.q.value;
    render();
  });
  els.zone.addEventListener('change', () => {
    state.zone = els.zone.value;
    render();
  });
  els.avail.addEventListener('click', () => {
    state.available = !state.available;
    render();
  });
  // A–Z chip: opens the letter picker, or clears the letter when one is set.
  els.azToggle.addEventListener('click', () => {
    if (state.letter) {
      state.letter = null;
      render();
    } else {
      setPicker(els.azPop.hidden);
    }
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.az-wrap')) setPicker(false);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setPicker(false); });

  render();
}

// Ignore unknown values so a bad link just shows everything.
function readURL() {
  const params = new URLSearchParams(location.search);
  state.query = params.get('q') || '';
  els.q.value = state.query;
  const letter = (params.get('letter') || '').toUpperCase();
  state.letter = LETTERS.includes(letter) ? letter : null;
  const zone = params.get('zone');
  state.zone = zonesById[zone] ? zone : '';
  els.zone.value = state.zone;
  state.available = params.get('avail') === '1';
  const shelf = params.get('shelf');
  state.shelf = shelvesById[shelf] ? shelf : '';
}

function writeURL() {
  const params = new URLSearchParams();
  if (state.query.trim()) params.set('q', state.query.trim());
  if (state.letter) params.set('letter', state.letter);
  if (state.zone) params.set('zone', state.zone);
  if (state.available) params.set('avail', '1');
  if (state.shelf) params.set('shelf', state.shelf);
  const qs = params.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
  rememberSearch(`search.html${qs ? `?${qs}` : ''}`);
}

function buildZoneSelect(zones) {
  zones.forEach(z => {
    const opt = document.createElement('option');
    opt.value = z.id;
    opt.textContent = `${z.id}. ${tr(z, 'name')}`;
    els.zone.appendChild(opt);
  });
}

function buildAZ() {
  LETTERS.forEach(letter => {
    const count = books.filter(b => b.letter === letter).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.letter = letter;
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = `${letter} <small>(${count})</small>`;
    btn.addEventListener('click', () => {
      state.letter = state.letter === letter ? null : letter;
      setPicker(false);
      render();
    });
    els.az.appendChild(btn);
  });
}

function matches(book) {
  const text = state.query.trim().toLowerCase();
  if (state.letter && book.letter !== state.letter) return false;
  if (state.zone && String(book.zone) !== state.zone) return false;
  if (state.available && !book.available) return false;
  if (state.shelf && book.shelf !== state.shelf) return false;
  if (text && !`${book.title} ${book.author} ${book.category || ''} ${book.language || ''} ${book.bookNo || ''} ${book.callNumber || ''}`.toLowerCase().includes(text)) return false;
  return true;
}

// Bookcase filter has no control of its own, so show it as a removable chip.
function renderChips() {
  const shelf = shelvesById[state.shelf];
  if (!shelf) {
    els.chips.innerHTML = '';
    return;
  }
  els.chips.innerHTML = `
    <button type="button" class="chip" aria-label="${t('search.chipShelfAria')}">
      ${escapeHTML(t('search.chipShelf', { id: shelf.id, category: tr(shelf, 'category') }))} <span aria-hidden="true">×</span>
    </button>`;
  els.chips.querySelector('button').addEventListener('click', () => {
    state.shelf = '';
    render();
  });
}

function setPicker(open) {
  els.azPop.hidden = !open;
  els.azToggle.setAttribute('aria-expanded', String(open));
}

// Show which filters are on: filled chips, and the chosen letter in the A–Z chip.
function renderFilters() {
  els.az.querySelectorAll('button').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.letter === state.letter));
  });
  els.azToggle.textContent = state.letter ? t('search.startsWith', { letter: state.letter }) : t('search.az');
  els.azToggle.classList.toggle('is-set', Boolean(state.letter));
  els.azToggle.setAttribute('aria-label', state.letter ? t('search.startsWithAria', { letter: state.letter }) : t('search.azToggleAria'));
  els.zone.classList.toggle('is-set', Boolean(state.zone));
  els.avail.setAttribute('aria-pressed', String(state.available));
  els.avail.classList.toggle('is-set', state.available);
}

function render() {
  renderFilters();
  renderChips();
  writeURL();

  const found = books
    .filter(matches)
    .sort((a, b) => a.letter.localeCompare(b.letter) || a.title.localeCompare(b.title));

  els.count.textContent = found.length === 1 ? t('search.count1') : t('search.count', { n: found.length });

  if (found.length === 0) {
    els.results.innerHTML = `
      <div class="card">
        <h3>${t('search.none')}</h3>
        <p class="book-meta">${t('search.noneTip')}</p>
        <p><button type="button" class="text-link" id="clear-all">${t('search.clearAll')} <span aria-hidden="true">→</span></button></p>
        ${hasLink(CATALOGUE_URL)
          ? `<p><a class="btn btn-small" href="${escapeHTML(CATALOGUE_URL)}" target="_blank" rel="noopener">${t('search.catalogue')}</a></p>`
          : ''}
      </div>`;
    document.getElementById('clear-all').addEventListener('click', () => {
      Object.assign(state, { query: '', letter: null, zone: '', available: false, shelf: '' });
      els.q.value = '';
      els.zone.value = '';
      render();
      els.q.focus();
    });
    return;
  }

  els.results.innerHTML = found.map(bookCard).join('');
}

const PIN_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>';

function bookCard(book) {
  const zone = zonesById[book.zone];
  const shelf = shelvesById[book.shelf];
  // Where to go: the exact spot for shelved books, otherwise the area.
  const where = shelf ? shelfLocation(book) : zone ? t('loc.area', { id: zone.id, name: tr(zone, 'name') }) : t('loc.unknown');
  const area = zone ? t('loc.area', { id: zone.id, name: shelf ? tr(shelf, 'category') : tr(zone, 'name') }) : '';
  return `
    <article class="card book">
      <img class="book-cover" src="${escapeHTML(book.cover)}" alt="" loading="lazy"
           onerror="this.onerror=null;this.src='images/covers/placeholder.svg'">
      <div class="book-info">
        <div class="book-top">
          <h3>${escapeHTML(book.title)}</h3>
          <span class="avail${book.available ? '' : ' borrowed'}">${t(book.available ? 'book.available' : 'book.borrowed')}</span>
        </div>
        <p class="book-author">${escapeHTML(book.author)}${book.category ? ` · ${escapeHTML(book.category)}` : ''}</p>
        <div class="book-badges">
          ${book.bookNo ? `<span class="book-badge book-no">${escapeHTML(book.bookNo)}</span>` : ''}
          ${book.language ? `<span class="book-badge">${escapeHTML(book.language)}</span>` : ''}
          ${book.format ? `<span class="book-badge format">${escapeHTML(book.format)}</span>` : ''}
        </div>
        <p class="book-where${shelf ? ' location' : ''}">${PIN_ICON}<span>${escapeHTML(where)}</span></p>
        ${shelf ? `<p class="book-area">${escapeHTML(area)}</p>` : ''}
        <p class="book-call"><strong>Code No. / Call No.</strong> ${escapeHTML(book.codeNo || book.callNumber || '—')}</p>
        <div class="book-actions">
          ${hasLink(book.readOnline)
            ? `<a class="btn btn-small read-online" href="${escapeHTML(book.readOnline)}" target="_blank" rel="noopener">Read Online</a>`
            : ''}
          ${hasLink(book.catalogueUrl)
            ? `<a class="text-link muted" href="${escapeHTML(book.catalogueUrl)}" target="_blank" rel="noopener">${t('book.catalogue')}</a>`
            : ''}
          ${zone ? `<a class="text-link stretch" href="map.html?book=${book.id}">${t('book.showOnMap')} <span aria-hidden="true">→</span></a>` : ''}
        </div>
      </div>
    </article>`;
}

init();
