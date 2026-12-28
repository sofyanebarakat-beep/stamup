// Monthly/Yearly billing toggle, sticky header offset, and clickable feature details modal on /tarifs/ and /en/.../pricing/.
(function () {
  'use strict';
  var buttons = document.querySelectorAll('[data-billing]');
  var priceNodes = document.querySelectorAll('[data-price-monthly]');
  var noteNodes = document.querySelectorAll('[data-note-monthly]');
  var saveBadge = document.querySelector('[data-save-badge]');

  function setBilling(mode) {
    var yearly = mode === 'yearly';
    buttons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.billing === mode));
    });
    priceNodes.forEach(function (el) {
      el.textContent = yearly ? el.dataset.priceYearly : el.dataset.priceMonthly;
    });
    noteNodes.forEach(function (el) {
      el.textContent = yearly ? el.dataset.noteYearly : el.dataset.noteMonthly;
    });
    if (saveBadge) saveBadge.classList.toggle('is-active', yearly);
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      setBilling(btn.dataset.billing);
    });
  });

  // Keep the sticky table header visible right underneath the fixed site navbar at any scroll position.
  function syncStickyTop() {
    var h = document.querySelector('.sb-site-header');
    var top = h ? Math.max(0, Math.round(h.getBoundingClientRect().bottom)) : 0;
    document.documentElement.style.setProperty('--lp-sticky-top', top + 'px');
  }
  syncStickyTop();
  window.addEventListener('scroll', syncStickyTop, { passive: true });
  window.addEventListener('resize', syncStickyTop);
  window.setTimeout(syncStickyTop, 250);

  // Feature details popup when clicking any feature title / (i) icon in #packs.
  var isEn = document.documentElement.lang === 'en';
  var dialog = document.createElement('dialog');
  dialog.className = 'lp-modal';
  dialog.innerHTML =
    '<div class="lp-modal-box">' +
      '<div class="lp-modal-head"><div><span class="lp-modal-tag" data-m-cat></span><h3 data-m-title></h3></div><button type="button" class="lp-modal-close" data-m-close aria-label="' + (isEn ? 'Close' : 'Fermer') + '">×</button></div>' +
      '<p class="lp-modal-desc" data-m-desc></p>' +
      '<div class="lp-modal-packs">' +
        '<div class="lp-modal-pack"><small>Stamp</small><strong data-m-stamp></strong></div>' +
        '<div class="lp-modal-pack"><small>Bloom</small><strong data-m-bloom></strong></div>' +
        '<div class="lp-modal-pack"><small>Grow</small><strong data-m-grow></strong></div>' +
      '</div>' +
      '<div class="lp-modal-foot"><a class="lp-btn" href="' + (isEn ? 'https://app.stamup.app/loyalty/?lang=en&source=pricing-modal#register' : 'https://app.stamup.app/loyalty/?lang=fr&source=pricing-modal#register') + '">' + (isEn ? 'Get started free' : 'Créer ma carte gratuite') + '</a></div>' +
    '</div>';
  document.body.appendChild(dialog);
  dialog.querySelector('[data-m-close]').onclick = function () { dialog.close(); };
  dialog.addEventListener('click', function (ev) { if (ev.target === dialog) dialog.close(); });

  function cellSummary(td) {
    if (!td) return '—';
    if (td.querySelector('.lp-tick')) return isEn ? 'Included ✓' : 'Inclus ✓';
    if (td.querySelector('.lp-cross')) return isEn ? 'Not included ✕' : 'Non inclus ✕';
    return td.textContent.replace(/\s+/g, ' ').trim();
  }

  document.querySelectorAll('[data-feat-desc]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tr = btn.closest('tr');
      var cells = tr ? tr.querySelectorAll('td') : [];
      var section = '';
      var prev = tr ? tr.previousElementSibling : null;
      while (prev) {
        var th = prev.querySelector('th[colspan]');
        if (th) { section = th.textContent.trim(); break; }
        prev = prev.previousElementSibling;
      }
      dialog.querySelector('[data-m-cat]').textContent = section || (isEn ? 'Feature details' : 'Détail de la fonctionnalité');
      dialog.querySelector('[data-m-title]').textContent = btn.querySelector('.lp-feat-label').textContent.trim();
      dialog.querySelector('[data-m-desc]').textContent = btn.dataset.featDesc || '';
      dialog.querySelector('[data-m-stamp]').textContent = cellSummary(cells[0]);
      dialog.querySelector('[data-m-bloom]').textContent = cellSummary(cells[1]);
      dialog.querySelector('[data-m-grow]').textContent = cellSummary(cells[2]);
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    });
  });
})();
