/**
 * Ambient Art Deco Gold-Leaf Shimmer, Micro-Sparkles & Sunburst Ray Canvas
 * Engineering guardrails:
 * - DPR capped at 1.5
 * - Fine-pointer parallax gated strictly behind (hover: hover) and (pointer: fine)
 * - Pauses requestAnimationFrame when offscreen or document.hidden
 * - Renders a crisp static frame under prefers-reduced-motion: reduce
 * - Reads colors exclusively from CSS tokens
 */

export function initSillageCanvas(canvasEl, containerEl) {
  if (!canvasEl || !containerEl) return;
  const ctx = canvasEl.getContext('2d');
  if (!ctx) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  let animId = null;
  let isVisible = true;
  let width = 0;
  let height = 0;

  let targetPx = 0;
  let targetPy = 0;
  let px = 0;
  let py = 0;

  const motes = Array.from({ length: 20 }, (_, idx) => ({
    xNorm: (idx * 0.149) % 1,
    yNorm: (idx * 0.271) % 1,
    radius: 34 + (idx % 4) * 20,
    speedY: 0.00014 + (idx % 4) * 0.00005,
    driftPhase: idx * 0.9,
    driftAmp: 12 + (idx % 3) * 8,
    tier: idx % 2
  }));

  const sparkles = Array.from({ length: 18 }, (_, idx) => ({
    xNorm: (idx * 0.193 + 0.07) % 1,
    yNorm: (idx * 0.317 + 0.11) % 1,
    size: 1.2 + (idx % 3) * 0.7,
    speedY: 0.00024 + (idx % 5) * 0.00006,
    phase: idx * 1.35,
    driftAmp: 8 + (idx % 4) * 5
  }));

  function readTokens() {
    const styles = getComputedStyle(document.documentElement);
    return {
      primary: styles.getPropertyValue('--mist-primary').trim() || 'rgba(155, 113, 40, 0.12)',
      secondary: styles.getPropertyValue('--mist-secondary').trim() || 'rgba(18, 60, 47, 0.06)',
      ray: styles.getPropertyValue('--deco-ray-stroke').trim() || 'rgba(155, 113, 40, 0.15)',
      gold: styles.getPropertyValue('--deco-gold-rule').trim() || 'rgba(194, 155, 77, 0.45)'
    };
  }

  function resize() {
    const rect = containerEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    canvasEl.width = Math.floor(width * dpr);
    canvasEl.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawFrame(timeMs) {
    ctx.clearRect(0, 0, width, height);
    const { primary, secondary, ray, gold } = readTokens();
    const t = timeMs * 0.0004;

    // Smooth fine-pointer parallax smoothing
    px += (targetPx - px) * 0.07;
    py += (targetPy - py) * 0.07;

    // Breathing Art Deco Sunburst geometric rays behind right bottle plinth
    const originX = width * 0.72 + px * 0.85;
    const originY = height * 0.92 + py * 0.65;
    ctx.strokeStyle = ray;
    ctx.lineWidth = 1;
    for (let i = -5; i <= 5; i++) {
      const sway = prefersReducedMotion.matches ? 0 : Math.sin(t * 0.75 + i * 0.22) * 0.022;
      const angle = -Math.PI / 2 + i * 0.13 + sway;
      const len = Math.max(width, height) * 0.85;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(originX + Math.cos(angle) * len, originY + Math.sin(angle) * len);
      ctx.stroke();
    }

    // Rising warm olfactory shimmer motes
    for (const m of motes) {
      const yProgress = (m.yNorm - t * m.speedY * 210) % 1.25;
      const y = (yProgress < -0.25 ? yProgress + 1.25 : yProgress) * height + py * 0.35;
      const x = m.xNorm * width + Math.sin(t + m.driftPhase) * m.driftAmp + px * 0.45;

      const grad = ctx.createRadialGradient(x, y, 0, x, y, m.radius);
      grad.addColorStop(0, m.tier === 0 ? primary : secondary);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, m.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine rising Art Deco gold-leaf sparkles
    ctx.fillStyle = gold;
    for (const s of sparkles) {
      const yProgress = (s.yNorm - t * s.speedY * 180) % 1.15;
      const y = (yProgress < -0.15 ? yProgress + 1.15 : yProgress) * height + py * 0.55;
      const x = s.xNorm * width + Math.sin(t * 1.3 + s.phase) * s.driftAmp + px * 0.75;
      const twinkle = prefersReducedMotion.matches ? 0.32 : 0.16 + 0.36 * (0.5 + 0.5 * Math.sin(t * 3.1 + s.phase));

      ctx.globalAlpha = twinkle;
      ctx.beginPath();
      ctx.arc(x, y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    if (!isVisible || document.hidden || prefersReducedMotion.matches) {
      animId = null;
      return;
    }
    drawFrame(now);
    animId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (prefersReducedMotion.matches) {
      drawFrame(1200);
      return;
    }
    if (!animId && isVisible && !document.hidden) {
      animId = requestAnimationFrame(tick);
    }
  }

  function stopLoop() {
    if (animId) {
      cancelAnimationFrame(animId);
      animId = null;
    }
  }

  if (finePointer.matches) {
    containerEl.addEventListener('pointermove', (event) => {
      if (prefersReducedMotion.matches) return;
      const rect = containerEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const normX = (event.clientX - rect.left) / rect.width - 0.5;
      const normY = (event.clientY - rect.top) / rect.height - 0.5;
      targetPx = Math.max(-18, Math.min(18, normX * -32));
      targetPy = Math.max(-14, Math.min(14, normY * -24));
    });

    containerEl.addEventListener('pointerleave', () => {
      targetPx = 0;
      targetPy = 0;
    });
  }

  resize();
  startLoop();

  const resizeObs = new ResizeObserver(() => {
    resize();
    if (prefersReducedMotion.matches) drawFrame(1200);
  });
  resizeObs.observe(containerEl);

  const visObs = new IntersectionObserver(
    (entries) => {
      isVisible = Boolean(entries[0]?.isIntersecting);
      if (isVisible) startLoop();
      else stopLoop();
    },
    { threshold: 0.05 }
  );
  visObs.observe(containerEl);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  prefersReducedMotion.addEventListener('change', () => {
    targetPx = 0;
    targetPy = 0;
    px = 0;
    py = 0;
    stopLoop();
    startLoop();
  });

  return {
    redrawTheme() {
      if (prefersReducedMotion.matches) drawFrame(1200);
      else drawFrame(performance.now());
    }
  };
}
