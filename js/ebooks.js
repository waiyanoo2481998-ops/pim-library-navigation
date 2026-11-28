(() => {
  const grid = document.querySelector('[data-ebook-grid]');
  if (!grid) return;

  const cards = [...grid.querySelectorAll('[data-ebook-card]')];
  const query = document.querySelector('#ebook-query');
  const language = document.querySelector('#ebook-language');
  const count = document.querySelector('#ebook-count');
  const alphabet = document.querySelector('[data-alphabet]');
  const reader = document.querySelector('#ebook-reader');
  const frame = document.querySelector('#ebook-frame');
  const readerTitle = document.querySelector('#ebook-reader-title');
  const readerFallback = document.querySelector('#ebook-reader-fallback');
  const closeReader = document.querySelector('#close-ebook-reader');
  let letter = 'all';

  const letters = ['all', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];
  alphabet.innerHTML = letters.map(item => `<button type="button" class="letter-btn${item === 'all' ? ' is-active' : ''}" data-letter="${item}" aria-pressed="${item === 'all'}">${item === 'all' && typeof t === 'function' ? t('ebook.all') : item === 'all' ? 'All' : item}</button>`).join('');

  function applyFilters() {
    const text = (query.value || '').trim().toLowerCase();
    const lang = language.value;
    let visible = 0;
    cards.forEach(card => {
      const matchesText = !text || card.dataset.search.includes(text);
      const matchesLanguage = lang === 'all' || card.dataset.language === lang;
      const matchesLetter = letter === 'all' || card.dataset.letter === letter;
      const show = matchesText && matchesLanguage && matchesLetter;
      card.hidden = !show;
      if (show) visible += 1;
    });
    count.textContent = typeof t === 'function' ? t(visible === 1 ? 'ebook.count1' : 'ebook.count', { n: visible }) : `${visible} book${visible === 1 ? '' : 's'} shown`;
  }

  alphabet.addEventListener('click', event => {
    const button = event.target.closest('[data-letter]');
    if (!button) return;
    letter = button.dataset.letter;
    alphabet.querySelectorAll('.letter-btn').forEach(item => {
      const active = item === button;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    applyFilters();
  });
  query.addEventListener('input', applyFilters);
  language.addEventListener('change', applyFilters);

  grid.addEventListener('click', event => {
    const button = event.target.closest('[data-read-online]');
    if (!button) return;
    event.preventDefault();
    readerTitle.textContent = button.dataset.title;
    frame.src = button.dataset.readerUrl;
    readerFallback.href = button.dataset.readerUrl;
    reader.hidden = false;
    reader.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  closeReader.addEventListener('click', () => {
    reader.hidden = true;
    frame.src = 'about:blank';
  });

  applyFilters();
})();
