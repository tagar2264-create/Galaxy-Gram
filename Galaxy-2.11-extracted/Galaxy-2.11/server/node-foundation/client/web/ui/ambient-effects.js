let canvas = null;
let context = null;
let frame = 0;
let particles = [];
let effectType = 'none';
let width = 0;
let height = 0;
let dpr = 1;
let resizeBound = false;

function resize() {
  if (!canvas || !context) return;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  particles = Array.from({ length: Math.min(64, Math.max(24, Math.round(width / 18))) }, () => makeParticle(true));
}

function makeParticle(initial = false) {
  return {
    x: Math.random() * Math.max(1, width),
    y: initial ? Math.random() * Math.max(1, height) : -24,
    size: effectType === 'hearts' ? 9 + Math.random() * 10 : 1.2 + Math.random() * 2.8,
    speed: effectType === 'hearts' ? 0.45 + Math.random() * 0.85 : 0.55 + Math.random() * 1.15,
    drift: (Math.random() - 0.5) * 0.7,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.28 + Math.random() * 0.48
  };
}

function draw() {
  if (!context || effectType === 'none') return;
  context.clearRect(0, 0, width, height);
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  particles.forEach((particle) => {
    particle.phase += 0.012;
    particle.y += reduced ? 0 : particle.speed;
    particle.x += reduced ? 0 : particle.drift + Math.sin(particle.phase) * 0.35;
    if (particle.y > height + 28 || particle.x < -30 || particle.x > width + 30) Object.assign(particle, makeParticle(false));
    context.globalAlpha = particle.alpha;
    if (effectType === 'hearts') {
      context.font = `${particle.size}px system-ui, sans-serif`;
      context.fillStyle = '#ff78ad';
      context.fillText('♥', particle.x, particle.y);
    } else {
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fillStyle = '#e9e4ff';
      context.fill();
    }
  });
  context.globalAlpha = 1;
  frame = window.requestAnimationFrame(draw);
}

export function setAmbientEffect(type = 'none') {
  effectType = ['snow', 'hearts'].includes(type) ? type : 'none';
  if (frame) window.cancelAnimationFrame(frame);
  frame = 0;
  if (effectType === 'none') {
    canvas?.remove();
    canvas = null;
    context = null;
    particles = [];
    return;
  }
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'galaxy-ambient-effect';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    context = canvas.getContext('2d', { alpha: true });
    if (!resizeBound) { window.addEventListener('resize', resize, { passive: true }); resizeBound = true; }
  }
  resize();
  draw();
}
