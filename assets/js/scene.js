/* =========================================================
   Cena 3D — nuvem de partículas que se transforma com o scroll
   0: portal (hero) · 1: janela de site · 2: gráfico 3D (Power BI)
   3: rede de sistemas · 4: DNA + espiral de Fibonacci · 5: galáxia (contato)

   Cada <section data-scene="n" data-x="-1..1" data-dim="0..1" data-zoom="0..1">
   define forma, posição horizontal (quartos da tela), opacidade e mergulho da câmera.
   ========================================================= */
(() => {
/* Script comum (não-módulo): funciona tanto no servidor quanto abrindo o
   arquivo direto no navegador. O Three.js é carregado sob demanda. */
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
let THREE;

const canvas = document.getElementById('scene');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) {
    return false;
  }
}

/* ---------- Utilidades de geometria ---------- */
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
const rotX = ([x, y, z], a) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const rotZ = ([x, y, z], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];

function inSphere(r) {
  const u = Math.random(), v = Math.random();
  const th = u * Math.PI * 2, ph = Math.acos(2 * v - 1);
  const rr = r * Math.cbrt(Math.random());
  return [rr * Math.sin(ph) * Math.cos(th), rr * Math.sin(ph) * Math.sin(th), rr * Math.cos(ph)];
}

/** Distribui `count` pontos entre amostradores ponderados e embaralha. */
function fill(count, samplers) {
  const arr = new Float32Array(count * 3);
  const total = samplers.reduce((s, x) => s + x.w, 0);
  let idx = 0;
  samplers.forEach((s, k) => {
    const n = k === samplers.length - 1 ? count - idx : Math.round((count * s.w) / total);
    for (let j = 0; j < n && idx < count; j++, idx++) {
      const p = s.fn(j, n);
      arr[idx * 3] = p[0];
      arr[idx * 3 + 1] = p[1];
      arr[idx * 3 + 2] = p[2];
    }
  });
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    for (let c = 0; c < 3; c++) {
      const t = arr[i * 3 + c];
      arr[i * 3 + c] = arr[j * 3 + c];
      arr[j * 3 + c] = t;
    }
  }
  return arr;
}

function rect(x, y, w, h, z = 0, mode = 'fill') {
  return () => {
    if (mode === 'fill') return [x + rnd() * w, y + rnd() * h, z + gauss() * 0.015];
    let t = rnd() * 2 * (w + h);
    let px, py;
    if (t < w) { px = x + t; py = y; }
    else if ((t -= w) < h) { px = x + w; py = y + t; }
    else if ((t -= h) < w) { px = x + w - t; py = y + h; }
    else { t -= w; px = x; py = y + h - t; }
    return [px + gauss() * 0.012, py + gauss() * 0.012, z];
  };
}

/* ---------- Formas ---------- */
/** Portal: anel de luz, brilho interno, horizonte e degraus */
function shapePortal(N) {
  return fill(N, [
    {
      w: 0.4,
      fn: () => {
        const a = rnd(0, Math.PI * 2);
        const r = 1.9 + gauss() * 0.07;
        return [Math.cos(a) * r, Math.sin(a) * r, gauss() * 0.14];
      },
    },
    {
      w: 0.08,
      fn: () => {
        const a = rnd(0, Math.PI * 2);
        const r = 2.28 + gauss() * 0.012;
        return [Math.cos(a) * r, Math.sin(a) * r, -0.05];
      },
    },
    {
      w: 0.22,
      fn: () => {
        const r = Math.pow(rnd(), 0.7) * 1.75;
        const a = rnd(0, Math.PI * 2);
        return [Math.cos(a) * r, Math.sin(a) * r * 0.9 - 0.25, -0.7 - rnd() * 1.6];
      },
    },
    {
      w: 0.22,
      fn: () => {
        const z = 1.4 - Math.pow(rnd(), 1.4) * 5;
        return [rnd(-4.2, 4.2), -1.95 + gauss() * 0.01, z];
      },
    },
    {
      w: 0.08,
      fn: () => {
        const k = Math.floor(rnd() * 5);
        const hw = 0.95 - k * 0.1;
        return [rnd(-hw, hw), -1.95 + k * 0.1, 1.1 - k * 0.24 + gauss() * 0.01];
      },
    },
  ]);
}

