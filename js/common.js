// Shared helpers for all pages.

// Official PIM Library Catalogue. Set this to the real URL;
// links to it stay hidden while it is empty.
const CATALOGUE_URL = '';

async function loadJSON(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`);
  return res.json();
}

function showDataError(container) {
  container.innerHTML = `<p class="notice">${t('data.error')}</p>`;
}

// First letter used for A–Z grouping, ignoring a leading "The", "A" or "An".
function titleLetter(title) {
  return title.replace(/^(the|a|an)\s+/i, '').charAt(0).toUpperCase();
}

function escapeHTML(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// "Shelf S3 · Row 2 · Column 4" for books with a shelf location.
function shelfLocation(book) {
  return t('loc.shelf', { shelf: book.shelf, row: book.row, column: book.column });
}

function hasLink(url) {
  return Boolean(url) && url !== '#';
}

// The last search page URL, so the map can offer "Back to search results".
// sessionStorage can be unavailable (private mode); then the link just opens Search.
const LAST_SEARCH_KEY = 'pim:lastSearch';

function rememberSearch(url) {
  try { sessionStorage.setItem(LAST_SEARCH_KEY, url); } catch (e) { /* ignore */ }
}

function lastSearch() {
  try { return sessionStorage.getItem(LAST_SEARCH_KEY); } catch (e) { return null; }
}
