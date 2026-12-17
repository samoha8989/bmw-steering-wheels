/* Seasonal display only: catalogue prices and order totals remain unchanged. */
(() => {
  const selectors = '.card-price,.detail-price,.hh-caption strong,.mobile-action-dock strong,.summary-row b,.opt-total b,.price-package strong,.price,.bigprice';
  const money = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
  function decorate(el) {
    const current = el.querySelector(':scope > .sale-current');
    const text = (current ? current.textContent : el.textContent).trim();
    if (current && el.dataset.saleText === text) return;
    if (!/₽|по запросу|Уточним цену/.test(text)) return;
    const values = text.match(/\d[\d\s\u00a0\u202f]*/g);
    const amounts = values?.map(v => Number(v.replace(/\s/g, ''))).filter(n => n > 0) || [];
    el.replaceChildren();
    el.classList.add('winter-price');
    if (amounts.length) {
      const old = document.createElement('s');
      old.className = 'sale-old';
      old.setAttribute('aria-label', 'Цена до скидки');
      old.textContent = (/^от\s/i.test(text) ? 'от ' : '') + amounts.map(n => money(Math.ceil((n / .7 - 900) / 1000) * 1000 + 900)).join('–');
      el.append(old);
    }
    const badge = document.createElement('span');
    badge.className = 'sale-badge';
    badge.textContent = '−30%';
    badge.setAttribute('aria-label', 'Скидка 30 процентов');
    const value = document.createElement('span');
    value.className = 'sale-current';
    value.textContent = text;
    el.append(badge, value);
    el.dataset.saleText = text;
  }
  let pending = false;
  const scan = () => { pending = false; document.querySelectorAll(selectors).forEach(decorate); };
  const observer = new MutationObserver(() => {
    if (!pending) { pending = true; requestAnimationFrame(scan); }
  });
  scan();
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });

  // Small, slow flakes; never intercept a click or obscure product details.
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let snow;
  function updateSnow() {
    snow?.remove();
    if (motion.matches) return;
    snow = document.createElement('div');
    snow.className = 'winter-snow';
    snow.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 22; i++) {
      const flake = document.createElement('i');
      flake.style.cssText = `--x:${(i * 43.7) % 100}%;--size:${2 + i % 3}px;--duration:${16 + i % 13}s;--delay:-${i * 2.3}s;--drift:${i % 2 ? 35 : -35}px`;
      snow.append(flake);
    }
    document.body.append(snow);
  }
  updateSnow();
  motion.addEventListener('change', updateSnow);
  document.addEventListener('visibilitychange', () => {
    if (snow) snow.style.animationPlayState = document.hidden ? 'paused' : 'running';
    snow?.querySelectorAll('i').forEach(f => f.style.animationPlayState = document.hidden ? 'paused' : 'running');
  });
})();
