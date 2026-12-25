// Builds the village from village.json: ground, lanes, houses, yards, trees, the gurdwara. No pictures are loaded; every texture is drawn here.
import * as T from './three.module.min.js';

// ---------- small helpers ----------
export const hash = (a, b = 0) => { let h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
const pick = (arr, r) => arr[Math.min(arr.length - 1, Math.floor(r * arr.length))];
const col = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

class Batch {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  // four corners in order around the face; n = the way it should look; c = one colour, or [bottom, top] for corners 0,1 / 2,3
  quad(a, b, c, d, n, uv, c0, c1 = c0) {
    const k = this.p.length / 3;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const flip = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0;
    this.p.push(...a, ...b, ...c, ...d);
    this.n.push(...n, ...n, ...n, ...n);
    this.u.push(...uv);
    this.c.push(...c0, ...c0, ...c1, ...c1);
    if (flip) this.i.push(k, k + 2, k + 1, k, k + 3, k + 2); else this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  box(x, y, z, w, h, d, ry, c, uvs = 1) {
    const s = Math.sin(ry), q = Math.cos(ry), P = (a, b, e) => [x + a * q + e * s, y + b, z - a * s + e * q], N = (a, b, e) => [a * q + e * s, b, -a * s + e * q];
    const W = w / 2, D = d / 2, dk = mul(c, .84);
    const f = (p1, p2, p3, p4, n, l, t, a, b) => this.quad(p1, p2, p3, p4, n, [0, 0, l * uvs, 0, l * uvs, t * uvs, 0, t * uvs], a, b);
    f(P(-W, 0, D), P(W, 0, D), P(W, h, D), P(-W, h, D), N(0, 0, 1), w, h, dk, c);
    f(P(W, 0, -D), P(-W, 0, -D), P(-W, h, -D), P(W, h, -D), N(0, 0, -1), w, h, dk, c);
    f(P(W, 0, D), P(W, 0, -D), P(W, h, -D), P(W, h, D), N(1, 0, 0), d, h, dk, c);
    f(P(-W, 0, -D), P(-W, 0, D), P(-W, h, D), P(-W, h, -D), N(-1, 0, 0), d, h, dk, c);
    f(P(-W, h, D), P(W, h, D), P(W, h, -D), P(-W, h, -D), [0, 1, 0], w, d, c, c);
  }
  // a turned shape: list of [radius, height]
  lathe(x, y, z, prof, seg, c, smooth = true) {
    for (let k = 0; k + 1 < prof.length; k++) {
      const [r0, h0] = prof[k], [r1, h1] = prof[k + 1], sl = Math.hypot(h1 - h0, r0 - r1) || 1, ny = (r0 - r1) / sl, nr = (h1 - h0) / sl;
      for (let s = 0; s < seg; s++) {
        const a = s / seg * 6.28319, b = (s + 1) / seg * 6.28319, m = (a + b) / 2;
        const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), i = this.n.length;
        this.quad([x + ca * r0, y + h0, z + sa * r0], [x + cb * r0, y + h0, z + sb * r0], [x + cb * r1, y + h1, z + sb * r1], [x + ca * r1, y + h1, z + sa * r1], [Math.cos(m) * nr, ny || 0.001, Math.sin(m) * nr], [0, 0, 1, 0, 1, 1, 0, 1], c);
        if (smooth) { const q = [ca, sa, cb, sb, cb, sb, ca, sa]; for (let j = 0; j < 4; j++) { this.n[i + j * 3] = q[j * 2] * nr; this.n[i + j * 3 + 1] = ny; this.n[i + j * 3 + 2] = q[j * 2 + 1] * nr; } }
      }
    }
  }
  poly(pts, y, c, uvk = .25) {     // flat polygon facing up; pts = [[x,z],...]
    const k = this.p.length / 3, v = pts.map(q => new T.Vector2(q[0], q[1]));
    for (const q of pts) { this.p.push(q[0], y, q[1]); this.n.push(0, 1, 0); this.u.push(q[0] * uvk, q[1] * uvk); this.c.push(...c); }
    for (const t of T.ShapeUtils.triangulateShape(v, [])) {
      const [a, b, e] = t.map(i => pts[i]), cr = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]);
      cr > 0 ? this.i.push(k + t[0], k + t[2], k + t[1]) : this.i.push(k + t[0], k + t[1], k + t[2]);
    }
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}

