(() => {
  const grid = document.querySelector('[data-ebook-grid]');
  if (!grid) return;

  const cards = [...grid.querySelectorAll('[data-ebook-card]')];
  const query = document.querySelector('#ebook-query');
  const language = document.querySelector('#ebook-language');
  const count = document.querySelector('#ebook-count');
  const alphabet = document.querySelector('[data-alphabet]');
  const tools = document.querySelector('.ebook-tools');
  const reader = document.querySelector('#ebook-reader');
  const frame = document.querySelector('#ebook-frame');
  const readerTitle = document.querySelector('#ebook-reader-title');
  const readerFallback = document.querySelector('#ebook-reader-fallback');
  const closeReader = document.querySelector('#close-ebook-reader');
  const login = document.querySelector('#ebook-login');
  const loginForm = document.querySelector('#ebook-login-form');
  const cancelLogin = document.querySelector('#cancel-ebook-login');
  const loginStorageKey = 'pim:ebook-demo-auth';
  let pendingBook = null;
  let letter = 'all';

  const letters = ['all', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];
  alphabet.innerHTML = letters.map(item => `<button type="button" class="letter-btn${item === 'all' ? ' is-active' : ''}" data-letter="${item}" aria-pressed="${item === 'all'}">${item === 'all' && typeof t === 'function' ? t('ebook.all') : item === 'all' ? 'All' : item}</button>`).join('');

  function applyFilters() {
    const text = (query.value || '').trim().toLowerCase();
    const lang = language.value;
    let visible = 0;
    cards.forEach(card => {
      const hasVerifiedPdf = Boolean(card.querySelector('[data-mobile-url]'));
      const matchesText = !text || card.dataset.search.includes(text);
      const matchesLanguage = lang === 'all' || card.dataset.language === lang;
      const matchesLetter = letter === 'all' || card.dataset.letter === letter;
      const show = hasVerifiedPdf && matchesText && matchesLanguage && matchesLetter;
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

  function isDemoAuthenticated() {
    try { return sessionStorage.getItem(loginStorageKey) === 'yes'; } catch (err) { return false; }
  }

  function setLibraryLocked(locked) {
    if (tools) tools.hidden = locked;
    grid.hidden = locked;
    if (locked) {
      reader.hidden = true;
      login.hidden = false;
    } else {
      login.hidden = true;
      applyFilters();
    }
  }

  function openBook(button) {
    // Only verified local PDF books are shown. Open the same-domain PDF itself
    // so the phone browser displays it like a normal PDF, without an HTML wrapper.
    if (button.dataset.mobileUrl) {
      window.location.href = button.dataset.mobileUrl;
      return;
    }
    readerTitle.textContent = button.dataset.title;
    frame.src = button.dataset.readerUrl;
    readerFallback.href = button.dataset.readerUrl;
    reader.hidden = false;
    reader.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function showLogin(button) {
    pendingBook = button;
    login.hidden = false;
    login.scrollIntoView({ behavior: 'smooth', block: 'center' });
    document.querySelector('#ebook-student-id')?.focus();
  }

  grid.addEventListener('click', event => {
    const button = event.target.closest('[data-read-online]');
    if (!button) return;
    event.preventDefault();
    if (isDemoAuthenticated()) openBook(button);
    else showLogin(button);
  });

  loginForm?.addEventListener('submit', event => {
    event.preventDefault();
    const studentId = document.querySelector('#ebook-student-id')?.value.trim() || '';
    const password = document.querySelector('#ebook-password')?.value.trim() || '';
    if (!studentId || !password) {
      loginForm.reportValidity?.();
      return;
    }
    try { sessionStorage.setItem(loginStorageKey, 'yes'); } catch (err) { /* demo still works for this visit */ }
    login.hidden = true;
    setLibraryLocked(false);
    if (pendingBook) openBook(pendingBook);
    pendingBook = null;
  });
  cancelLogin?.addEventListener('click', () => {
    if (!isDemoAuthenticated()) return;
    login.hidden = true;
    pendingBook = null;
  });
  closeReader.addEventListener('click', () => {
    reader.hidden = true;
    frame.src = 'about:blank';
  });

  setLibraryLocked(!isDemoAuthenticated());
})();
