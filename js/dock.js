// Phone dock (the menu at the bottom on small screens): slide it away while the
// student scrolls down to read, bring it back on scroll up, at the top and at the
// bottom of the page. Desktop ignores the class (see .nav.dock-hidden in style.css).

(function () {
  const nav = document.querySelector('.nav');
  if (!nav) return;

  const THRESHOLD = 8; // px of movement before reacting, so tiny jitters don't toggle it
  let lastY = window.scrollY;
  let ticking = false;

  function update() {
    const y = window.scrollY;
    const atTop = y < 80;
    const atBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 4;
    const delta = y - lastY;

    if (atTop || atBottom || delta < -THRESHOLD) nav.classList.remove('dock-hidden');
    else if (delta > THRESHOLD) nav.classList.add('dock-hidden');

    if (Math.abs(delta) > THRESHOLD || atTop || atBottom) lastY = y;
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(update);
      ticking = true;
    }
  }, { passive: true });

  // Keyboard users: never hide the menu while it has focus.
  nav.addEventListener('focusin', () => nav.classList.remove('dock-hidden'));
})();