function shapeBrowser(N) {
  const s = (w, fn) => ({ w, fn });
  const cards = [0, 1, 2].flatMap((i) => {
    const x = -2.0 + i * 1.42;
    return [s(0.05, rect(x, -1.35, 1.2, 0.72, 0.55, 'line')), s(0.012, rect(x + 0.12, -0.85, 0.7, 0.07, 0.55))];
  });
  return fill(N, [
    s(0.16, rect(-2.3, -1.5, 4.6, 3.0, 0, 'line')),
    s(0.05, rect(-2.3, 1.2, 4.6, 0.3, 0)),
    s(0.008, rect(-2.18, 1.31, 0.09, 0.09, 0.02)),
    s(0.008, rect(-2.03, 1.31, 0.09, 0.09, 0.02)),
    s(0.008, rect(-1.88, 1.31, 0.09, 0.09, 0.02)),
    s(0.02, rect(0.6, 1.32, 1.4, 0.06, 0.02)),
    s(0.07, rect(-2.0, 0.55, 2.0, 0.16, 0.15)),
    s(0.05, rect(-2.0, 0.28, 1.5, 0.16, 0.15)),
    s(0.02, rect(-2.0, 0.03, 1.7, 0.05, 0.1)),
    s(0.02, rect(-2.0, -0.09, 1.4, 0.05, 0.1)),
    s(0.04, rect(-2.0, -0.45, 0.75, 0.2, 0.3)),
    s(0.02, rect(-1.1, -0.45, 0.75, 0.2, 0.3, 'line')),
    s(0.17, rect(0.2, -0.45, 1.8, 1.4, 0.35)),
    s(0.04, rect(0.2, -0.45, 1.8, 1.4, 0.38, 'line')),
    ...cards,
  ]);
}

function shapeChart(N) {
  const base = -1.75;
  const bars = [];
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 3; j++) {
      const h = Math.max(0.35, 0.5 + i * 0.27 + Math.sin(i * 1.3 + j * 2.1) * 0.3 + (2 - j) * 0.15);
      bars.push({ cx: -1.8 + i * 0.6, cz: -0.6 + j * 0.6, h });
    }
  }
  const sumH = bars.reduce((a, b) => a + b.h, 0);
  const bw = 0.32;
  const barSamplers = bars.map((b) => ({
    w: (0.58 * b.h) / sumH,
    fn: () => {
      let x = b.cx + rnd(-bw / 2, bw / 2);
      let y = base + rnd() * b.h;
      let z = b.cz + rnd(-bw / 2, bw / 2);
      const f = Math.floor(rnd() * 3);
      if (f === 0) x = b.cx + (rnd() < 0.5 ? -bw / 2 : bw / 2);
      else if (f === 1) z = b.cz + (rnd() < 0.5 ? -bw / 2 : bw / 2);
      else y = base + (rnd() < 0.75 ? b.h : 0);
      return [x, y, z];
    },
  }));
  const trend = (x) => base + 2.2 + 0.2 * (x + 2.2) + 0.2 * Math.sin(x * 2.2);
  return fill(N, [
    ...barSamplers,
    {
      w: 0.14,
      fn: () => {
        if (rnd() < 0.5) return [-2.4 + Math.floor(rnd() * 9) * 0.6, base, rnd(-1.3, 1.3)];
        return [rnd(-2.4, 2.4), base, -1.3 + Math.floor(rnd() * 6) * 0.52];
      },
    },
    {
      w: 0.16,
      fn: () => {
        const x = rnd(-2.2, 2.2);
        return [x + gauss() * 0.01, trend(x) + gauss() * 0.025, gauss() * 0.025];
      },
    },
    {
      w: 0.06,
      fn: () => {
        const x = -2.2 + Math.floor(rnd() * 8) * (4.4 / 7);
        const p = inSphere(0.07);
        return [x + p[0], trend(x) + p[1], p[2]];
      },
    },
    { w: 0.04, fn: () => [-2.55 + gauss() * 0.01, base + rnd() * 3.4, -1.3] },
  ]);
}

