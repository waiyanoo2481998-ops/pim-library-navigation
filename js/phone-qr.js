// "Open on your phone" button in the footer (desktop only, hidden by CSS on phones).
// Shows a QR code of the current page URL, so a book or bookcase selected on the
// map opens the same view on the phone. Needs js/vendor/qrcode.min.js.

(function () {
  const footer = document.querySelector('.site-footer .container');
  if (!footer || typeof QRCode === 'undefined') return;

  const wrap = document.createElement('div');
  wrap.className = 'phone-qr';
  wrap.innerHTML = `
    <button type="button" class="btn btn-small btn-outline" aria-expanded="false" aria-controls="phone-qr-pop">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/></svg> ${t('phone.open')}
    </button>
    <div class="phone-qr-pop" id="phone-qr-pop" hidden>
      <div class="phone-qr-code"></div>
      <p><strong>${t('phone.scan')}</strong></p>
      <p class="phone-qr-local" hidden>${t('phone.local')}</p>
    </div>`;
  footer.appendChild(wrap);

  const button = wrap.querySelector('button');
  const pop = wrap.querySelector('.phone-qr-pop');
  const codeBox = wrap.querySelector('.phone-qr-code');
  const isLocal = ['localhost', '127.0.0.1', ''].includes(location.hostname);

  function open() {
    // Read the URL when opening: the map page updates it as zones are selected.
    codeBox.innerHTML = '';
    new QRCode(codeBox, {
      text: location.href,
      width: 160,
      height: 160,
      colorDark: '#1d3a22',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.M,
    });
    wrap.querySelector('.phone-qr-local').hidden = !isLocal;
    pop.hidden = false;
    button.setAttribute('aria-expanded', 'true');
  }

  function close() {
    pop.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  }

  button.addEventListener('click', () => (pop.hidden ? open() : close()));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.addEventListener('click', e => { if (!wrap.contains(e.target)) close(); });
})();
