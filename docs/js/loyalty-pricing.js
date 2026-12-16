// Monthly / Yearly billing toggle on /tarifs/ and /en/digital-loyalty-card/pricing/.
(function () {
  'use strict';
  var buttons = document.querySelectorAll('[data-billing]');
  if (!buttons.length) return;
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
})();
