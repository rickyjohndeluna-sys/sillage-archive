/**
 * SILLAGE Kinetic Motion & Performance Controller
 * Implements:
 * - Debounce utility for high-frequency inputs (16-Point Perf Gate)
 * - Scroll progress hairline, active nav scroll-spy & hero depth parallax
 * - Sunburst divider IntersectionObserver line-draw
 * - Fine-pointer 3D tilt/sheen & subtle magnetic CTAs (gated behind hover/fine pointer)
 * - Frequency-of-Use aware stagger & meter sweeps (instant on rapid search/filter)
 */

const REDUCED_MOTION_QUERY = window.matchMedia('(prefers-reduced-motion: reduce)');
const FINE_POINTER_QUERY = window.matchMedia('(hover: hover) and (pointer: fine)');
const activeNumberFrames = new WeakMap();

export function isReducedMotion() {
  return REDUCED_MOTION_QUERY.matches;
}

/**
 * Debounces rapid input events cleanly without losing trailing keystrokes.
 */
export function debounce(fn, waitMs = 150) {
  let timerId = null;
  return (...args) => {
    if (timerId !== null) window.clearTimeout(timerId);
    timerId = window.setTimeout(() => {
      timerId = null;
      fn(...args);
    }, waitMs);
  };
}

/**
 * Updates header scroll progress hairline and active section nav link.
 */
export function initScrollChoreography() {
  const progressBar = document.getElementById('scroll-progress-bar');
  const backToTopBtn = document.getElementById('back-to-top-btn');
  const navLinks = [...document.querySelectorAll('.header-nav .nav-link[href^="#"]')];
  const sectionIds = navLinks.map((a) => a.getAttribute('href').slice(1));
  let scheduled = false;

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: isReducedMotion() ? 'auto' : 'smooth'
      });
    });
  }

  function sync() {
    scheduled = false;
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));

    if (progressBar) {
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    if (backToTopBtn) {
      backToTopBtn.dataset.visible = String(window.scrollY > 520);
    }

    let activeId = '';
    const marker = window.innerHeight * 0.34;
    for (const id of sectionIds) {
      const sec = document.getElementById(id);
      if (!sec) continue;
      if (sec.getBoundingClientRect().top <= marker) {
        activeId = id;
      }
    }

    for (const link of navLinks) {
      const matches = link.getAttribute('href') === `#${activeId}`;
      link.classList.toggle('is-active', matches);
    }
  }

  function requestSync() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(sync);
  }

  sync();
  window.addEventListener('scroll', requestSync, { passive: true });
  window.addEventListener('resize', requestSync, { passive: true });
}

/**
 * Subtle vertical scroll depth on the Hero Dual-Bottle Stage on desktop viewports.
 */
export function initHeroScrollParallax() {
  const stage = document.querySelector('.hero-visual-stage');
  if (!stage || isReducedMotion()) return;

  let rafPending = false;
  function updateParallax() {
    rafPending = false;
    if (isReducedMotion() || window.innerWidth <= 768) {
      stage.style.removeProperty('--hero-parallax');
      return;
    }
    const offset = Math.max(-14, Math.min(0, -(window.scrollY * 0.035)));
    stage.style.setProperty('--hero-parallax', `${offset.toFixed(2)}px`);
  }

  window.addEventListener(
    'scroll',
    () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(updateParallax);
    },
    { passive: true }
  );
  updateParallax();
}

/**
 * Reveals Art Deco sunburst wing lines and center diamond when scrolled into view.
 */
export function initDecoDividers() {
  const dividers = [...document.querySelectorAll('[data-deco-divider]')];
  if (dividers.length === 0) return;

  if (isReducedMotion() || !('IntersectionObserver' in window)) {
    dividers.forEach((el) => el.classList.add('is-drawn'));
    return;
  }

  const obs = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-drawn');
          obs.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.2 }
  );

  dividers.forEach((el) => obs.observe(el));
}

/**
 * Event-delegated fine-pointer 3D tilt + satin sheen on cards and hero stage.
 * Strictly skipped on touch devices or prefers-reduced-motion: reduce.
 */
export function initPointerTilt() {
  if (!FINE_POINTER_QUERY.matches || isReducedMotion()) return;

  const TILT_SELECTOR = '.hero-visual-stage, .maison-card, .concordance-card';
  let activeEl = null;
  let pendingCoords = null;
  let rafId = null;

  function resetCard(el) {
    if (!el) return;
    el.style.removeProperty('--rx');
    el.style.removeProperty('--ry');
    el.style.removeProperty('--mx');
    el.style.removeProperty('--my');
    el.classList.remove('is-tilting');
  }

  function applyTilt() {
    rafId = null;
    if (!pendingCoords || isReducedMotion()) return;
    const { el, clientX, clientY } = pendingCoords;
    pendingCoords = null;

    if (!el.isConnected) {
      activeEl = null;
      return;
    }

    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const maxTilt = el.classList.contains('hero-visual-stage') ? 2.4 : 3.2;

    const ry = ((px - 0.5) * 2 * maxTilt).toFixed(2);
    const rx = (-(py - 0.5) * 2 * maxTilt).toFixed(2);

    el.classList.add('is-tilting');
    el.style.setProperty('--rx', `${rx}deg`);
    el.style.setProperty('--ry', `${ry}deg`);
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  }

  document.addEventListener(
    'pointermove',
    (event) => {
      if (isReducedMotion()) return;
      const targetCard = event.target instanceof Element ? event.target.closest(TILT_SELECTOR) : null;
      if (targetCard !== activeEl) {
        resetCard(activeEl);
        activeEl = targetCard;
      }
      if (!targetCard) return;

      pendingCoords = {
        el: targetCard,
        clientX: event.clientX,
        clientY: event.clientY
      };
      if (rafId === null) {
        rafId = window.requestAnimationFrame(applyTilt);
      }
    },
    { passive: true }
  );

  document.addEventListener('pointerout', (event) => {
    if (!activeEl) return;
    if (!event.relatedTarget || !(event.relatedTarget instanceof Node) || !activeEl.contains(event.relatedTarget)) {
      resetCard(activeEl);
      activeEl = null;
    }
  });
}

