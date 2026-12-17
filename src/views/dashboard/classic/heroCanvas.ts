/* Animated hero canvas: gradient waves, data rings, a network of transaction nodes, wireframe packages and floating sales tokens.
   One requestAnimationFrame loop, DPR capped at 2, paused while off-screen or in a hidden tab, one static frame for reduced motion.
   Ported 1:1 from `createHeroCanvas` in the source script.js. */

const TAU = Math.PI * 2;
const RGB = { indigo: "99,102,241", violet: "139,92,246", cyan: "34,211,238", emerald: "16,185,129" };
const TOKENS = ["₹", "+", "↑", "$", "✓"];
const CUBE: [number, number, number][] = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
const EDGES: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
const KEYS = Object.keys(RGB) as (keyof typeof RGB)[];

interface Node { x: number; y: number; vx: number; vy: number }
interface Particle { x: number; y: number; vx: number; vy: number; size: number; token: string | null; rgb: string; alpha: number }
interface Cube { fx: number; fy: number; size: number; speed: number; phase: number; rgb: string }

function pick<T>(list: T[]): T {
  return list[(Math.random() * list.length) | 0];
}

export interface HeroCanvas {
  destroy: () => void;
}

export function createHeroCanvas(canvas: HTMLCanvasElement): HeroCanvas {
  const ctx = canvas.getContext("2d");
  const noop: HeroCanvas = { destroy: () => undefined };
  if (!ctx) return noop;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let w = 0;
  let h = 0;
  let unit = 1;
  let nodes: Node[] = [];
  let particles: Particle[] = [];
  let cubes: Cube[] = [];
  let time = 0;
  let last = 0;
  let raf = 0;
  let running = false;
  let inView = true;
  let resizeQueued = false;
  let resizeRaf = 0;

  function spawnParticle(fromBottom: boolean): Particle {
    const token = Math.random() < 0.35;
    return {
      x: Math.random() * w,
      y: fromBottom ? h + 12 : Math.random() * h,
      vx: (Math.random() - 0.5) * 0.15,
      vy: -(0.12 + Math.random() * 0.3),
      size: 1 + Math.random() * 1.8,
      token: token ? pick(TOKENS) : null,
      rgb: RGB[pick(KEYS)],
      alpha: 0.35 + Math.random() * 0.5,
    };
  }

  function seed() {
    const area = w * h;
    nodes = Array.from({ length: Math.min(60, Math.max(16, Math.round(area / 15000))) }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
    }));
    particles = Array.from({ length: Math.min(44, Math.max(12, Math.round(area / 28000))) }, () => spawnParticle(false));
    // positions are fractions of the canvas, so they stay put on resize
    cubes = [
      { fx: 0.8, fy: 0.3, size: 30, speed: 0.5, phase: 0, rgb: RGB.cyan },
      { fx: 0.93, fy: 0.68, size: 19, speed: -0.35, phase: 1.4, rgb: RGB.violet },
      { fx: 0.62, fy: 0.76, size: 14, speed: 0.7, phase: 2.6, rgb: RGB.indigo },
    ];
  }

  function drawWaves(c: CanvasRenderingContext2D) {
    const layers = [
      { y: 0.62, amp: 22, freq: 0.006, speed: 0.6, rgb: RGB.indigo, alpha: 0.26 },
      { y: 0.74, amp: 30, freq: 0.0042, speed: -0.45, rgb: RGB.violet, alpha: 0.2 },
      { y: 0.86, amp: 14, freq: 0.009, speed: 0.9, rgb: RGB.cyan, alpha: 0.15 },
    ];
    layers.forEach((L) => {
      const base = h * L.y;
      c.beginPath();
      for (let x = 0; x <= w + 8; x += 8) {
        const y = base + Math.sin(x * L.freq + time * L.speed) * L.amp + Math.sin(x * L.freq * 2.3 - time * L.speed * 1.6) * L.amp * 0.35;
        if (x === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.lineTo(w, h);
      c.lineTo(0, h);
      c.closePath();
      const g = c.createLinearGradient(0, base - L.amp, 0, h);
      g.addColorStop(0, `rgba(${L.rgb},${L.alpha})`);
      g.addColorStop(1, `rgba(${L.rgb},0)`);
      c.fillStyle = g;
      c.fill();
    });
  }

  function drawRings(c: CanvasRenderingContext2D) {
    const cx = w * 0.74;
    const cy = h * 0.46;
    const r = Math.min(w, h) * 0.26;
    c.save();
    c.lineCap = "round";
    c.lineWidth = 6;
    const rings: [number, string, number][] = [[1, RGB.cyan, 0.9], [0.78, RGB.indigo, -0.6], [0.58, RGB.violet, 0.4]];
    rings.forEach((ring, i) => {
      const rad = r * ring[0];
      const rgb = ring[1];
      const dir = ring[2];
      const progress = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(time * 0.6 + i * 1.3));
      const start = time * dir + i;
      c.strokeStyle = `rgba(${rgb},0.12)`;
      c.beginPath();
      c.arc(cx, cy, rad, 0, TAU);
      c.stroke();
      c.strokeStyle = `rgba(${rgb},0.85)`;
      c.shadowColor = `rgba(${rgb},0.8)`;
      c.shadowBlur = 14;
      c.beginPath();
      c.arc(cx, cy, rad, start, start + TAU * progress);
      c.stroke();
      c.shadowBlur = 0;
    });
    c.setLineDash([2, 10]);
    c.lineWidth = 1;
    c.strokeStyle = `rgba(${RGB.cyan},0.35)`;
    c.beginPath();
    c.arc(cx, cy, r * 1.22, time * 0.15, time * 0.15 + TAU);
    c.stroke();
    c.restore();
  }

  function updateNodes(dt: number) {
    nodes.forEach((n) => {
      n.x += n.vx * dt * 60;
      n.y += n.vy * dt * 60;
      if (n.x < -10) n.x = w + 10;
      else if (n.x > w + 10) n.x = -10;
      if (n.y < -10) n.y = h + 10;
      else if (n.y > h + 10) n.y = -10;
    });
  }

  function drawNetwork(c: CanvasRenderingContext2D) {
    const link = Math.max(90, Math.min(w, h) * 0.22);
    c.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < link) {
          c.strokeStyle = `rgba(${RGB.cyan},${(1 - d / link) * 0.22})`;
          c.beginPath();
          c.moveTo(a.x, a.y);
          c.lineTo(b.x, b.y);
          c.stroke();
        }
      }
    }
    c.fillStyle = `rgba(${RGB.cyan},0.8)`;
    nodes.forEach((n) => {
      c.beginPath();
      c.arc(n.x, n.y, 1.6, 0, TAU);
      c.fill();
    });
  }

  function drawCube(c: CanvasRenderingContext2D, cx: number, cy: number, s: number, ay: number, ax: number, rgb: string) {
    const sa = Math.sin(ay);
    const ca = Math.cos(ay);
    const sb = Math.sin(ax);
    const cb = Math.cos(ax);
    const pts = CUBE.map((v) => {
      const [x, y, z] = v;
      const x1 = x * ca + z * sa;
      const z1 = -x * sa + z * ca;
      const y1 = y * cb - z1 * sb;
      const z2 = y * sb + z1 * cb;
      const k = 4 / (4 + z2);
      return [cx + x1 * s * k, cy + y1 * s * k];
    });
    // front face fill
    c.beginPath();
    [4, 5, 6, 7].forEach((idx, n) => {
      if (n) c.lineTo(pts[idx][0], pts[idx][1]);
      else c.moveTo(pts[idx][0], pts[idx][1]);
    });
    c.closePath();
    c.fillStyle = `rgba(${rgb},0.12)`;
    c.fill();
    // wireframe
    c.strokeStyle = `rgba(${rgb},0.75)`;
    c.lineWidth = 1.2;
    c.beginPath();
    EDGES.forEach((e) => {
      c.moveTo(pts[e[0]][0], pts[e[0]][1]);
      c.lineTo(pts[e[1]][0], pts[e[1]][1]);
    });
    c.stroke();
  }

  function drawCubes(c: CanvasRenderingContext2D) {
    cubes.forEach((cb) => {
      const ay = time * cb.speed + cb.phase;
      const ax = Math.sin(time * 0.4 + cb.phase) * 0.6;
      const bob = Math.sin(time * 0.9 + cb.phase) * 6 * unit;
      drawCube(c, cb.fx * w, cb.fy * h + bob, cb.size * unit, ay, ax, cb.rgb);
    });
  }

  function updateParticles(dt: number) {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      if (p.y < -16) particles[i] = spawnParticle(true);
    }
  }

  function drawParticles(c: CanvasRenderingContext2D) {
    c.textAlign = "center";
    c.textBaseline = "middle";
    particles.forEach((p) => {
      c.fillStyle = `rgba(${p.rgb},${p.alpha})`;
      if (p.token) {
        c.font = '600 12px "Google Sans Flex", sans-serif';
        c.fillText(p.token, p.x, p.y);
      } else {
        c.beginPath();
        c.arc(p.x, p.y, p.size, 0, TAU);
        c.fill();
      }
    });
  }

  function draw() {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    drawWaves(ctx);
    drawRings(ctx);
    drawNetwork(ctx);
    drawCubes(ctx);
    drawParticles(ctx);
  }

  function frame(now: number) {
    raf = 0;
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    updateNodes(dt);
    updateParticles(dt);
    draw();
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running || motion.matches || !inView || document.hidden || !w) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function resize() {
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = rect.width;
    h = rect.height;
    unit = Math.max(0.7, Math.min(w, h) / 420);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
    if (!running) draw(); // one static frame while paused or reduced motion
    start();
  }

  const ro = new ResizeObserver(() => {
    if (resizeQueued) return;
    resizeQueued = true;
    resizeRaf = requestAnimationFrame(() => {
      resizeQueued = false;
      resize();
    });
  });
  ro.observe(canvas);

  const io = new IntersectionObserver((entries) => {
    inView = entries[0].isIntersecting;
    if (inView) start();
    else stop();
  });
  io.observe(canvas);

  const onVisibility = () => {
    if (document.hidden) stop();
    else start();
  };
  const onMotion = () => {
    stop();
    if (motion.matches) draw();
    else start();
  };
  document.addEventListener("visibilitychange", onVisibility);
  motion.addEventListener("change", onMotion);

  return {
    destroy() {
      stop();
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