// ---------- drawn textures ----------
function canvas(w, h, draw, opt = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (opt.repeat !== false) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
const speck = (g, w, h, n, a, lo = 0, hi = 255, s = 2) => { for (let i = 0; i < n; i++) { const v = lo + Math.random() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v},${v},${a * Math.random()})`; g.fillRect(Math.random() * w, Math.random() * h, s * Math.random() + 1, s * Math.random() + 1); } };
function textures() {
  const plaster = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); speck(g, w, h, 5000, .07);
    for (let i = 0; i < 22; i++) { const x = Math.random() * w, l = 30 + Math.random() * 120, q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(90,78,60,.13)'); q.addColorStop(1, 'rgba(90,78,60,0)'); g.fillStyle = q; g.fillRect(x, 0, 2 + Math.random() * 9, l); }
    for (let i = 0; i < 18; i++) { const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 55, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(120,102,80,${Math.random() * .16})`); q.addColorStop(1, 'rgba(120,102,80,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  });
  const brick = canvas(512, 512, (g, w, h) => {
    g.fillStyle = '#a3957f'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 6; c++) { const v = Math.random(), pale = Math.random() > .86; g.fillStyle = pale ? `hsl(28,${20 + v * 12}%,${58 + v * 9}%)` : `hsl(${13 + v * 9},${25 + v * 13}%,${42 + Math.random() * 15}%)`; g.fillRect(c * 85.33 + (r % 2 ? 42.7 : 0) + 1.5, r * 32 + 2, 82, 28); }
    speck(g, w, h, 16000, .17, 0, 255, 3);
    for (let i = 0; i < 16; i++) { const x = Math.random() * w, y = Math.random() * h, r = 30 + Math.random() * 90, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${Math.random() > .5 ? '70,56,42' : '206,190,162'},.2)`); q.addColorStop(1, 'rgba(120,100,80,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  });
  const roof = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#efece4'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(90,80,66,.22)'; for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(80,72,58,${Math.random() * .12})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 10 + Math.random() * 40, 8 + Math.random() * 26, Math.random() * 3, 0, 7); g.fill(); }
    speck(g, w, h, 7000, .12);
  });
  const paver = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#8f867a'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) { const v = 128 + Math.random() * 46; g.fillStyle = `rgb(${v + 12},${v + 2},${v - 12})`; g.fillRect(c * 32 + (r % 2 ? 16 : 0) + 1, r * 16 + 1, 30, 14); }
    speck(g, w, h, 6000, .16);
    for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(120,98,70,${.05 + Math.random() * .14})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 12 + Math.random() * 40, 8 + Math.random() * 20, Math.random() * 3, 0, 7); g.fill(); }
  });
  const tar = canvas(256, 256, (g, w, h) => { g.fillStyle = '#6f6d69'; g.fillRect(0, 0, w, h); speck(g, w, h, 16000, .3); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(150,130,100,.13)'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 30, 14, Math.random() * 3, 0, 7); g.fill(); } });
  const noise = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 260; i++) { const x = Math.random() * w, y = Math.random() * h, r = (4 + Math.random() * 22) / (k + 1), v = Math.random() > .5 ? 255 : 0; for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) { if (x + dx < -r || x + dx > w + r || y + dy < -r || y + dy > h + r) continue; g.fillStyle = `rgba(${v},${v},${v},.05)`; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); } }
    speck(g, w, h, 12000, .25);
  }); noise.colorSpace = T.NoColorSpace;
  // doors, windows, gates: eight pictures in one sheet (4 x 2)
  const facade = canvas(1024, 512, g => {
    const cell = (i, f) => { g.save(); g.translate(i % 4 * 256, (i / 4 | 0) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); f(); g.restore(); };
    const steel = (base, dark, light) => { g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, 256, 256); g.fillStyle = dark; g.fillRect(12, 8, 232, 248); for (const x of [18, 131]) { g.fillStyle = base; g.fillRect(x, 14, 107, 242); g.strokeStyle = light; g.lineWidth = 4; g.strokeRect(x + 12, 28, 83, 92); g.strokeRect(x + 12, 136, 83, 104); g.beginPath(); g.moveTo(x + 53, 30); g.lineTo(x + 92, 74); g.lineTo(x + 53, 118); g.lineTo(x + 14, 74); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(x + 14, 138); g.lineTo(x + 92, 238); g.moveTo(x + 92, 138); g.lineTo(x + 14, 238); g.stroke(); } g.fillStyle = '#e8d9a0'; g.fillRect(118, 124, 8, 22); g.fillRect(133, 124, 8, 22); };
    const win = (frame, glass) => { g.fillStyle = '#cfc6b6'; g.fillRect(0, 0, 256, 256); g.fillStyle = frame; g.fillRect(14, 14, 228, 228); const q = g.createLinearGradient(0, 26, 0, 230); q.addColorStop(0, glass[0]); q.addColorStop(1, glass[1]); g.fillStyle = q; g.fillRect(28, 28, 94, 200); g.fillRect(134, 28, 94, 200); g.strokeStyle = 'rgba(235,235,230,.85)'; g.lineWidth = 4; for (let x = 42; x < 228; x += 18) { g.beginPath(); g.moveTo(x, 28); g.lineTo(x, 228); g.stroke(); } for (const y of [78, 128, 178]) { g.beginPath(); g.moveTo(28, y); g.lineTo(228, y); g.stroke(); } };
    cell(0, () => steel('#3f7f8c', '#22474f', '#9fd0d2'));
    cell(1, () => { g.fillStyle = '#cdbfa8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#4a2d19'; g.fillRect(14, 10, 228, 246); for (const x of [22, 132]) { g.fillStyle = '#7b4c2a'; g.fillRect(x, 18, 102, 238); for (const y of [30, 108, 184]) { g.fillStyle = '#5d371d'; g.fillRect(x + 14, y, 74, 60); g.fillStyle = '#8f5b34'; g.fillRect(x + 20, y + 6, 62, 48); } } });
    cell(2, () => win('#5b3a22', ['#25343a', '#4b6068']));
    cell(3, () => win('#2f6d63', ['#1f2f33', '#3b5258']));
    cell(4, () => steel('#8e3b2f', '#4e1e18', '#e2b07c'));
    cell(5, () => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d6b25a'; g.beginPath(); g.moveTo(40, 256); g.lineTo(40, 112); g.quadraticCurveTo(44, 60, 128, 20); g.quadraticCurveTo(212, 60, 216, 112); g.lineTo(216, 256); g.fill(); const q = g.createLinearGradient(0, 60, 0, 256); q.addColorStop(0, '#2b3b48'); q.addColorStop(1, '#6b8492'); g.fillStyle = q; g.beginPath(); g.moveTo(56, 256); g.lineTo(56, 116); g.quadraticCurveTo(60, 76, 128, 42); g.quadraticCurveTo(196, 76, 200, 116); g.lineTo(200, 256); g.fill(); g.strokeStyle = '#f3ead2'; g.lineWidth = 6; g.beginPath(); g.moveTo(128, 44); g.lineTo(128, 256); g.moveTo(56, 150); g.lineTo(200, 150); g.stroke(); });
    cell(6, () => { g.fillStyle = '#d8d0c0'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#5a5348'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(16 + x * 32, 16 + y * 32, 10, 0, 7); g.fill(); } });
    cell(7, () => { g.fillStyle = '#c8bfae'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#8b9296'; g.fillRect(8, 8, 240, 248); for (let y = 12; y < 256; y += 12) { g.fillStyle = '#aab1b4'; g.fillRect(8, y, 240, 5); g.fillStyle = '#6b7276'; g.fillRect(8, y + 5, 240, 2); } });
  }, { repeat: false });
  const leaf = (hue, thin) => canvas(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < (thin ? 620 : 860); i++) {
      const a = Math.random() * 6.283, r = Math.pow(Math.random(), .58) * 236, x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, l = 9 + Math.random() * 9;
      g.save(); g.translate(x, y); g.rotate(Math.random() * 6.283); g.fillStyle = `hsl(${hue + Math.random() * 22 - 12},${24 + Math.random() * 17}%,${24 + Math.random() * 25}%)`;
      g.beginPath(); g.ellipse(0, 0, l, thin ? 3 : 5.6, 0, 0, 7); g.fill(); g.restore();
    }
  }, { repeat: false });
  const tuft = canvas(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = 8 + Math.random() * 112, q = (Math.random() - .5) * 40; g.strokeStyle = `hsl(${78 + Math.random() * 24},${44 + Math.random() * 16}%,${30 + Math.random() * 24}%)`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x, 80, x + q, 128 - 50 - Math.random() * 74); g.stroke(); } }, { repeat: false });
  const marble = canvas(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#f7f3ea' : '#e4dccb'; g.fillRect(x * 64, y * 64, 64, 64); } g.strokeStyle = 'rgba(120,110,95,.35)'; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } speck(g, w, h, 2500, .06); });
  const sheet = canvas(128, 128, (g, w, h) => { for (let x = 0; x < w; x += 8) { const q = g.createLinearGradient(x, 0, x + 8, 0); q.addColorStop(0, '#dfe6ee'); q.addColorStop(.5, '#ffffff'); q.addColorStop(1, '#b9c4cf'); g.fillStyle = q; g.fillRect(x, 0, 8, h); } speck(g, w, h, 500, .08); });
  return { plaster, brick, roof, paver, tar, noise, facade, leaf: leaf(92, false), leaf2: leaf(84, true), tuft, marble, sheet };
}

// ---------- the village ----------
export async function buildWorld(D, scene, progress) {
  const [WX, WZ, GW, GH] = D.w, tx = textures(), pause = () => new Promise(r => setTimeout(r));
  const mats = {
    plaster: new T.MeshLambertMaterial({ map: tx.plaster, vertexColors: true }), brick: new T.MeshLambertMaterial({ map: tx.brick, vertexColors: true }),
    roof: new T.MeshLambertMaterial({ map: tx.roof, vertexColors: true }), facade: new T.MeshLambertMaterial({ map: tx.facade, vertexColors: true }),
    plain: new T.MeshLambertMaterial({ vertexColors: true }), paver: new T.MeshLambertMaterial({ map: tx.paver, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    tar: new T.MeshLambertMaterial({ map: tx.tar, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    marble: new T.MeshLambertMaterial({ map: tx.marble, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), sheet: new T.MeshLambertMaterial({ map: tx.sheet, vertexColors: true }),
    gold: new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x9a7a30 }),
  };
  const CH = 170, batches = new Map();
  const B = (m, x, z) => { const k = m + '|' + Math.floor(x / CH) + '|' + Math.floor(z / CH); let b = batches.get(k); if (!b) batches.set(k, b = new Batch()); return b; };

  // --- which half-metre squares are solid, and which house stands on them
  const S = 2, SW = GW * S, SH = GH * S, solid = new Uint8Array(SW * SH), house = new Uint16Array(SW * SH);
  const cx = x => Math.floor((x - WX) * S), cz = z => Math.floor((z - WZ) * S);
  const isSolid = (x, z) => { const a = cx(x), b = cz(z); return a < 2 || b < 2 || a >= SW - 2 || b >= SH - 2 || solid[b * SW + a] > 0; };
  const houseAt = (x, z) => { const a = cx(x), b = cz(z); return a < 0 || b < 0 || a >= SW || b >= SH ? 0 : house[b * SW + a]; };
  function fill(pts, id) {
    let z0 = 1e9, z1 = -1e9; for (const p of pts) { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    for (let r = Math.max(0, cz(z0)); r <= Math.min(SH - 1, cz(z1)); r++) {
      const z = WZ + (r + .5) / S, xs = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] > z) !== (b[1] > z)) xs.push(a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let c = Math.max(0, cx(xs[k])); c <= Math.min(SW - 1, cx(xs[k + 1])); c++) { solid[r * SW + c] = 1; if (id) house[r * SW + c] = id; }
    }
  }
  function strip(x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(l * 4)); for (let i = 0; i <= n; i++) { const a = cx(x0 + (x1 - x0) * i / n), b = cz(z0 + (z1 - z0) * i / n); if (a >= 0 && b >= 0 && a < SW && b < SH && !solid[b * SW + a]) solid[b * SW + a] = 2; } }
  const pairs = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
  const H = D.houses.map((h, i) => { const pts = pairs(h.p); let ar = 0; pts.forEach((p, k) => { const q = pts[(k + 1) % pts.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar < 0) pts.reverse(); fill(pts, i + 1); return { ...h, pts, area: Math.abs(ar / 2), id: i + 1, x: pts.reduce((s, p) => s + p[0], 0) / pts.length, z: pts.reduce((s, p) => s + p[1], 0) / pts.length }; });

  // --- ground: five kinds of land, painted from the class map
  progress(.15, 'Laying the fields'); await pause();
  const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = D.ground; });
  const kc = document.createElement('canvas'); kc.width = GW; kc.height = GH; const kg = kc.getContext('2d', { willReadFrequently: true }); kg.drawImage(im, 0, 0);
  const raw = kg.getImageData(0, 0, GW, GH), kind = new Uint8Array(GW * GH);
  const PAL = [[104, 128, 62], [126, 130, 76], [134, 100, 66], [188, 164, 108], [190, 164, 126]];
  for (let i = 0; i < kind.length; i++) {
    const k = kind[i] = Math.min(4, Math.round(raw.data[i * 4] / 50)), x = i % GW, z = i / GW | 0, p = PAL[k];
    // every field gets its own shade: patches of about 60 m
    const f = k < 4 ? (hash(Math.floor((x + z * .2) / 58), Math.floor((z - x * .2) / 66)) - .5) * 26 : 0, n = (Math.random() - .5) * 12;
    raw.data[i * 4] = p[0] + f + n; raw.data[i * 4 + 1] = p[1] + f * .8 + n; raw.data[i * 4 + 2] = p[2] + f * .3 + n;
  }
  kg.putImageData(raw, 0, 0);
  const gt = new T.CanvasTexture(kc); gt.colorSpace = T.SRGBColorSpace; gt.anisotropy = 8;
  const gm = new T.MeshLambertMaterial({ map: gt });
  gm.onBeforeCompile = s => {
    s.uniforms.nz = { value: tx.noise };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D nz;varying vec2 vW;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      float n1=texture2D(nz,vW*.31).r,n2=texture2D(nz,vW*.043).r,n3=texture2D(nz,vW*1.7).r;
      float green=smoothstep(.0,.06,diffuseColor.g-diffuseColor.r);
      float rows=.5+.5*sin((vW.x*.96+vW.y*.28)*7.);
      float n4=texture2D(nz,vW*.0121+.3).r;diffuseColor.rgb*=(.5+n1*.5+n3*.5)*(.55+n2*.9);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.84,.9,.74),smoothstep(.45,.62,n4)*(1.-green));
      diffuseColor.rgb*=mix(1.,.8+.3*rows,green*.7);`);
  };
  const ground = new T.Mesh(new T.PlaneGeometry(GW, GH).rotateX(-Math.PI / 2), gm); ground.position.set(WX + GW / 2, 0, WZ + GH / 2); ground.receiveShadow = true; scene.add(ground);
  const far = new T.Mesh(new T.CircleGeometry(3200, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: 0x7d8a4b })); far.position.y = -.6; scene.add(far);
  const kindAt = (x, z) => { const a = Math.floor(x - WX), b = Math.floor(z - WZ); return a < 0 || b < 0 || a >= GW || b >= GH ? 0 : kind[b * GW + a]; };

  for (const s of D.stops) { let best = null, d = 1e9; for (const r of D.roads) for (const p of pairs(r[2])) { const q = Math.hypot(p[0] - s.x, p[1] - s.z); if (q < d) { d = q; best = p; } } if (s.k === 'fields' && d > 12 && d < 260) D.roads.push([3.4, 0, [s.x + 26, s.z, s.x, s.z, ...best]]); }
  // --- lanes
  progress(.3, 'Paving the lanes'); await pause();
  for (const [w, main, flat] of D.roads) {
    const p = pairs(flat), mat = main ? 'tar' : 'paver', c = main ? [1, 1, 1] : col('#efe6d6');
    for (let i = 0; i + 1 < p.length; i++) {
      const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue;
      const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, n = Math.max(1, Math.round(l / 40));
      for (let k = 0; k < n; k++) {
        const x0 = a[0] + (b[0] - a[0]) * k / n, z0 = a[1] + (b[1] - a[1]) * k / n, x1 = a[0] + (b[0] - a[0]) * (k + 1) / n, z1 = a[1] + (b[1] - a[1]) * (k + 1) / n, q = B(mat, x0, z0), h = w / 2, s = l / n;
        q.quad([x0 - dz * h, .03, z0 + dx * h], [x1 - dz * h, .03, z1 + dx * h], [x1 + dz * h, .03, z1 - dx * h], [x0 + dz * h, .03, z0 - dx * h], [0, 1, 0], [0, 0, s / 3, 0, s / 3, w / 3, 0, w / 3], c);
        if (!main && w > 3.5) for (const e of [-1, 1]) { const o = e * (h - .1); q.quad([x0 - dz * (o - .1), .035, z0 + dx * (o - .1)], [x1 - dz * (o - .1), .035, z1 + dx * (o - .1)], [x1 - dz * (o + .1), .035, z1 + dx * (o + .1)], [x0 - dz * (o + .1), .035, z0 + dx * (o + .1)], [0, 1, 0], [0, 0, .1, 0, .1, .1, 0, .1], [.44, .42, .38]); }
      }
      const q = B(mat, b[0], b[1]), ring = []; for (let s = 0; s < 12; s++) ring.push([b[0] + Math.cos(s / 12 * 6.283) * w / 2, b[1] + Math.sin(s / 12 * 6.283) * w / 2]); q.poly(ring, .028, c, .33);
    }
  }
  // --- canal with its banks, and the bridge walls
  { const c = pairs(D.canal.flat()), water = new Batch(), W = 7;
    for (let i = 0; i + 1 < c.length; i++) {
      const [a, b] = [c[i], c[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (l > 4000 || Math.hypot(mx, mz) > 4200) continue;
      water.quad([a[0] - dz * W, .045, a[1] + dx * W], [b[0] - dz * W, .045, b[1] + dx * W], [b[0] + dz * W, .045, b[1] - dx * W], [a[0] + dz * W, .045, a[1] - dx * W], [0, 1, 0], [0, 0, l / 9, 0, l / 9, 1.6, 0, 1.6], col('#5d7a70'));
      for (const e of [-1, 1]) { const o = e * W, o2 = e * (W + 2.6), t = e * (W + 1); for (let k = 0, n = Math.ceil(l / 12); k < n; k++) { const f = k / n, g = (k + 1) / n, X0 = a[0] + (b[0] - a[0]) * f, Z0 = a[1] + (b[1] - a[1]) * f, X1 = a[0] + (b[0] - a[0]) * g, Z1 = a[1] + (b[1] - a[1]) * g; if (Math.hypot(X0, Z0) > 1200) continue; const near = D.roads.some(r => { const p = pairs(r[2]); return p.some((q, i) => i && segDist(p[i - 1], q, (X0 + X1) / 2 - dz * t, (Z0 + Z1) / 2 + dx * t) < r[0] / 2 + 6.2); }); if (near) continue; const P = (x, z, o, y) => [x - dz * o, y, z + dx * o], bk = col('#a58a62'); water.quad(P(X0, Z0, o, .02), P(X1, Z1, o, .02), P(X1, Z1, t, .75), P(X0, Z0, t, .75), [dz * e * .6, .8, -dx * e * .6], [0, 0, 1, 0, 1, 1, 0, 1], bk); water.quad(P(X0, Z0, t, .75), P(X1, Z1, t, .75), P(X1, Z1, o2, 0), P(X0, Z0, o2, 0), [-dz * e * .4, .9, dx * e * .4], [0, 0, 1, 0, 1, 1, 0, 1], mixc(bk, col('#76804a'), .5)); } }
    }
    const m = new T.Mesh(water.geo(), mats.plain); m.receiveShadow = true; scene.add(m);
    const st = D.stops.find(s => s.k === 'canal'), h = st.h * Math.PI / 180, fx = Math.sin(h), fz = -Math.cos(h), bx = st.x + fx * 13, bz = st.z + fz * 13;
    for (const e of [-1, 1]) { const x = bx - fz * 2.9 * e, z = bz + fx * 2.9 * e; B('brick', x, z).box(x, 0, z, 15, .85, .35, -Math.atan2(fz, fx), col('#e6d6c6'), .8); strip(x - fx * 7.5, z - fz * 7.5, x + fx * 7.5, z + fz * 7.5); }
  }
  function segDist(a, b, x, z) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); }

  // --- houses
  progress(.42, 'Raising the houses'); await pause();
  const PAINT = ['#f2e9d6', '#f5f1e8', '#ead9bd', '#e9c9b4', '#dfe7e6', '#c9dfe3', '#d6e4cb', '#f0dfa6', '#e8b99a', '#f3efe6', '#e4d3b2', '#d9d4ca'].map(col), TRIM = ['#8b3d30', '#3c6f78', '#7a5a38', '#b5813a', '#4d6b46', '#a8a094'].map(col);
  const ATL = i => { const u = i % 4 / 4 + .002, v = 1 - (i / 4 | 0) / 2 - .002, w = .246, h = .496; return [u, v - h, u + w, v - h, u + w, v, u, v]; };
  const FL = 3.25, tanks = [], dishes = [];
  function inset(pts, d) { const n = pts.length, o = []; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n]; let ax = b[0] - a[0], az = b[1] - a[1], bx = c[0] - b[0], bz = c[1] - b[1]; const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1; ax /= la; az /= la; bx /= lb; bz /= lb; const nx = -az - bz, nz = ax + bx, k = d / Math.max(.45, (nx * -az + nz * ax)); o.push([b[0] + nx * k, b[1] + nz * k]); } return o; }
  let count = 0;
  for (const h of H) {
    const r = hash(h.id, 1), r2 = hash(h.id, 2), r3 = hash(h.id, 3), bricky = r2 < .24 && !h.b, big = h.area > 45, W = B(bricky ? 'brick' : 'plaster', h.x, h.z), F = B('facade', h.x, h.z), PL = B('plain', h.x, h.z), R = B(h.b ? 'sheet' : 'roof', h.x, h.z);
    const paint = bricky ? mixc([1, 1, 1], col('#e9d3bd'), r3) : pick(PAINT, r), trim = pick(TRIM, r3), low = h.area < 20, y1 = h.b ? 3.1 : low ? 2.5 + r * .5 : h.s * FL + r3 * .35, par = h.b ? 0 : low ? .12 : .62 + r2 * .35, top = y1 + par; h.y = h.rim = top; h.roof = y1;
    const n = h.pts.length, ins = par > .2 ? inset(h.pts, .2) : null, uk = bricky ? .8 : .25;
    let run = 0;
    for (let i = 0; i < n; i++) {
      const a = h.pts[i], b = h.pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05) continue;
      const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, nx = dz, nz = -dx, u0 = run * uk, u1 = (run + l) * uk; run += l;
      const shade = mul(paint, .7), mid = 1.3;
      W.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], mid, b[1]], [a[0], mid, a[1]], [nx, 0, nz], [u0, 0, u1, 0, u1, mid * uk, u0, mid * uk], shade, paint);
      W.quad([a[0], mid, a[1]], [b[0], mid, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], [nx, 0, nz], [u0, mid * uk, u1, mid * uk, u1, top * uk, u0, top * uk], paint);
      if (ins) {
        const c = ins[i], d = ins[(i + 1) % n];
        W.quad([c[0], y1, c[1]], [d[0], y1, d[1]], [d[0], top, d[1]], [c[0], top, c[1]], [-nx, 0, -nz], [u0, 0, u1, 0, u1, par * uk, u0, par * uk], mul(paint, .74), mul(paint, .94));
        PL.quad([a[0], top, a[1]], [b[0], top, b[1]], [d[0], top, d[1]], [c[0], top, c[1]], [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], mixc(paint, trim, bricky ? .1 : .35));
      }
      // what faces open air gets doors and windows; what leans on a neighbour stays blind
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, open = !isSolid(mx + nx * 1.3, mz + nz * 1.3) && !isSolid(mx + nx * 2.2, mz + nz * 2.2);
      if (l < 2.2 || low && l < 2.4) continue;
      const put = (t, w, hh, y, cell, out = .035) => { const X = a[0] + dx * t + nx * out, Z = a[1] + dz * t + nz * out, k = w / 2; F.quad([X - dx * k, y, Z - dz * k], [X + dx * k, y, Z + dz * k], [X + dx * k, y + hh, Z + dz * k], [X - dx * k, y + hh, Z - dz * k], [nx, 0, nz], ATL(cell), [1, 1, 1]); };
      const shelf = (t, w, y, d = .5) => PL.box(a[0] + dx * t + nx * d / 2, y, a[1] + dz * t + nz * d / 2, w, .09, d, -Math.atan2(dz, dx), mixc(paint, trim, .25));
      const slots = Math.max(1, Math.floor(l / 2.9)), doorAt = open ? Math.floor(hash(h.id, i + 9) * slots) : -1;
      for (let s = 0; s < slots; s++) {
        const t = l * (s + .5) / slots, q = hash(h.id * 7 + i, s);
        if (open) {
          if (s === doorAt) { put(t, 1.15, 2.15, .08, bricky || q > .5 ? 1 : 0); if (!low) shelf(t, 1.7, 2.38); PL.box(a[0] + dx * t + nx * .25, 0, a[1] + dz * t + nz * .25, 1.4, .1, .5, -Math.atan2(dz, dx), col('#b8ab98')); }
          else if (!low && q > .22) { put(t, 1.15, 1.2, 1.05, q > .6 ? 2 : 3); shelf(t, 1.5, 2.38, .42); }
        }
        if (h.s === 2 && !isSolidTall(mx + nx * 1.4, mz + nz * 1.4, h)) { if (q > .15) { put(t, 1.2, 1.25, FL + 1.05, q > .55 ? 3 : 2); shelf(t, 1.6, FL + 2.42, .45); } }
      }
      if (h.s === 2 && l > 4.4 && open && r > .35) {     // a balcony with a jaali rail
        const X = mx + nx * .55, Z = mz + nz * .55, ry = -Math.atan2(dz, dx); PL.box(X, FL - .1, Z, l * .82, .14, 1.1, ry, mixc(paint, [1, 1, 1], .4));
        const k = l * .41; for (let q = 0; q < Math.floor(l * .82 / .9); q++) { const t = -k + .45 + q * (2 * k - .9) / Math.max(1, Math.floor(l * .82 / .9) - 1), Y = FL + .04, px = mx + dx * t + nx * 1.07, pz = mz + dz * t + nz * 1.07; F.quad([px - dx * .45, Y, pz - dz * .45], [px + dx * .45, Y, pz + dz * .45], [px + dx * .45, Y + .8, pz + dz * .45], [px - dx * .45, Y + .8, pz - dz * .45], [nx, 0, nz], ATL(6), mixc([1, 1, 1], paint, .5)); F.quad([px - dx * .45 - nx * .06, Y, pz - dz * .45 - nz * .06], [px + dx * .45 - nx * .06, Y, pz + dz * .45 - nz * .06], [px + dx * .45 - nx * .06, Y + .8, pz + dz * .45 - nz * .06], [px - dx * .45 - nx * .06, Y + .8, pz - dz * .45 - nz * .06], [-nx, 0, -nz], ATL(6), [.8, .8, .8]); }
        PL.box(mx + nx * 1.04, FL + .82, mz + nz * 1.04, l * .82, .09, .16, ry, trim);
      }
    }
    const tint = h.b ? col('#4f86c4') : mixc(col('#8f857a'), col('#f3ead9'), h.t / 9); R.poly(h.pts, h.b ? y1 : y1 + .01, tint, h.b ? .5 : .25);
    if (big && !h.b) {      // life on the roof: stair room, tank, dish
      const a = h.pts[0], b = h.pts[1], ry = -Math.atan2(b[1] - a[1], b[0] - a[0]), ox = h.x + (a[0] - h.x) * .52, oz = h.z + (a[1] - h.z) * .52;
      if (r > .3 && h.area > 60) { W.box(ox, y1, oz, 2.6, 2.3, 2.4, ry, paint, uk); PL.box(ox, y1 + 2.3, oz, 3, .12, 2.8, ry, mixc(paint, trim, .3)); h.y = y1 + 2.4; }
      const c = h.pts[Math.floor(n / 2)]; if (r2 > .3) tanks.push([h.x + (c[0] - h.x) * .55, y1, h.z + (c[1] - h.z) * .55, h.area > 95 && r3 > .86 ? 1 : 0, r]);
      if (r3 > .55) dishes.push([h.x + (c[0] - h.x) * .2, y1, h.z + (c[1] - h.z) * .7, r * 6]);
    }
    if (++count % 400 === 0) { progress(.42 + count / H.length * .2, 'Raising the houses'); await pause(); }
  }
  function isSolidTall(x, z, me) { const q = houseAt(x, z); return q && q !== me.id && D.houses[q - 1].s === 2; }

  // --- yard walls and gates
  progress(.64, 'Building the yards'); await pause();
  const SQ = D.stops.filter(s => s.k === 'square' || s.k === 'crossroads');
  for (const [x0, z0, x1, z1] of D.walls) {
    if (SQ.some(s => segDist([x0, z0], [x1, z1], s.x, s.z) < (s.k === 'square' ? 9 : 5))) continue;
    const l = Math.hypot(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, k = hash(Math.round(mx / 14), Math.round(mz / 14)), h = 1.7 + k * .65, b = k > .42, c = b ? mixc([1, .97, .93], col('#dcb79c'), k) : pick(PAINT, hash(Math.round(mx / 14), 5));
    B(b ? 'brick' : 'plaster', mx, mz).box(mx, 0, mz, l + .16, h, .22, -Math.atan2(z1 - z0, x1 - x0), c, b ? .8 : .25); strip(x0, z0, x1, z1);
  }
  for (const [x, z, a, o] of D.gates) {
    if (SQ.some(s => Math.hypot(s.x - x, s.z - z) < 10)) continue;
    const r = hash(o, 4), dx = Math.cos(a), dz = Math.sin(a), hh = H[o], sx = hh ? Math.sign((hh.x - x) * -dz + (hh.z - z) * dx) || 1 : 1, ix = -dz * sx, iz = dx * sx, q = pick(PAINT, r), P = B('plaster', x, z), F = B('facade', x, z);
    for (const e of [-1, 1]) {
      const px = x + dx * 1.5 * e, pz = z + dz * 1.5 * e; P.box(px, 0, pz, .42, 2.35, .42, -a, q, .25); B('plain', x, z).box(px, 2.35, pz, .54, .12, .54, -a, mixc(q, pick(TRIM, r), .5)); strip(px, pz, px, pz);
      const s = r > .22 ? .22 : .95, ex = px - dx * .2 * e, ez = pz - dz * .2 * e, lx = -dx * e * s + ix * (1 - s * .6), lz = -dz * e * s + iz * (1 - s * .6), L = 1.1 / Math.hypot(lx, lz), nx = -lz * L / 1.1, nz = lx * L / 1.1, u = ATL(r > .3 ? 4 : 0);
      for (const f of [1, -1]) F.quad([ex + nx * .02 * f, .1, ez + nz * .02 * f], [ex + lx * L + nx * .02 * f, .1, ez + lz * L + nz * .02 * f], [ex + lx * L + nx * .02 * f, 2.05, ez + lz * L + nz * .02 * f], [ex + nx * .02 * f, 2.05, ez + nz * .02 * f], [nx * f, 0, nz * f], [e > 0 ? u[0] + .127 : u[0] + .012, u[1], e > 0 ? u[0] + .238 : u[0] + .122, u[1], e > 0 ? u[0] + .238 : u[0] + .122, u[5], e > 0 ? u[0] + .127 : u[0] + .012, u[5]], [1, 1, 1]);
    }
  }

  // --- the gurdwara: hall, five domes, tower, forecourt, flag, blue-roofed langar hall
  progress(.72, 'The gurdwara'); await pause();
  const flags = gurdwara();
  function gurdwara() {
    const P = B('plaster', 0, 0), F = B('facade', 0, 0), PL = B('plain', 0, 0), G = B('gold', 0, 0), M = B('marble', 0, -30), w = col('#fbf8f0'), cream = col('#f1e3bf'), gold = col('#e0a92e'), X0 = -9.5, X1 = 9.5, Z0 = -17, Z1 = 15.5, HT = 7.6;
    M.quad([-13.6, .04, -57.6], [15.6, .04, -57.6], [15.6, .04, 18.6], [-13.6, .04, 18.6], [0, 1, 0], [0, 0, 7.3, 0, 7.3, 19, 0, 19], [1, 1, 1]);
    P.box(0, 0, -.75, 19, HT, 32.5, 0, w, .12); PL.box(0, 0, -.75, 20.2, .5, 33.7, 0, cream); PL.box(0, 3.75, -.75, 19.8, .22, 33.3, 0, cream); PL.box(0, HT, -.75, 20.4, .3, 33.9, 0, cream);
    fill([[X0 - .6, Z0 - .6], [X1 + .6, Z0 - .6], [X1 + .6, Z1 + .6], [X0 - .6, Z1 + .6]], 0);
    const face = (ax, az, bx, bz, nx, nz) => { const l = Math.hypot(bx - ax, bz - az), k = Math.round(l / 2.7), dx = (bx - ax) / l, dz = (bz - az) / l; for (let i = 0; i < k; i++) { const t = l * (i + .5) / k, x = ax + dx * t + nx * .04, z = az + dz * t + nz * .04; for (const [y, h] of [[.55, 2.9], [4.2, 2.8]]) { if (nz < 0 && Math.abs(x) < 2.2 && y < 1) continue; F.quad([x - dx * .85, y, z - dz * .85], [x + dx * .85, y, z + dz * .85], [x + dx * .85, y + h, z + dz * .85], [x - dx * .85, y + h, z - dz * .85], [nx, 0, nz], ATL(5), [1, 1, 1]); } } for (let i = 0; i <= l / 1.1; i++) { const t = Math.min(l, i * 1.1); P.lathe(ax + dx * t, HT + .3, az + dz * t, [[.3, 0], [.34, .45], [.2, .8], [.02, 1.05]], 6, w); } };
    face(X0, Z0, X1, Z0, 0, -1); face(X1, Z0, X1, Z1, 1, 0); face(X1, Z1, X0, Z1, 0, 1); face(X0, Z1, X0, Z0, -1, 0);
    // porch and main door
    PL.box(0, 0, Z0 - 2.4, 7.6, .34, 4.8, 0, cream); PL.box(0, 0, Z0 - 5.1, 6.4, .17, .7, 0, cream); for (const x of [-3.2, -1.25, 1.25, 3.2]) { P.lathe(x, .34, Z0 - 4.3, [[.34, 0], [.34, .3], [.22, .4], [.2, 3], [.36, 3.3], [.36, 3.45]], 10, w); } P.box(0, 3.75, Z0 - 2.3, 7.8, .5, 4.9, 0, w, .2); PL.box(0, 4.25, Z0 - 2.3, 8.3, .16, 5.4, 0, gold); F.quad([-1.7, .4, Z0 - .05], [1.7, .4, Z0 - .05], [1.7, 3.5, Z0 - .05], [-1.7, 3.5, Z0 - .05], [0, 0, -1], ATL(5), [1, 1, 1]);
    const dome = (x, y, z, r, tip, body = w) => { P.lathe(x, y, z, [[r * .98, 0], [r * .98, r * .35], [r * 1.08, r * .42]], 20, w); P.lathe(x, y + r * .42, z, [[r * .92, 0], [r * 1.12, r * .3], [r * 1.16, r * .55], [r * 1.05, r * .88], [r * .78, r * 1.2], [r * .42, r * 1.44], [r * .16, r * 1.58], [.05, r * 1.7]], 20, body); G.lathe(x, y + r * 2, z, [[r * .3, 0], [r * .34, r * .08], [r * .1, r * .16], [r * .17, r * .32], [r * .05, r * .42], [r * .09, r * .54], [.015, tip]], 10, gold); };
    P.box(0, HT + .3, 0, 9, 1.5, 9, 0, w, .15); PL.box(0, HT + 1.8, 0, 9.5, .2, 9.5, 0, cream); dome(0, HT + 2, 0, 3.7, 4);
    for (const x of [-7.8, 7.8]) for (const z of [-15.2, 13.7]) { for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; P.lathe(x + Math.cos(a) * 1, HT + .3, z + Math.sin(a) * 1, [[.13, 0], [.11, 1.7]], 6, w); } PL.lathe(x, HT + 2, z, [[1.5, 0], [1.5, .15], [1.1, .2]], 16, cream); dome(x, HT + 2.1, z, 1.12, 1.4); }
    // the tower seen above the wall in the real photo
    { const x = 5.6, z = 7; let y = HT; [[2.5, 4.4], [2.1, 4], [1.75, 3.6]].forEach(([r, h], i) => { P.lathe(x, y, z, [[r, 0], [r, h]], 8, i % 2 ? cream : w, false); for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * 6.283, R = r * .926, cxx = x + Math.cos(a) * R, czz = z + Math.sin(a) * R, tx2 = -Math.sin(a) * r * .24, tz2 = Math.cos(a) * r * .24; F.quad([cxx - tx2, y + .7, czz - tz2], [cxx + tx2, y + .7, czz + tz2], [cxx + tx2, y + h - .9, czz + tz2], [cxx - tx2, y + h - .9, czz - tz2], [Math.cos(a), 0, Math.sin(a)], ATL(5), [1, 1, 1]); } y += h; PL.lathe(x, y, z, [[r, -.35], [r + .55, 0], [r + .55, .16], [0, .18]], 8, i % 2 ? gold : cream, false); y += .16; }); dome(x, y, z, 1.5, 2, gold); }
    // low boundary wall on the lane side, open to the north and west
    for (const [a, b, c, d] of [[15.8, -40, 15.8, 18.8], [15.8, 18.8, -13.8, 18.8]]) { const l = Math.hypot(c - a, d - b), mx = (a + c) / 2, mz = (b + d) / 2; P.box(mx, 0, mz, l, 1.5, .3, -Math.atan2(d - b, c - a), w, .2); PL.box(mx, 1.5, mz, l + .2, .12, .46, -Math.atan2(d - b, c - a), gold); strip(a, b, c, d); }
    // planters along the forecourt
    for (let z = -52; z < -22; z += 6) for (const x of [-12.4, 14.2]) { PL.box(x, 0, z, 1.3, .5, 1.3, 0, cream); PL.lathe(x, .5, z, [[.4, 0], [.62, .2], [.7, .5], [.55, .85], [.25, 1.08], [.02, 1.14]], 14, col('#4e7a35')); }
    // Nishan Sahib
    const nx = -8.5, nz = -26; PL.lathe(nx, 0, nz, [[2, 0], [2, .4], [1.5, .4], [1.5, .8], [1, .8], [1, 1.2], [0, 1.2]], 16, w); PL.lathe(nx, 1.2, nz, [[.24, 0], [.2, 19.5]], 12, col('#ef8a17')); G.lathe(nx, 20.7, nz, [[.28, 0], [.34, .15], [.1, .3], [.2, .6], [.02, 1.6]], 10, gold); strip(nx - 1.2, nz, nx + 1.2, nz); strip(nx, nz - 1.2, nx, nz + 1.2);
    // langar hall: its real outline, under its real blue roof
    const L = pairs(D.langar), top = 5.4, SH2 = B('sheet', -32, -62); let ar = 0; L.forEach((p, k) => { const q = L[(k + 1) % L.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar < 0) L.reverse();
    SH2.poly(L, top, col('#2f5fae'), .4); L.forEach((a, i) => { const b = L[(i + 1) % L.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; SH2.quad([a[0], top - .7, a[1]], [b[0], top - .7, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], [dz, 0, -dx], [0, 0, l * .4, 0, l * .4, .3, 0, .3], col('#3a6cbc')); for (let t = .4; t < l; t += 5) PL.box(a[0] + dx * t - dz * .3, 0, a[1] + dz * t + dx * .3, .24, top - .6, .24, 0, col('#d9d9d4')); if (l > 14 && !(dz * 1 + -dx * 0 > .4 || dx < -.6 && false)) { const m = l / 2; P.box(a[0] + dx * m - dz * .3, 0, a[1] + dz * m + dx * .3, l - 1, 1.1, .2, -Math.atan2(dz, dx), w, .25); strip(a[0], a[1], b[0], b[1]); } });
    M.poly(inset(L, .4), .045, [1, 1, 1], .25);
    const fg = new T.PlaneGeometry(4.2, 2.2, 14, 1); fg.translate(2.1, 0, 0); const ps = fg.attributes.position; for (let i = 0; i < ps.count; i++) ps.setY(i, ps.getY(i) * (1 - ps.getX(i) / 4.25)); const flag = new T.Mesh(fg, new T.MeshLambertMaterial({ color: 0xf08a12, side: T.DoubleSide })); flag.position.set(nx, 18.9, nz); flag.castShadow = true; scene.add(flag);
    return { flag, base: ps.array.slice() };
  }

  for (const [k, b] of batches) { const m = new T.Mesh(b.geo(), mats[k.split('|')[0]]); m.castShadow = !/^(paver|tar|marble)/.test(k); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); b.p = b.n = b.u = b.c = b.i = null; }
  batches.clear();

  // --- yard things, tanks: one shape each, many copies
  progress(.84, 'Setting out the manjas'); await pause();
  const shape = f => { const b = new Batch(); f(b); return b.geo(); }, wood = col('#7a5030'), pale = col('#d8c7a2');
  const S_ = {
    manja: shape(b => { for (const x of [-.9, .9]) for (const z of [-.45, .45]) b.box(x, 0, z, .09, .5, .09, 0, wood); for (const z of [-.45, .45]) b.box(0, .38, z, 1.85, .07, .07, 0, wood); for (const x of [-.92, .92]) b.box(x, .38, 0, .07, .07, .95, 0, wood); for (let i = 0; i < 11; i++) b.box(-.78 + i * .156, .4, 0, .11, .035, .86, 0, i % 3 ? pale : col('#c25b3f')); }),
    pump: shape(b => { b.box(0, 0, 0, 1.3, .1, 1.3, 0, col('#b3aa9c')); b.lathe(0, .1, 0, [[.07, 0], [.07, .6], [.12, .62], [.12, 1.05], [.05, 1.12]], 8, col('#3e6f52')); b.box(.22, .78, 0, .34, .07, .07, 0, col('#3e6f52')); b.box(-.32, 1.02, 0, .7, .05, .05, 0, col('#3e6f52')); }),
    tulsi: shape(b => { b.box(0, 0, 0, .75, .55, .75, 0, col('#d98b62')); b.box(0, .55, 0, .6, .25, .6, 0, col('#f0e2c8')); b.lathe(0, .8, 0, [[.2, 0], [.34, .3], [.24, .62], [.04, .78]], 7, col('#547f38')); }),
    buffalo: shape(b => { const k = col('#4d4641'), d = col('#3b3632'); b.box(0, .62, 0, 1.55, .72, .62, 0, k); b.box(-.86, .8, 0, .34, .5, .5, 0, k); b.box(1.02, .86, 0, .62, .34, .34, 0, d); b.box(.72, .9, 0, .4, .4, .42, 0, k); for (const x of [-.62, .6]) for (const z of [-.2, .2]) b.box(x, 0, z, .15, .66, .15, 0, d); for (const z of [-.24, .24]) b.box(.95, 1.16, z, .1, .1, .26, 0, col('#8b8378')); b.box(-1.04, .5, 0, .06, .7, .06, 0, d); }),
    khurli: shape(b => { b.box(0, 0, 0, 2.6, .7, .7, 0, col('#c9b79c')); b.box(0, .7, 0, 2.3, .06, .45, 0, col('#7d8f45')); }),
    toori: shape(b => { b.lathe(0, 0, 0, [[1.7, 0], [1.85, .9], [1.6, 1.8], [.9, 2.8], [.1, 3.5]], 12, col('#c9a55b')); b.lathe(0, 3.4, 0, [[.16, 0], [.05, .5]], 6, col('#8c6e3a')); }),
    tractor: shape(b => { const r = col('#b8352a'), k = col('#24211f'); b.box(.55, .75, 0, 1.7, .62, .66, 0, r); b.box(-.55, .7, 0, .8, .55, .9, 0, r); b.box(-.62, 1.25, 0, .5, .1, .5, 0, k); b.box(-.9, 1.3, 0, .1, .4, .5, 0, k); b.box(.75, 1.37, .15, .07, .7, .07, 0, k); b.box(-.1, 1.2, 0, .06, .45, .06, 0, k); for (const z of [-.68, .68]) { b.box(-.62, 2.2, z, 0.01, .01, .01, 0, k); } const wh = (x, z, R, w) => { for (let s = 0; s < 14; s++) { const a = s / 14 * 6.283, c = (s + 1) / 14 * 6.283; b.quad([x + Math.cos(a) * R, R + Math.sin(a) * R, z - w], [x + Math.cos(c) * R, R + Math.sin(c) * R, z - w], [x + Math.cos(c) * R, R + Math.sin(c) * R, z + w], [x + Math.cos(a) * R, R + Math.sin(a) * R, z + w], [Math.cos(a), Math.sin(a), 0], [0, 0, 1, 0, 1, 1, 0, 1], k); for (const e of [-1, 1]) { b.quad([x, R, z + w * e], [x + Math.cos(a) * R, R + Math.sin(a) * R, z + w * e], [x + Math.cos(c) * R, R + Math.sin(c) * R, z + w * e], [x + Math.cos(c) * R, R + Math.sin(c) * R, z + w * e], [0, 0, e], [0, 0, 1, 0, 1, 1, 0, 1], k); b.quad([x, R, z + w * e * 1.04], [x + Math.cos(a) * R * .5, R + Math.sin(a) * R * .5, z + w * e * 1.04], [x + Math.cos(c) * R * .5, R + Math.sin(c) * R * .5, z + w * e * 1.04], [x + Math.cos(c) * R * .5, R + Math.sin(c) * R * .5, z + w * e * 1.04], [0, 0, e], [0, 0, 1, 0, 1, 1, 0, 1], col('#e2c04a')); } } }; for (const e of [-1, 1]) { wh(-.62, .66 * e, .74, .17); wh(1.15, .5 * e, .42, .1); } }),
    line: shape(b => { for (const x of [-1.7, 1.7]) b.box(x, 0, 0, .07, 1.9, .07, 0, wood); b.box(0, 1.84, 0, 3.4, .02, .02, 0, pale); ['#d8574b', '#f2ead8', '#3d7ea6', '#e6b13c', '#7a4c86'].forEach((c, i) => b.box(-1.3 + i * .64, 1.86 - (.75 + i % 2 * .3), 0, .5, .75 + i % 2 * .3, .03, 0, col(c))); }),
    matka: shape(b => { for (const [x, z, s] of [[0, 0, 1], [.5, .1, .85], [.2, .45, .7]]) b.lathe(x, 0, z, [[.12 * s, 0], [.27 * s, .18 * s], [.25 * s, .36 * s], [.1 * s, .46 * s], [.14 * s, .52 * s]], 9, col('#b8683f')); }),
    tank: shape(b => { b.lathe(0, 0, 0, [[.62, 0], [.62, .25], [.66, .3], [.62, .35], [.62, .7], [.66, .75], [.62, .8], [.6, 1.1], [.3, 1.3], [.28, 1.42], [0, 1.42]], 14, col('#2c2b2d')); }),
    ball: shape(b => { b.box(0, 0, 0, .9, 1.1, .9, 0, col('#d9cfbd')); const n = 9; for (let i = 0; i < n; i++) { const a = -1.571 + i / n * 3.1416, c = -1.571 + (i + 1) / n * 3.1416; b.lathe(0, 2.35, 0, [[Math.cos(a) * 1.3, Math.sin(a) * 1.3], [Math.cos(c) * 1.3, Math.sin(c) * 1.3]], 16, i % 3 === 1 ? col('#26262a') : col('#f4f2ec')); } }),
    dish: shape(b => { b.box(0, 0, 0, .06, .8, .06, 0, col('#777')); b.lathe(0, .85, 0, [[.05, 0], [.3, .06], [.45, .18]], 12, col('#c9ccd0')); b.lathe(0, .85, 0, [[.45, .18], [.3, .05], [.05, -.01]], 12, col('#8b8f94')); }),
  };
  const bulk = [], put = {}, add = (k, x, y, z, ry, s = 1) => (put[k] ||= []).push([x, y, z, ry, s]);
  const yardBy = new Map(), free = (x, z, r) => { for (let a = 0; a < 8; a++) if (isSolid(x + Math.cos(a * .785) * r, z + Math.sin(a * .785) * r)) return false; return !isSolid(x, z); };
  D.yards.forEach(([x, z, r, ar, o], i) => {
    const old = yardBy.get(o); if (!old || old[2] < r) yardBy.set(o, [x, z, r]);
    const q = k => hash(i + 1, k), A = q(0) * 6.283;
    const spots = [[x, z], [x + Math.cos(A) * r * .6, z + Math.sin(A) * r * .6], [x - Math.cos(A) * r * .6, z - Math.sin(A) * r * .6], [x + Math.cos(A + 1.6) * r * .62, z + Math.sin(A + 1.6) * r * .62], [x + Math.cos(A - 1.6) * r * .62, z + Math.sin(A - 1.6) * r * .62]];
    const take = (k, need, ry, s) => { const j = spots.findIndex((p, n) => (n || need < .7) && free(p[0], p[1], need)); if (j < 0) return; const p = spots.splice(j, 1)[0]; add(k, p[0], .02, p[1], ry ?? q(9) * 6.283, s); bulk.push([p[0], p[1], { toori: 1.5, tractor: .9, buffalo: .6, pump: .35, tulsi: .35, manja: .4 }[k] || 0]); return p; };
    if (ar > 170 && q(1) > .45) take('tractor', 1.5); if (ar > 110 && q(2) > .5) take('toori', 1.9, 0, .8 + q(7) * .4);
    if (ar > 60 && q(3) > .45) { const p = take('buffalo', 1.1, A); if (p) { const X = p[0] + Math.cos(A) * 1.9, Z = p[1] - Math.sin(A) * 1.9; if (free(X, Z, .7)) add('khurli', X, .02, Z, A + 1.57); } }
    if (q(4) > .3) take('manja', .8); if (q(5) > .55) take('pump', .6); if (q(6) > .55) take('tulsi', .5); if (r > 2.3 && q(8) > .5) take('line', 1.2); if (q(10) > .6) take('matka', .5);
  });
  for (const [x, z, r] of bulk) for (let a = 0; r && a < 6.28; a += .3) for (let q = r; q > 0; q -= .4) { const i = cz(z + Math.sin(a) * q) * SW + cx(x + Math.cos(a) * q); if (!solid[i]) solid[i] = 3; }
  tanks.forEach(([x, y, z, b, r]) => add(b ? 'ball' : 'tank', x, y, z, r * 6, 1)); dishes.forEach(([x, y, z, r]) => add('dish', x, y, z, r));
  const mt = new T.Matrix4(), qt = new T.Quaternion(), up = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3();
  const lods = [];
  function spread(list, geo, mat, cell, make, lite) { const g = new Map(); for (const t of list) { const k = Math.floor(t[0] / cell) + '|' + Math.floor(make.z(t) / cell); (g.get(k) || g.set(k, []).get(k)).push(t); } for (const l of g.values()) { const m = new T.InstancedMesh(geo, mat, l.length); l.forEach((t, i) => { make.set(t); m.setMatrixAt(i, mt); if (make.color) m.setColorAt(i, make.color(t)); }); m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
    if (lite) { const f = new T.InstancedMesh(lite, mat, l.length); f.instanceMatrix = m.instanceMatrix; f.instanceColor = m.instanceColor; f.boundingSphere = m.boundingSphere; f.matrixAutoUpdate = false; f.visible = false; scene.add(f); lods.push([m, f, m.boundingSphere.center.x, m.boundingSphere.center.z]); } } }
  const detail = (x, y, z) => { for (const [m, f, a, b] of lods) { const near = Math.hypot(a - x, b - z, y) < 215; m.visible = near; f.visible = !near; } };
  for (const k in put) spread(put[k], S_[k], mats.plain, 340, { z: t => t[2], set: ([x, y, z, r, s]) => mt.compose(v1.set(x, y, z), qt.setFromAxisAngle(up, r), v2.set(s, s, s)) });

  // --- electricity poles, red at the foot, with their wires
  { const grey = col('#a9a49a'), red = col('#b04333'), wire = [], pole = shape(b => { b.box(0, 0, 0, .27, .55, .27, 0, red); b.box(0, .55, 0, .24, 7, .24, 0, grey); b.box(0, 6.9, 0, 1.5, .09, .09, 0, col('#6b5b4c')); for (const x of [-.65, 0, .65]) b.lathe(x, x ? 6.99 : 7.55, 0, [[.05, 0], [.07, .1], [.02, .17]], 6, col('#7a4a35')); }),
      trafo = shape(b => { b.box(0, 3.3, 0, 1.5, .1, 1, 0, col('#6b5b4c')); b.box(0, 3.4, 0, 1.15, 1.25, .8, 0, col('#87907f')); for (let i = 0; i < 5; i++) b.box(-.45 + i * .22, 3.5, .47, .05, .95, .16, 0, col('#747d6d')); for (const x of [-.3, 0, .3]) b.lathe(x, 4.65, 0, [[.07, 0], [.09, .15], [.03, .32]], 6, col('#7a4a35')); });
    let n = 0;
    for (const [w, main, f] of D.roads) { const p = pairs(f); let next = 9, prev = null, side = hash(p[0][0], p[0][1]) > .5 ? 1 : -1;
      for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), dx = (p[i][0] - p[i - 1][0]) / l, dz = (p[i][1] - p[i - 1][1]) / l; let t = next;
        for (; t < l; t += 34) { const o = (w / 2 + .3) * side, x = p[i - 1][0] + dx * t - dz * o, z = p[i - 1][1] + dz * t + dx * o; if (Math.hypot(x, z) > 900 || solid[cz(z) * SW + cx(x)] === 1 || roadAt(x, z) === 2 || x > -14 && x < 16 && z > -60 && z < 20) { prev = null; continue; }
          const ry = -Math.atan2(dz, dx) + 1.571; add('pole', x, 0, z, ry); strip(x, z, x, z); if (++n % 11 === 4) add('trafo', x, 0, z, ry + 1.571);
          if (prev && Math.hypot(prev[0] - x, prev[1] - z) < 60) for (const [a, y] of [[-.65, 7.15], [0, 7.7], [.65, 7.15]]) for (let s = 0; s < 6; s++) for (const q of [s / 6, (s + 1) / 6]) wire.push(prev[0] + (x - prev[0]) * q - dz * a, y - 4 * q * (1 - q) * .8, prev[1] + (z - prev[1]) * q + dx * a);
          prev = [x, z]; }
        next = t - l; } }
    for (const [k, g] of [['pole', pole], ['trafo', trafo]]) spread(put[k] || [], g, mats.plain, 340, { z: t => t[2], set: ([x, y, z, r, s]) => mt.compose(v1.set(x, y, z), qt.setFromAxisAngle(up, r), v2.set(s, s, s)) });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(wire, 3)); scene.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x3b362f, transparent: true, opacity: .7 })));
    function roadAt() { return 0; } }

  // --- trees
  progress(.92, 'Planting the trees'); await pause();
  const crown = (n, rx, ry, cy, size) => { const b = new Batch(); for (let i = 0; i < n; i++) { const t = Math.acos(1 - 2 * (i + .5) / n), p = i * 2.39996, R = .72 + hash(i, 3) * .3, x = Math.sin(t) * Math.cos(p) * rx * R, y = cy + Math.cos(t) * ry * R, z = Math.sin(t) * Math.sin(p) * rx * R, a = hash(i, 5) * 6.283, tilt = (hash(i, 6) - .5) * 1.9, s = size * (.8 + hash(i, 7) * .45); const ux = Math.cos(a) * s, uz = Math.sin(a) * s, vx = -Math.sin(a) * Math.sin(tilt) * s, vy = Math.cos(tilt) * s, vz = Math.cos(a) * Math.sin(tilt) * s, N = new T.Vector3(x / rx, (y - cy) / ry + .35, z / rx).normalize(), sh = .62 + .38 * (y - cy + ry) / (2 * ry); b.quad([x - ux - vx, y - vy, z - uz - vz], [x + ux - vx, y - vy, z + uz - vz], [x + ux + vx, y + vy, z + uz + vz], [x - ux + vx, y + vy, z - uz + vz], [N.x, N.y, N.z], [0, 0, 1, 0, 1, 1, 0, 1], [sh, sh, sh]); } return b.geo(); };
  const leafM = m => { const q = new T.MeshLambertMaterial({ map: m, vertexColors: true, alphaTest: .42, side: T.DoubleSide }); q.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); }; return q; };
  const roundLite = crown(13, .8, .62, 1.72, .74), tallLite = crown(20, .34, 1.45, 2.5, .8), round = crown(40, 1, .78, 1.72, .47), tall = crown(24, .42, 1.6, 2.5, .4), trunk = shape(b => { b.lathe(0, 0, 0, [[.085, 0], [.06, .4], [.05, 1.3], [.02, 1.9]], 6, col('#6d5641')); for (let k = 0; k < 3; k++) { const a = k * 2.1; b.box(Math.cos(a) * .25, 1.02 + k * .1, Math.sin(a) * .25, .5, .05, .05, -a, col('#6d5641')); } }), trunkT = shape(b => b.lathe(0, 0, 0, [[.07, 0], [.05, 1.4], [.02, 3.4]], 6, col('#a39a86')));
  const lm = leafM(tx.leaf), lt = leafM(tx.leaf2), cc = new T.Color(), tset = t => { const s = t[2] * (t[3] ? 1.15 : 1.12); mt.compose(v1.set(t[0], 0, t[1]), qt.setFromAxisAngle(up, hash(t[0], t[1]) * 6.283), v2.set(s, s * (.9 + hash(t[1], t[0]) * .3), s)); }, tcol = t => { const h = hash(t[0] + 1, t[1]); return cc.setRGB(.82 + h * .4, .9 + h * .26, .74 + h * .3); };
  const Tn = D.trees.filter(t => !(t[0] > -66 && t[0] < 17 && t[1] > -88 && t[1] < 20)), A1 = Tn.filter(t => !t[3]), A2 = Tn.filter(t => t[3]);
  spread(A1, round, lm, 150, { z: t => t[1], set: tset, color: tcol }, roundLite); spread(A1, trunk, mats.plain, 380, { z: t => t[1], set: tset }); spread(A2, tall, lt, 150, { z: t => t[1], set: tset, color: tcol }, tallLite); spread(A2, trunkT, mats.plain, 380, { z: t => t[1], set: tset });

  // --- crops and grass that follow the walker
  const NT = 2600, tg = shape(b => { for (const a of [0, 1.05, 2.1]) { const x = Math.cos(a) * .5, z = Math.sin(a) * .5; b.quad([-x, 0, -z], [x, 0, z], [x, .8, z], [-x, .8, -z], [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], [.6, .6, .6], [1.1, 1.1, 1.1]); } });
  const tufts = new T.InstancedMesh(tg, leafM(tx.tuft), NT); tufts.receiveShadow = true; tufts.frustumCulled = false; tufts.count = 0; scene.add(tufts);
  const onRoad = new Uint8Array(GW * GH); for (const [w, , f] of D.roads) { const p = pairs(f); for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); for (let t = 0; t <= l; t += .7) for (let o = -w / 2 - .4; o <= w / 2 + .4; o += .7) { const X = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t / l - (p[i][1] - p[i - 1][1]) / l * o, Z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t / l + (p[i][0] - p[i - 1][0]) / l * o, a = Math.floor(X - WX), b = Math.floor(Z - WZ); if (a >= 0 && b >= 0 && a < GW && b < GH) onRoad[b * GW + a] = 1; } } }
  const roadAt = (x, z) => { const a = Math.floor(x - WX), b = Math.floor(z - WZ); return a >= 0 && b >= 0 && a < GW && b < GH && onRoad[b * GW + a] === 1; };
  const dry = new T.Color(3.1, 1.62, 1.7), fresh = new T.Color(1, 1, 1);
  function growTufts(x, z) {
    let n = 0; const st = .95, R = 26, x0 = Math.round((x - R) / st), z0 = Math.round((z - R) / st), e = Math.round(2 * R / st);
    for (let i = 0; i < e && n < NT; i++) for (let j = 0; j < e && n < NT; j++) { const a = (x0 + i) * st, b = (z0 + j) * st, h = hash(a, b), h2 = hash(b, a), X = a + h * .7, Z = b + h2 * .7, k = kindAt(X, Z); if (k > 1 && !(k === 3 && h > .5) && !(k === 4 && h > .95) && !(k === 2 && h > .9) || X > -67 && X < 17 && Z > -88 && Z < 21) continue; if (Math.hypot(X - x, Z - z) > R || roadAt(X, Z) || isSolid(X, Z)) continue; const s = k === 3 ? .2 + h2 * .2 : k > 1 ? .18 + h2 * .28 : k ? .4 + h * .45 : 1 + h * .3; tufts.setColorAt(n, k > 1 && h2 > .22 ? dry : fresh); mt.compose(v1.set(X, 0, Z), qt.setFromAxisAngle(up, h * 6), v2.set(s * 1.15, s, s * 1.15)); tufts.setMatrixAt(n++, mt); }
    tufts.count = n; tufts.instanceMatrix.needsUpdate = true; if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
  }

  // --- lanes as a map to walk by
  const nodes = [], idx = new Map(), node = p => { const k = p[0].toFixed(1) + ',' + p[1].toFixed(1); let i = idx.get(k); if (i === undefined) { i = nodes.length; idx.set(k, i); nodes.push({ x: p[0], z: p[1], to: [] }); } return i; };
  for (const [, , f] of D.roads) { const p = pairs(f); for (let i = 1; i < p.length; i++) { const a = node(p[i - 1]), b = node(p[i]), l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); nodes[a].to.push([b, l]); nodes[b].to.push([a, l]); } }
  const hit = (x, z) => isSolid(x, z) || isSolid(x + .34, z) || isSolid(x - .34, z) || isSolid(x, z + .34) || isSolid(x, z - .34);
  const clear = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t <= l; t += .25) if (hit(a[0] + (b[0] - a[0]) * t / (l || 1), a[1] + (b[1] - a[1]) * t / (l || 1))) return false; return true; };
  // the way on foot from any spot to the nearest lane, round houses and through gates; null when there is none
  function wayOut(x, z) {
    const N = 401, H2 = N >> 1, from = new Int32Array(N * N).fill(-2), Q = new Int32Array(N * N), at = i => [x + (i % N - H2) * .5, z + ((i / N | 0) - H2) * .5]; let h = 0, t = 0, end = -1; const s = H2 * N + H2; from[s] = -1; Q[t++] = s;
    while (h < t) { const i = Q[h++], [X, Z] = at(i); if (roadAt(X, Z)) { end = i; break; } const c = i % N, r = i / N | 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const C = c + u, R = r + v, j = R * N + C; if (C < 0 || R < 0 || C >= N || R >= N || from[j] !== -2) continue; const [A, B_] = at(j); if (hit(A, B_)) { from[j] = -3; continue; } from[j] = i; Q[t++] = j; } }
    if (end < 0) return null; const p = []; for (let i = end; i >= 0; i = from[i]) p.unshift(at(i));
    const o = [p[0]]; for (let i = 0; i < p.length - 1;) { let j = p.length - 1; while (j > i + 1 && !clear(p[i], p[j])) j = i + Math.max(1, (j - i) * .7 | 0); o.push(p[j]); i = j; } return o;
  }
  const segOf = (x, z) => { let b = null, d = 1e9; nodes.forEach((n, i) => { for (const [k] of n.to) if (k > i) { const m = nodes[k], dx = m.x - n.x, dz = m.z - n.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - n.x) * dx + (z - n.z) * dz) / l2)), X = n.x + dx * t, Z = n.z + dz * t, q = Math.hypot(X - x, Z - z); if (q < d) { d = q; b = [i, k, X, Z]; } } }); return b; };
  function route(x0, z0, x1, z1) {
    const A = wayOut(x0, z0), Z_ = wayOut(x1, z1); if (!A || !Z_) return null;
    const s = segOf(...A[A.length - 1]), t = segOf(...Z_[Z_.length - 1]), mid = [], D_ = nodes.map(() => 1e9), from = [], done = new Set();
    if (!(s[0] === t[0] && s[1] === t[1])) {
      for (const k of [s[0], s[1]]) D_[k] = Math.hypot(nodes[k].x - s[2], nodes[k].z - s[3]);
      for (;;) { let b = -1, d = 1e9; D_.forEach((v, i) => { if (v < d && !done.has(i)) { d = v; b = i; } }); if (b < 0) break; done.add(b); for (const [k, l] of nodes[b].to) if (d + l < D_[k]) { D_[k] = d + l; from[k] = b; } }
      const c = [t[0], t[1]].map(k => [D_[k] + Math.hypot(nodes[k].x - t[2], nodes[k].z - t[3]), k]).sort((a, b) => a[0] - b[0])[0]; if (c[0] > 1e8) return null; for (let k = c[1]; k !== undefined; k = from[k]) mid.unshift([nodes[k].x, nodes[k].z]);
    }
    return [...A, [s[2], s[3]], ...mid, [t[2], t[3]], ...Z_.reverse()];
  }
  function freeSpot(x, z) { if (!isSolid(x, z) && free(x, z, .4)) return [x, z]; for (let r = .6; r < 40; r += .6) for (let a = 0; a < 6.28; a += .5) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (free(X, Z, .4)) return [X, Z]; } return [x, z]; }
  progress(1, 'Ready');
  return { H, isSolid, houseAt, kindAt, roadAt, yardBy, route, freeSpot, growTufts, detail, bulk, tufts, flags, trees: Tn.length, sun: new T.Vector3(-.62, .6, -.5).normalize() };
}