function shapeNetwork(N) {
  const nodes = [{ p: [0, 0, 0], r: 0.34 }];
  for (let k = 0; k < 34; k++) {
    const d = inSphere(1);
    const len = Math.hypot(...d) || 1;
    const R = rnd(1.0, 2.6);
    nodes.push({ p: [(d[0] / len) * R, (d[1] / len) * R * 0.72, (d[2] / len) * R], r: rnd(0.06, 0.15) });
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const edges = new Set();
  nodes.forEach((n, i) => {
    if (i === 0) return;
    const near = nodes
      .map((m, j) => ({ j, d: dist(n.p, m.p) }))
      .filter((o) => o.j !== i && o.j !== 0)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2);
    near.forEach((o) => edges.add(i < o.j ? `${i}-${o.j}` : `${o.j}-${i}`));
    if (i % 5 === 0) edges.add(`0-${i}`);
  });
  const edgeList = [...edges].map((e) => e.split('-').map(Number));
  const totalLen = edgeList.reduce((s, [a, b]) => s + dist(nodes[a].p, nodes[b].p), 0);
  const totalR = nodes.reduce((s, n) => s + n.r, 0);

  return fill(N, [
    ...nodes.map((n) => ({
      w: (0.42 * n.r) / totalR,
      fn: () => {
        const q = inSphere(n.r);
        return [n.p[0] + q[0], n.p[1] + q[1], n.p[2] + q[2]];
      },
    })),
    ...edgeList.map(([a, b]) => ({
      w: (0.58 * dist(nodes[a].p, nodes[b].p)) / totalLen,
      fn: () => {
        const t = rnd();
        const A = nodes[a].p, B = nodes[b].p;
        return [A[0] + (B[0] - A[0]) * t + gauss() * 0.012, A[1] + (B[1] - A[1]) * t + gauss() * 0.012, A[2] + (B[2] - A[2]) * t + gauss() * 0.012];
      },
    })),
  ]);
}

/** DNA: dupla hélice com 34 pares de bases sobre a espiral áurea e os quadrados de Fibonacci */
function shapeDNA(N) {
  const H = 6.4, R = 0.85, TURNS = 3.4, RUNGS = 34, GROOVE = Math.PI * 0.8;
  const ang = (u) => u * TURNS * Math.PI * 2;
  const yAt = (u) => -H / 2 + u * H;

  const strand = (phase) => () => {
    const u = rnd();
    const a = ang(u) + phase;
    return [Math.cos(a) * R + gauss() * 0.03, yAt(u) + gauss() * 0.03, Math.sin(a) * R + gauss() * 0.03];
  };
  const rung = () => {
    const u = (Math.floor(rnd() * RUNGS) + 0.5) / RUNGS;
    const a1 = ang(u), a2 = a1 + GROOVE;
    let t = rnd();
    if (t > 0.46 && t < 0.54) t = rnd() < 0.5 ? 0.44 : 0.56; // pequeno espaço entre as bases
    const x = Math.cos(a1) * R + (Math.cos(a2) * R - Math.cos(a1) * R) * t;
    const z = Math.sin(a1) * R + (Math.sin(a2) * R - Math.sin(a1) * R) * t;
    return [x + gauss() * 0.012, yAt(u) + gauss() * 0.012, z + gauss() * 0.012];
  };
  const node = () => {
    const u = (Math.floor(rnd() * RUNGS) + 0.5) / RUNGS;
    const a = ang(u) + (rnd() < 0.5 ? 0 : GROOVE);
    const q = inSphere(0.08);
    return [Math.cos(a) * R + q[0], yAt(u) + q[1], Math.sin(a) * R + q[2]];
  };

  /* Ladrilhamento de Fibonacci (1,1,2,3,5,8,13) e arcos da espiral áurea */
  const fib = [1, 1, 2, 3, 5, 8, 13];
  const types = ['B', 'R', 'T', 'L', 'B', 'R', 'T'];
  let minX = 0, minY = 0, maxX = 1, maxY = 1;
  const sq = [{ x: 0, y: 0, s: 1, t: 'B' }];
  for (let i = 1; i < fib.length; i++) {
    const s = fib[i], t = types[i];
    let x, y;
    if (t === 'R') { x = maxX; y = minY; maxX += s; }
    else if (t === 'T') { x = minX; y = maxY; maxY += s; }
    else if (t === 'L') { x = minX - s; y = minY; minX -= s; }
    else { x = minX; y = minY - s; minY -= s; }
    sq.push({ x, y, s, t });
  }
  const k = (H * 0.86) / (maxY - minY);
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const Z = -1.3;
  const P = (x, y) => [(x - cx) * k, (y - cy) * k, Z];
  const pickSq = () => {
    let r = rnd() * sq.reduce((a, b) => a + b.s, 0);
    for (const q of sq) { if ((r -= q.s) <= 0) return q; }
    return sq[sq.length - 1];
  };
  const square = () => {
    const q = pickSq();
    const p = rect(q.x, q.y, q.s, q.s, 0, 'line')();
    const v = P(p[0], p[1]);
    return [v[0] + gauss() * 0.006, v[1] + gauss() * 0.006, Z];
  };
  const ARC = { R: [0, 1, -90], T: [0, 0, 0], L: [1, 0, 90], B: [1, 1, 180] };
  const arc = () => {
    const q = pickSq();
    const [ox, oy, a0] = ARC[q.t];
    const a = ((a0 + rnd() * 90) * Math.PI) / 180;
    const v = P(q.x + ox * q.s + Math.cos(a) * q.s, q.y + oy * q.s + Math.sin(a) * q.s);
    return [v[0] + gauss() * 0.018, v[1] + gauss() * 0.018, Z + gauss() * 0.02];
  };

  return fill(N, [
    { w: 0.17, fn: strand(0) },
    { w: 0.17, fn: strand(GROOVE) },
    { w: 0.22, fn: rung },
    { w: 0.08, fn: node },
    { w: 0.12, fn: square },
    { w: 0.24, fn: arc },
  ]);
}