/**
 * Fine-pointer subtle magnetic pull (capped +/-5px) on Hero CTA controls.
 */
export function initMagneticButtons() {
  if (!FINE_POINTER_QUERY.matches || isReducedMotion()) return;

  let activeBtn = null;
  let pending = null;
  let rafId = null;

  function resetBtn(btn) {
    if (!btn) return;
    btn.style.removeProperty('--mag-x');
    btn.style.removeProperty('--mag-y');
  }

  function applyMagnet() {
    rafId = null;
    if (!pending || isReducedMotion()) return;
    const { btn, clientX, clientY } = pending;
    pending = null;
    if (!btn.isConnected) {
      activeBtn = null;
      return;
    }
    const rect = btn.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (clientX - rect.left) / rect.width - 0.5;
    const ny = (clientY - rect.top) / rect.height - 0.5;
    const mx = Math.max(-5, Math.min(5, nx * 10)).toFixed(2);
    const my = Math.max(-4, Math.min(4, ny * 8)).toFixed(2);
    btn.style.setProperty('--mag-x', `${mx}px`);
    btn.style.setProperty('--mag-y', `${my}px`);
  }

  document.addEventListener(
    'pointermove',
    (event) => {
      if (isReducedMotion()) return;
      const btn = event.target instanceof Element ? event.target.closest('.btn-magnetic') : null;
      if (btn !== activeBtn) {
        resetBtn(activeBtn);
        activeBtn = btn;
      }
      if (!btn) return;
      pending = { btn, clientX: event.clientX, clientY: event.clientY };
      if (rafId === null) {
        rafId = window.requestAnimationFrame(applyMagnet);
      }
    },
    { passive: true }
  );

  document.addEventListener('pointerout', (event) => {
    if (!activeBtn) return;
    if (!event.relatedTarget || !(event.relatedTarget instanceof Node) || !activeBtn.contains(event.relatedTarget)) {
      resetBtn(activeBtn);
      activeBtn = null;
    }
  });
}

/**
 * Smooth cubic ease-out number tween for closeness gauges & hero score badge.
 */
export function animateNumber(el, toValue, { suffix = '%', duration = 460 } = {}) {
  if (!el) return;
  const prevFrame = activeNumberFrames.get(el);
  if (prevFrame) window.cancelAnimationFrame(prevFrame);

  const parsedTarget = Math.round(Number(toValue) || 0);
  const parsedStart = Number.isFinite(Number(el.dataset.numVal))
    ? Number(el.dataset.numVal)
    : Number.parseInt(el.textContent, 10) || parsedTarget;

  el.dataset.numVal = String(parsedTarget);

  if (isReducedMotion() || parsedStart === parsedTarget) {
    el.textContent = `${parsedTarget}${suffix}`;
    return;
  }

  const startTime = performance.now();
  function step(now) {
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const current = Math.round(parsedStart + (parsedTarget - parsedStart) * eased);
    el.textContent = `${current}${suffix}`;
    if (t < 1) {
      activeNumberFrames.set(el, window.requestAnimationFrame(step));
    } else {
      el.textContent = `${parsedTarget}${suffix}`;
      activeNumberFrames.delete(el);
    }
  }

  activeNumberFrames.set(el, window.requestAnimationFrame(step));
}

/**
 * Stamps staggered reveal indices on newly rendered cards and sweeps meter bars.
 * Honors Frequency of Use: passes instant=true on rapid typing/filter changes.
 */
export function triggerStaggerEntrance(rootEl, selector, { instant = false } = {}) {
  if (!rootEl) return;
  const cards = rootEl.querySelectorAll(selector);
  const reduced = isReducedMotion() || instant;

  cards.forEach((card, idx) => {
    if (!reduced && idx < 16) {
      card.style.setProperty('--stagger', String(idx));
      card.classList.add('stagger-enter');
    } else {
      card.classList.remove('stagger-enter');
    }
  });

  const meters = rootEl.querySelectorAll('.meter-fill[data-target-scale]');
  if (meters.length === 0) return;

  if (reduced) {
    meters.forEach((bar) => {
      bar.style.transform = `scaleX(${bar.dataset.targetScale})`;
    });
    return;
  }

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      meters.forEach((bar) => {
        bar.style.transform = `scaleX(${bar.dataset.targetScale})`;
      });
    });
  });
}
