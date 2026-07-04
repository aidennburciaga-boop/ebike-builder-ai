/* ===== 3D & motion effects =====
 * Scroll-reveal, 3D tilt cards with cursor spotlight, parallax grid,
 * and the scroll progress bar. All disabled for reduced-motion users.
 */

(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Scroll progress + grid parallax (one rAF loop) ---------- */
  const progressBar = document.getElementById('scrollProgress');
  const grid = document.querySelector('.bg-grid');
  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      progressBar.style.width = max > 0 ? (scrollY / max) * 100 + '%' : '0%';
      if (!reduced) grid.style.transform = `translateY(${scrollY * -0.05}px)`;
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (reduced) return; // everything below is pure motion

  /* ---------- Scroll reveal (3D rise-in with per-section stagger) ---------- */
  const pending = new Set();

  function reveal(el) {
    el.classList.add('in-view');
    pending.delete(el);
    observer.unobserve(el);
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) reveal(entry.target);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  document.querySelectorAll('section, footer').forEach(section => {
    const targets = section.querySelectorAll(
      ':scope .section-head, :scope .panel, :scope .hero-tag, :scope .hero-title, ' +
      ':scope .hero-sub, :scope .hero-cta, :scope .hero-stat, :scope .budget-picker'
    );
    targets.forEach((el, i) => {
      el.classList.add('sr');
      el.style.transitionDelay = `${Math.min(i, 5) * 80}ms`;
      pending.add(el);
      observer.observe(el);
    });
  });

  // Fallback for environments where IntersectionObserver can't measure the
  // viewport (some embedded webviews report innerHeight of 0): reveal by
  // scroll position using element rects, which stay accurate.
  function manualReveal() {
    if (!pending.size) return;
    const viewH = Math.max(innerHeight, document.documentElement.clientHeight, 900);
    for (const el of [...pending]) {
      const rect = el.getBoundingClientRect();
      // Skip display:none elements (rect collapses to 0) until they render.
      if (rect.width === 0 && rect.height === 0) continue;
      if (rect.top < viewH * 0.94) reveal(el);
    }
  }
  addEventListener('scroll', () => requestAnimationFrame(manualReveal), { passive: true });
  const revealTimer = setInterval(() => {
    manualReveal();
    if (!pending.size) clearInterval(revealTimer);
  }, 900);
  manualReveal();

  // Re-check the moment the results container unhides so its panels
  // don't wait for the next interval tick.
  const results = document.getElementById('results');
  if (results) {
    // Plain timeout, not rAF — rAF is throttled in background tabs.
    new MutationObserver(() => setTimeout(manualReveal, 60))
      .observe(results, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- 3D tilt + cursor spotlight (delegated for dynamic cards) ---------- */
  let card = null;

  function resetTilt(el) {
    el.style.transform = '';
  }

  document.addEventListener('pointerover', e => {
    const t = e.target.closest('.tilt');
    if (t === card) return;
    if (card) resetTilt(card);
    card = t;
  });

  document.addEventListener('pointermove', e => {
    if (!card) return;
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    card.style.transform =
      `perspective(750px) rotateX(${((0.5 - py) * 7).toFixed(2)}deg) ` +
      `rotateY(${((px - 0.5) * 9).toFixed(2)}deg) translateY(-4px)`;
    card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  }, { passive: true });

  document.addEventListener('pointerout', e => {
    if (card && !card.contains(e.relatedTarget)) {
      resetTilt(card);
      card = null;
    }
  });
})();