function shapeGalaxy(N) {
  return fill(N, [
    {
      w: 1,
      fn: () => {
        const arms = 3;
        const arm = Math.floor(rnd() * arms);
        const r = Math.pow(rnd(), 0.75) * 3.1 + 0.12;
        const a = (arm * Math.PI * 2) / arms + r * 1.3 + gauss() * 0.4 * (1.15 - r / 3.6);
        const y = gauss() * 0.14 * (1.25 - r / 3.3);
        return [Math.cos(a) * r, y, Math.sin(a) * r];
      },
    },
  ]);
}

/* ---------- Shaders ---------- */
const vertexShader = /* glsl */ `
  uniform float uMorph;
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uMotion;
  uniform vec3 uC0; uniform vec3 uC0b; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;
  uniform vec3 uC4; uniform vec3 uC4b; uniform vec3 uC4c; uniform vec3 uC5;
  uniform float uDna;
  attribute vec3 p0; attribute vec3 p1; attribute vec3 p2; attribute vec3 p3; attribute vec3 p4; attribute vec3 p5;
  attribute float aRand;
  varying vec3 vColor;
  varying float vAlpha;

  vec3 rotY(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
  }

  void main() {
    float m = clamp(uMorph, 0.0, 5.0);
    float seg = floor(m);
    float f = m - seg;
    float d = aRand * 0.35;
    float ff = smoothstep(d, d + 0.65, f);

    vec3 a; vec3 b; vec3 ca; vec3 cb; float sa; float sb; float da = 0.0; float db = 0.0;
    // DNA: hélice azul, pares de bases azul-gelo, espiral de Fibonacci prata
    vec3 dnaCol = mix(uC4b, uC4, smoothstep(0.6, 0.82, length(p4.xz)));
    dnaCol = mix(dnaCol, uC4c, step(p4.z, -1.1));
    float dnaSpin = step(-1.1, p4.z);
    if (seg < 0.5)      { a = p0; b = p1; ca = mix(uC0, uC0b, smoothstep(-0.4, -1.0, p0.z)); cb = uC1; sa = 0.0; sb = 0.0; }
    else if (seg < 1.5) { a = p1; b = p2; ca = uC1; cb = uC2; sa = 0.0; sb = 0.0; }
    else if (seg < 2.5) { a = p2; b = p3; ca = uC2; cb = uC3; sa = 0.0; sb = 0.6; }
    else if (seg < 3.5) { a = p3; b = p4; ca = uC3; cb = dnaCol; sa = 0.6; sb = 0.0; db = dnaSpin; }
    else if (seg < 4.5) { a = p4; b = p5; ca = dnaCol; cb = uC5; sa = 0.0; sb = 0.5; da = dnaSpin; }
    else                { a = p5; b = p5; ca = uC5; cb = uC5; sa = 0.5; sb = 0.5; }

    float t = uTime * 0.12;
    a = rotY(a, t * sa + uDna * da);
    b = rotY(b, t * sb + uDna * db);

    vec3 pos = mix(a, b, ff);
    float bulge = sin(ff * 3.14159);
    pos += normalize(pos + vec3(0.0001)) * bulge * (0.5 + aRand * 0.9);

    float ph = aRand * 60.0;
    pos += uMotion * vec3(sin(uTime * 0.7 + ph), cos(uTime * 0.6 + ph * 0.7), sin(uTime * 0.5 + ph * 1.3)) * 0.035;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(uSize * (0.55 + aRand * 0.9) * uPixelRatio / -mv.z, 26.0 * uPixelRatio);

    vColor = mix(ca, cb, ff);
    vColor = mix(vColor, vec3(1.0), step(0.93, aRand) * 0.65);
    vAlpha = 0.45 + 0.55 * fract(aRand * 7.31);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor, a * vAlpha * uOpacity);
  }
`;

