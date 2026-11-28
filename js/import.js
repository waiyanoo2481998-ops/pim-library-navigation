const FIELDS = [
  ['title', 'Title', true], ['author', 'Author', false], ['callNumber', 'Call Number / Classification', false],
  ['category', 'Category / Zone', false], ['available', 'Available / Status', false], ['isbn', 'ISBN', false],
  ['barcode', 'Barcode', false], ['catalogueUrl', 'Catalogue URL', false], ['shelf', 'Shelf', false],
  ['row', 'Row', false], ['column', 'Column', false], ['cover', 'Cover URL', false],
];
const state = { rows: [], headers: [], mappings: {}, zones: [] };
const el = id => document.getElementById(id);

function parseCSV(text) {
  const rows = []; let row = []; let cell = ''; let quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i], next = text[i + 1];
    if (c === '"' && quoted && next === '"') { cell += '"'; i++; continue; }
    if (c === '"') { quoted = !quoted; continue; }
    if (!quoted && (c === ',' || c === '\t')) { row.push(cell.trim()); cell = ''; continue; }
    if (!quoted && (c === '\n' || c === '\r')) { if (c === '\r' && next === '\n') i++; row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = ''; continue; }
    cell += c;
  }
  if (cell || row.length) { row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); }
  if (!rows.length) return { headers: [], data: [] };
  const headers = rows[0].map((h, i) => h || `Column ${i + 1}`);
  return { headers, data: rows.slice(1).map(r => headers.map((_, i) => r[i] || '')) };
}

function normalized(s) { return String(s || '').toLowerCase().replace(/[\s_\-/().]/g, ''); }
function guess(field, headers) {
  const aliases = {
    title: ['title', 'ชื่อเรื่อง', 'ชื่อหนังสือ'], author: ['author', 'ผู้แต่ง', 'ผู้เขียน'],
    callNumber: ['callnumber', 'classification', 'classnumber', 'codeno', 'codenumber', 'code', 'เลขเรียกหนังสือ', 'เลขหมู่'],
    category: ['category', 'zone', 'ประเภท', 'หมวดหมู่'], available: ['available', 'status', 'availability', 'สถานะ'],
    isbn: ['isbn'], barcode: ['barcode', 'บาร์โค้ด'], catalogueUrl: ['catalogueurl', 'catalogurl', 'url', 'link'],
    shelf: ['shelf', 'ตู้', 'ชั้นหนังสือ'], row: ['row', 'แถว'], column: ['column', 'ช่อง'], cover: ['cover', 'image', 'รูปปก']
  }[field] || [];
  return headers.findIndex(h => aliases.includes(normalized(h)));
}
function value(row, field) { const i = state.mappings[field]; return i === undefined || i < 0 ? '' : String(row[i] || '').trim(); }
function bool(v) { return !/^(no|n|false|0|borrowed|ยืม|ถูกยืม|unavailable)$/i.test(String(v).trim()); }
function zoneId(raw) {
  const s = normalized(raw); if (!s) return 9;
  const n = Number(raw); if (Number.isInteger(n) && n >= 1 && n <= 10) return n;
  const z = state.zones.find(x => [x.name, x.nameTh].some(n => normalized(n) === s));
  return z ? z.id : 9;
}
function record(row, i) {
  const rawCall = value(row, 'callNumber');
  const r = { id: i + 1, title: value(row, 'title'), author: value(row, 'author'), callNumber: rawCall, zone: zoneId(value(row, 'category')), available: bool(value(row, 'available')), cover: value(row, 'cover') || 'images/covers/placeholder.svg', catalogueUrl: value(row, 'catalogueUrl') || '#' };
  for (const f of ['isbn', 'barcode', 'shelf', 'row', 'column']) if (value(row, f)) r[f] = value(row, f);
  return r;
}
function compareRecords(a, b) {
  return a.zone - b.zone || a.callNumber.localeCompare(b.callNumber, undefined, { numeric: true, sensitivity: 'base' }) || a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
}
function renderMapping() {
  const wrap = el('mapping'); wrap.innerHTML = '';
  for (const [field, label, required] of FIELDS) {
    const l = document.createElement('label'); l.innerHTML = `${label}${required ? ' *' : ''}`;
    const select = document.createElement('select'); select.dataset.field = field;
    select.innerHTML = '<option value="-1">— မရွေးပါ —</option>' + state.headers.map((h, i) => `<option value="${i}">${escapeHtml(h)}</option>`).join('');
    const guessIndex = guess(field, state.headers); select.value = String(guessIndex);
    select.addEventListener('change', () => { state.mappings[field] = Number(select.value); renderPreview(); });
    state.mappings[field] = guessIndex; l.appendChild(select); wrap.appendChild(l);
  }
  el('mapping-card').hidden = false;
}
function renderPreview() {
  const records = state.rows.map(record).filter(r => r.title).sort(compareRecords).map((r, i) => ({ ...r, id: i + 1 }));
  el('preview').innerHTML = records.slice(0, 50).map((r, i) => `<tr><td>${i + 1}</td><td><strong>${escapeHtml(r.title)}</strong></td><td>${escapeHtml(r.author)}</td><td><code>${escapeHtml(r.callNumber || '—')}</code></td><td>${r.zone}</td><td>${r.available ? 'Available' : 'Borrowed'}</td></tr>`).join('');
  el('summary').textContent = `${records.length} records found · Zone → Code No / Call Number → Title အစဉ်လိုက် စီထားပါတယ် · Preview shows up to 50 rows · Zone မရွေးထားရင် Zone 9 သတ်မှတ်ထားပါတယ်။`;
  el('preview-card').hidden = records.length === 0;
  state.records = records;
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function download() {
  const blob = new Blob([JSON.stringify(state.records, null, 2) + '\n'], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'books.json'; a.click(); URL.revokeObjectURL(a.href);
}
function template() {
  const csv = 'Title,Author,Call Number,Category,Available,ISBN,Barcode,Catalogue URL,Shelf,Row,Column,Cover URL\nAtomic Habits,James Clear,"BF335 .C54 2018",New Book,Available,9780735211292,,,S1,1,1,\n';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'books-import-template.csv'; a.click(); URL.revokeObjectURL(a.href);
}
el('csv-file').addEventListener('change', e => { const file = e.target.files[0]; if (!file) return; el('file-name').textContent = file.name; const reader = new FileReader(); reader.onload = () => { const parsed = parseCSV(reader.result); state.headers = parsed.headers; state.rows = parsed.data; renderMapping(); renderPreview(); }; reader.readAsText(file, 'UTF-8'); });
el('download-btn').addEventListener('click', download);
el('template-btn').addEventListener('click', template);
el('reset-btn').addEventListener('click', () => location.reload());
fetch('data/zones.json').then(r => r.json()).then(d => { state.zones = d.zones || []; }).catch(() => {});
