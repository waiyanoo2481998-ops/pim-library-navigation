(function () {
  const KEY = 'pim:theme';
  const root = document.documentElement;
  let mode = new URLSearchParams(location.search).get('theme') || 'light';
  if (!['light', 'dark'].includes(mode)) mode = 'light';
  try { mode = new URLSearchParams(location.search).get('theme') || localStorage.getItem(KEY) || 'light'; } catch (e) { /* ignore */ }
  if (mode === 'dark') root.dataset.theme = 'dark';

  function addToggle() {
    const header = document.querySelector('.site-header .container');
    if (!header || header.querySelector('.theme-toggle')) return;
    const tools = header.querySelector('.header-tools') || header;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-toggle';
    button.setAttribute('aria-pressed', String(mode === 'dark'));
    button.setAttribute('aria-label', 'Toggle dark mode');
    tools.appendChild(button);
    const render = () => {
      const dark = root.dataset.theme === 'dark';
      button.textContent = dark ? '☀ Light' : '☾ Dark';
      button.setAttribute('aria-pressed', String(dark));
      button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    };
    button.addEventListener('click', () => {
      const dark = root.dataset.theme !== 'dark';
      if (dark) root.dataset.theme = 'dark';
      else delete root.dataset.theme;
      mode = dark ? 'dark' : 'light';
      try { localStorage.setItem(KEY, mode); } catch (e) { /* ignore */ }
      render();
    });
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addToggle);
  else addToggle();
})();