/* ---------- Inicialização ---------- */
function init() {
  const isSmall = window.matchMedia('(max-width: 860px)').matches;
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4;
  const COUNT = isSmall ? 5000 : lowPower ? 8000 : 13000;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  /* Partículas principais */
  const shapes = [shapePortal(COUNT), shapeBrowser(COUNT), shapeChart(COUNT), shapeNetwork(COUNT), shapeDNA(COUNT), shapeGalaxy(COUNT)];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(shapes[0], 3));
  shapes.forEach((arr, i) => geo.setAttribute('p' + i, new THREE.BufferAttribute(arr, 3)));
  const rands = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) rands[i] = Math.random();
  geo.setAttribute('aRand', new THREE.BufferAttribute(rands, 1));

  const uniforms = {
    uMorph: { value: 0 },
    uTime: { value: 0 },
    uSize: { value: isSmall ? 26 : 30 },
    uPixelRatio: { value: dpr },
    uMotion: { value: reduceMotion ? 0 : 1 },
    uOpacity: { value: 1 },
    uC0: { value: new THREE.Color('#7c9fe0') },
    uC0b: { value: new THREE.Color('#dfe7f7') },
    uC1: { value: new THREE.Color('#7c9fe0') },
    uC2: { value: new THREE.Color('#c7d4ee') },
    uC3: { value: new THREE.Color('#6385cb') },
    uC4: { value: new THREE.Color('#7c9fe0') },
    uC4b: { value: new THREE.Color('#c7d4ee') },
    uC4c: { value: new THREE.Color('#e2e2e2') },
    uC5: { value: new THREE.Color('#8fb0ea') },
    uDna: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  const group = new THREE.Group();
  group.add(points);
  scene.add(group);

  /* Poeira de fundo (profundidade) */
  const DUST = isSmall ? 400 : 900;
  const dustPos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    dustPos[i * 3] = rnd(-14, 14);
    dustPos[i * 3 + 1] = rnd(-34, 10);
    dustPos[i * 3 + 2] = rnd(-12, -2);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0x8fa3c8, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  scene.add(dust);

  /* Configuração de rotação por forma */
  const CONFIG = [
    { rx: 0.06, ry: 0.0, rz: 0.0, wob: 0.6, sc: 1.0 },
    { rx: -0.1, ry: -0.38, rz: 0.0, wob: 0.35, sc: 1.0 },
    { rx: 0.32, ry: 0.42, rz: 0.0, wob: 0.35, sc: 0.85 },
    { rx: 0.2, ry: 0.0, rz: 0.0, wob: 1.0, sc: 1.0 },
    { rx: 0.08, ry: -0.25, rz: -0.32, wob: 0.25, sc: 0.85 },
    { rx: 0.62, ry: 0.0, rz: 0.0, wob: 0.6, sc: 1.0 },
  ];
  const cfgAt = (m) => {
    const i = Math.min(Math.floor(m), 5);
    const j = Math.min(i + 1, 5);
    const t = m - i;
    const A = CONFIG[i], B = CONFIG[j];
    return { rx: A.rx + (B.rx - A.rx) * t, ry: A.ry + (B.ry - A.ry) * t, rz: A.rz + (B.rz - A.rz) * t, wob: A.wob + (B.wob - A.wob) * t, sc: A.sc + (B.sc - A.sc) * t };
  };

  /* Âncoras de scroll */
  let anchors = [];
  function measure() {
    anchors = [...document.querySelectorAll('[data-scene]')]
      .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          y: r.top + window.scrollY + r.height / 2,
          s: parseFloat(el.dataset.scene) || 0,
          x: parseFloat(el.dataset.x || '0'),
          dim: el.dataset.dim !== undefined ? parseFloat(el.dataset.dim) : 1,
          zoom: parseFloat(el.dataset.zoom || '0'),
        };
      })
      .sort((a, b) => a.y - b.y);
  }
  const smooth = (e0, e1, x) => {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  function target() {
    if (!anchors.length) return { s: 0, x: 0, dim: 1, zoom: 0 };
    const c = window.scrollY + window.innerHeight / 2;
    if (c <= anchors[0].y) return anchors[0];
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i], b = anchors[i + 1];
      if (c < b.y) {
        const t = smooth(0.2, 0.8, (c - a.y) / (b.y - a.y || 1));
        return { s: a.s + (b.s - a.s) * t, x: a.x + (b.x - a.x) * t, dim: a.dim + (b.dim - a.dim) * t, zoom: a.zoom + (b.zoom - a.zoom) * t };
      }
    }
    return anchors[anchors.length - 1];
  }

  /* Viewport */
  let visW = 1, visH = 1, small = isSmall;
  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    small = w <= 860;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    visW = visH * camera.aspect;
    measure();
  }
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('load', measure);
  if ('ResizeObserver' in window) new ResizeObserver(() => measure()).observe(document.body);

  /* Mouse (parallax) */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!reduceMotion) {
    window.addEventListener(
      'pointermove',
      (e) => {
        mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
      },
      { passive: true }
    );
  }

  /* Loop */
  const cur = { ...target() };
  const clock = new THREE.Clock();
  let first = true;

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;
    const tgt = target();
    const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 3.5);
    cur.s += (tgt.s - cur.s) * k;
    cur.x += (tgt.x - cur.x) * k;
    cur.dim += (tgt.dim - cur.dim) * k;
    cur.zoom += (tgt.zoom - cur.zoom) * k;
    mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 3));
    mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 3));

    uniforms.uMorph.value = cur.s;
    uniforms.uTime.value = reduceMotion ? 0 : time;
    uniforms.uOpacity.value = cur.dim * (small ? 0.75 : 1);

    const cfg = cfgAt(cur.s);
    const wob = reduceMotion ? 0 : cfg.wob;
    group.rotation.x = cfg.rx + mouse.y * 0.12 + Math.sin(time * 0.3) * 0.05 * wob;
    group.rotation.y = cfg.ry + mouse.x * 0.25 + Math.sin(time * 0.22) * 0.3 * wob;
    group.rotation.z = cfg.rz;
    /* A hélice gira com a rolagem: parece que percorremos a cadeia de DNA */
    uniforms.uDna.value = window.scrollY * 0.0022 + (reduceMotion ? 0 : time * 0.08);

    const scale = small ? Math.min(visW * 0.95, visH * 0.55) / 5 : Math.min(visW * 0.42, visH * 0.72) / 4.8;
    group.scale.setScalar(Math.max(0.45, Math.min(scale, 1.25)) * cfg.sc);
    group.position.x = small ? 0 : (cur.x * visW) / 4;
    group.position.y = 0;

    dust.rotation.y = time * 0.01;
    dust.position.y = Math.min(window.scrollY * 0.0012, 24);
    /* Mergulho no portal: a câmera avança conforme data-zoom */
    camera.position.z = 9 - 6.2 * cur.zoom;
    document.documentElement.style.setProperty('--portal', cur.zoom.toFixed(3));
    camera.position.x = mouse.x * 0.25;
    camera.position.y = -mouse.y * 0.15;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    if (first) {
      first = false;
      document.documentElement.classList.add('scene-ready');
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* ---------- Início ---------- */
if (canvas && hasWebGL()) {
  import(THREE_URL)
    .then((mod) => {
      THREE = mod;
      init();
    })
    .catch((err) => {
      document.documentElement.classList.add('no-webgl');
      console.warn('Cena 3D desativada:', err);
    });
} else {
  document.documentElement.classList.add('no-webgl');
}
})();
