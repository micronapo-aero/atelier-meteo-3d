// Nuages : génération à partir des fronts du scénario, rendu Cesium et une animation propre à chaque genre.
import { D2R, W, rng, dest, brgTo, wind, MODELS } from './atmo.js';
const C = window.Cesium;

export const TYPES = {
  CB: { n: 'Cumulonimbus', anim: 'tours qui bouillonnent vers le haut, éclairs et averse', alt: 'FL020 → FL400' },
  CU: { n: 'Cumulus', anim: 'bourgeonnent (gonflent et dégonflent)', alt: 'FL020 → FL080' },
  NS: { n: 'Nimbostratus', anim: 'masse grise qui dérive avec une pluie continue', alt: 'FL010 → FL180' },
  AS: { n: 'Altostratus', anim: 'voile qui glisse lentement en scintillant', alt: 'FL080 → FL200' },
  CI: { n: 'Cirrus / cirrostratus', anim: 'filaments étirés qui filent avec le jet', alt: 'FL250 → FL370' },
  ST: { n: 'Stratus', anim: 'nappe basse qui « respire » comme un brouillard', alt: 'sol → FL020' },
  SC: { n: 'Stratocumulus', anim: 'rouleaux qui ondulent en vague', alt: 'FL020 → FL050' },
};

// Sprites dessinés une fois : légers pour le GPU d'un téléphone (pas de rendu volumique par pixel).
function sprite(kind, seed) {
  const c = document.createElement('canvas'); c.width = 256; c.height = kind === 'streak' ? 256 : 192; const x = c.getContext('2d'), r = rng(seed), W = c.width, Hh = c.height;
  if (kind === 'streak') {
    for (let i = 0; i < 10; i++) { const px = W / 2 + (r() - .5) * 70; const g = x.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.3 + r() * .2, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.strokeStyle = g; x.lineWidth = 3 + r() * 6; x.beginPath(); x.moveTo(px, 6); x.bezierCurveTo(px + (r() - .5) * 50, 80, px + (r() - .5) * 50, 170, px + (r() - .5) * 30, Hh - 6); x.stroke(); }
    return c;
  }
  const flat = kind === 'sheet', anvil = kind === 'anvil', n = flat ? 22 : anvil ? 18 : 26;
  const blobs = [];
  for (let i = 0; i < n; i++) {
    const u = r(), bx = W * (.14 + .72 * u), spread = flat || anvil ? .5 : Math.sin(Math.PI * u);
    const rad = (flat ? 22 : anvil ? 26 : 26 + 30 * spread) * (.7 + .5 * r());
    const by = flat ? Hh * (.5 + (r() - .5) * .18) : anvil ? Hh * (.42 + (r() - .5) * .14) : Hh * .72 - spread * Hh * .38 * r() - rad * .2;
    blobs.push([bx, by, rad]);
  }
  blobs.sort((a, b) => b[1] - a[1]);
  for (const [bx, by, rad] of blobs) { // chaque boule : ombre bleutée en bas, blanc lumineux en haut
    const g = x.createRadialGradient(bx - rad * .25, by - rad * .35, rad * .1, bx, by, rad);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.6, 'rgba(244,247,251,.95)'); g.addColorStop(.85, 'rgba(206,216,229,.75)'); g.addColorStop(1, 'rgba(206,216,229,0)');
    x.fillStyle = g; x.beginPath(); x.arc(bx, by, rad, 0, 7); x.fill();
  }
  if (!flat && !anvil) { x.globalCompositeOperation = 'destination-out'; const g = x.createLinearGradient(0, Hh * .74, 0, Hh); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.35, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, Hh * .74, W, Hh); } // base plate
  return c;
}
// En data URL : Cesium partage alors une seule copie de chaque image dans son atlas de textures.
const U = c => c.toDataURL('image/png');
const TEX = { cu: [1, 2, 3].map(k => U(sprite('cu', k * 17))), sheet: [U(sprite('sheet', 5)), U(sprite('sheet', 9))], anvil: U(sprite('anvil', 7)), streak: U(sprite('streak', 3)) };
export const MOBILE = matchMedia('(pointer: coarse)').matches || innerWidth < 760;

export class Clouds {
  constructor(scene) {
    this.scene = scene;
    this.flat = scene.primitives.add(new C.BillboardCollection());
    this.rain = scene.primitives.add(new C.PolylineCollection());
    this.bolts = scene.primitives.add(new C.PolylineCollection());
    this.items = []; this.drops = []; this.cells = []; this.EX = 30; this.band = [0, 14]; this.only = null; this.show = true;
    this.rainMat = C.Material.fromType('Color', { color: new C.Color(.62, .75, 1, .55) });
    this.boltMat = C.Material.fromType('Color', { color: new C.Color(1, .97, .7, 1) });
  }
  clear() { this.flat.removeAll(); this.rain.removeAll(); this.bolts.removeAll(); this.items = []; this.drops = []; this.cells = []; }

  build() {
    this.clear(); if (!this.show) return;
    const r = rng(11 + W.t * 7 + Object.keys(MODELS).indexOf(W.model) * 101), L = [];
    const keepP = MOBILE ? .45 : 1, add = (lat, lon, z, sz, sh, type, extra = {}) => { if (keepP < 1 && !extra.cell && r() > keepP) return; L.push({ lat, lon, z, sz, sh, type, ph: r() * 6.28, ...extra }); };
    const col = (lat, lon, b, tp, sz, type, dz, extra = {}) => { for (let z = b; z <= tp; z += dz) add(lat, lon, z, sz * (1 + .15 * r()), .62 + .38 * (z - b) / (tp - b + .1), type, { base: b, top: tp, ...extra }); };
    for (const st of W.ST) {
      const fr = Object.fromEntries(st.fronts.map(f => [f.type, f]));
      const w = fr.warm; // front chaud : Ns puis As puis Ci au-dessus de la surface frontale (pente 1/150)
      w.pts.forEach((p, i) => {
        const nb = brgTo(w.pts[Math.max(0, i - 1)], w.pts[Math.min(w.pts.length - 1, i + 1)]) - 90 * w.side;
        for (let d = 20; d < 900; d += 45 + r() * 30) {
          const q = dest(p[0], p[1], nb + (r() - .5) * 20, d + r() * 30), hs = d / 150;
          if (d < 280) { if (r() < .7) { col(q[0], q[1], Math.max(.5, hs * .6), 5 + r(), 140, 'NS', 1.4); if (r() < .5) this.drops.push({ lat: q[0], lon: q[1], z: Math.max(.5, hs * .6), ph: r() }); } }
          else if (d < 560) { if (r() < .5) col(q[0], q[1], Math.max(2.5, hs), 5.6 + r() * .8, 150, 'AS', 1.3); }
          else if (r() < .5) add(q[0], q[1], 8 + r() * 2.5, 180, .98, 'CI');
        }
      });
      const c = fr.cold; // front froid : ligne de Cb côté chaud, Cu derrière
      c.pts.forEach((p, i) => {
        const b = brgTo(c.pts[Math.max(0, i - 1)], c.pts[Math.min(c.pts.length - 1, i + 1)]), nb = b - 90 * c.side;
        if (i % 2 === 0 && r() < .85) {
          const q = dest(p[0], p[1], nb, 15 + r() * 30), top = 8.5 + r() * 3.2, id = this.cells.length;
          this.cells.push({ lat: q[0], lon: q[1], base: .6, top, next: 2 + r() * 8, flash: 0 });
          col(q[0], q[1], .6 + r() * .4, top, 48, 'CB', .55, { cell: id });
          for (let k = 0; k < 5; k++) { const qa = dest(q[0], q[1], nb + (r() - .5) * 90, 20 + r() * 70); add(qa[0], qa[1], top - .3 + r() * .4, 85, .97, 'CB', { cell: id, anvil: { b: nb, d0: 20 + r() * 70 }, base: top, top }); }
          for (let k = 0; k < 3; k++) this.drops.push({ lat: q[0] + (r() - .5) * .3, lon: q[1] + (r() - .5) * .3, z: .6, ph: r(), heavy: 1 });
        }
        for (let k = 0; k < 2; k++) if (r() < .6) { const q = dest(p[0], p[1], b + 90 * c.side, 150 + r() * 550); col(q[0], q[1], .9, 1.8 + r() * 2, 42, 'CU', .6); }
      });
      for (let k = 0; k < 160; k++) { const q = dest(st.lat, st.lon, r() * 360, 80 + r() * 650); col(q[0], q[1], .6 + r() * .6, 3 + r() * 3.5, 130, 'NS', 1.5); } // enroulement autour du minimum
      for (let k = 0; k < 70; k++) { const q = dest(st.T[0], st.T[1], (st.s.sh > 0 ? 150 : 30) + (r() - .5) * 70, 150 + r() * 700); add(q[0], q[1], .3 + r() * .5, 140, .78, 'ST'); } // secteur chaud
    }
    for (let k = 0; k < 220; k++) { const lon = -180 + r() * 360, lat = 5 + 3 * Math.sin(lon * 3 * D2R) + (r() - .5) * 7; if (r() < .5) { const id = this.cells.length, top = 10 + r() * 5; this.cells.push({ lat, lon, base: .6, top, next: 2 + r() * 9, flash: 0 }); col(lat, lon, .6, top, 40, 'CB', .8, { cell: id }); } else add(lat, lon, 1 + r(), 45, .9, 'CU'); }
    for (let k = 0; k < 700; k++) { const lat = (r() < .5 ? 1 : -1) * (10 + r() * 16), lon = -180 + r() * 360; add(lat, lon, .7 + r() * 1.2, 26, .95, 'CU'); }
    for (const [a, o, sa, so] of [[25, -125, 6, 10], [-18, -80, 6, 8], [-20, 8, 6, 7], [28, -18, 4, 6]]) for (let k = 0; k < 120; k++) add(a + (r() - .5) * 2 * sa, o + (r() - .5) * 2 * so, .5 + r() * .8, 60, .86, 'SC');

    for (const it of L) {
      const [u, v] = wind(it.lat, it.lon, it.z); it.u = u; it.v = v;
      const pos = C.Cartesian3.fromDegrees(it.lon, it.lat, it.z * 1000 * this.EX), m = it.sz * 1000 * (.45 + .03 * this.EX);
      const enu = C.Transforms.eastNorthUpToFixedFrame(pos), e = C.Matrix4.getColumn(enu, 0, new C.Cartesian4()), n = C.Matrix4.getColumn(enu, 1, new C.Cartesian4());
      const sp = Math.hypot(u, v) || 1, axis = new C.Cartesian3(e.x * u / sp + n.x * v / sp, e.y * u / sp + n.y * v / sp, e.z * u / sp + n.z * v / sp);
      const ty = it.type, img = ty === 'CI' ? TEX.streak : ty === 'ST' || ty === 'AS' ? TEX.sheet[it.ph > 3 ? 1 : 0] : it.anvil ? TEX.anvil : TEX.cu[Math.floor(it.ph) % 3];
      const w = ty === 'CI' ? m * .5 : ty === 'ST' || ty === 'AS' ? m * 1.1 : it.anvil ? m * 1.3 : m, h = ty === 'CI' ? m * 1.6 : ty === 'ST' || ty === 'AS' ? m * .35 : w * .75;
      it.w = w; it.h = h;
      const PX = MOBILE ? 1.7e-4 : 2.2e-4; // px à 5 000 km de distance, puis mise à l'échelle avec la distance
      it.bb = this.flat.add({ position: pos, image: img, width: Math.max(5, w * PX), height: Math.max(4, h * PX), scaleByDistance: new C.NearFarScalar(6e5, 2.4, 2.2e7, .3), disableDepthTestDistance: 0, alignedAxis: ty === 'CI' ? axis : C.Cartesian3.ZERO, color: this.tint(it, it.sh, 1) });
      it.m = m; this.items.push(it);
    }
    for (const d of this.drops) d.pl = this.rain.add({ positions: [C.Cartesian3.fromDegrees(d.lon, d.lat, 0), C.Cartesian3.fromDegrees(d.lon, d.lat, 1)], width: d.heavy ? 2 : 1.5, material: this.rainMat });
    this.applyBand();
  }

  setBand(z0, z1) { this.band = [z0, z1]; this.applyBand(); }
  setOnly(type) { this.only = type; this.applyBand(); }
  applyBand() { for (const it of this.items) { const inb = it.z >= this.band[0] && it.z <= this.band[1] && (!this.only || this.only === it.type); it.a = inb ? 1 : (this.only ? 0 : .12); } }

  // Une animation par genre, pour qu'on les reconnaisse au premier coup d'œil.
  tint(it, br, a) { const k = it.type === 'NS' ? .86 : it.type === 'ST' ? .94 : 1; const b = (.8 + .2 * Math.min(1, br)) * k; return br > 1 ? new C.Color(1, 1, .93, a) : new C.Color(b, b, b * 1.02, a * (it.type === 'CI' ? .7 : it.type === 'AS' || it.type === 'ST' ? .6 : it.type === 'NS' ? .7 : .95)); }
  update(t, dt, view) {
    if (!this.items.length) return;
    this.acc = (this.acc || 0) + dt; if (this.acc < (MOBILE ? 1 / 15 : 1 / 30)) return; dt = this.acc; this.acc = 0;
    const EX = this.EX, H = z => z * 1000 * EX, km = 1 / 111;
    for (const cell of this.cells) { cell.next -= dt; if (cell.flash > 0) cell.flash -= dt; if (cell.next <= 0) { cell.flash = .18; cell.next = 3 + Math.random() * 7; this.bolt(cell); } }
    if (this.boltT !== undefined) { this.boltT -= dt; if (this.boltT <= 0) { this.bolts.removeAll(); this.boltT = undefined; } }
    const inView = (la, lo) => !view || (la * D2R >= view.s - .05 && la * D2R <= view.n + .05 && (((lo * D2R - view.w) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)) <= view.e - view.w + .05);
    for (const it of this.items) {
      if (!inView(it.lat, it.lon)) continue;
      let lat = it.lat, lon = it.lon, z = it.z, s = 1, a = it.a, br = it.sh;
      const cosl = Math.max(.2, Math.cos(lat * D2R)), sp = Math.hypot(it.u, it.v) || 1, ue = it.u / sp, vn = it.v / sp;
      switch (it.type) {
        case 'CB': {
          const cell = this.cells[it.cell];
          if (it.anvil) { const k = ((t / 16 + it.ph / 6.28) % 1); const q = dest(it.lat, it.lon, it.anvil.b, k * 60); lat = q[0]; lon = q[1]; s = .8 + k * .6; a *= Math.min(1, (1 - k) * 4); }
          else { const span = it.top - it.base, k = ((it.z - it.base) / span + t / 12) % 1; z = it.base + k * span; s = .75 + .5 * k; br = .75 + .25 * k; }
          if (cell && cell.flash > 0) { br = 1.6; }
          break; }
        case 'CU': s = 1 + .14 * Math.sin(t * 2.4 + it.ph); z = it.z + .12 * Math.sin(t * 2.4 + it.ph); break;
        case 'NS': { const o = 25 * Math.sin(t * .35 + it.ph * .2); lat += vn * o * km; lon += ue * o * km / cosl; br = it.sh * .78; break; }
        case 'AS': { const o = 18 * Math.sin(t * .25 + it.ph * .1); lat += vn * o * km; lon += ue * o * km / cosl; a *= .55 + .12 * Math.sin(t * 1.7 + it.ph); break; }
        case 'CI': { const k = (t / 5 + it.ph / 6.28) % 1, o = (k - .5) * 160; lat += vn * o * km; lon += ue * o * km / cosl; a *= Math.sin(Math.PI * k); break; }
        case 'ST': a *= .45 + .25 * Math.sin(t * .8 + it.ph); s = 1 + .06 * Math.sin(t * .8 + it.ph); break;
        case 'SC': z = it.z + .22 * Math.sin(it.lon * 1.3 - t * 1.6); s = 1 + .05 * Math.sin(it.lat * 2 - t * 1.6); break;
      }
      const pos = C.Cartesian3.fromDegrees(lon, lat, H(z));
      it.bb.position = pos; it.bb.scale = s; it.bb.color = this.tint(it, br, a);
    }
    for (const d of this.drops) { if (!inView(d.lat, d.lon)) continue; // pluie : traits qui tombent sous les Ns et les Cb
      const k = (t * (d.heavy ? 1.4 : .9) + d.ph) % 1, top = d.z * (1 - k), bot = Math.max(0, top - .35);
      d.pl.positions = [C.Cartesian3.fromDegrees(d.lon, d.lat, H(top)), C.Cartesian3.fromDegrees(d.lon, d.lat, H(bot))];
    }
  }
  bolt(cell) {
    if (!this.show || (this.only && this.only !== 'CB')) return;
    const pts = []; let la = cell.lat, lo = cell.lon; const n = 7;
    for (let i = 0; i <= n; i++) { const z = cell.base * 2.5 * (1 - i / n); pts.push(C.Cartesian3.fromDegrees(lo, la, z * 1000 * this.EX)); la += (Math.random() - .5) * .08; lo += (Math.random() - .5) * .08; }
    this.bolts.add({ positions: pts, width: 2.5, material: this.boltMat }); this.boltT = .18;
  }
  near(lat, lon, km) { return this.items.filter(c => Math.abs(c.lat - lat) < km / 111 + .1 && gcdFast(lat, lon, c.lat, c.lon) < km); }
}
function gcdFast(a1, o1, a2, o2) { const x = (o2 - o1) * Math.cos((a1 + a2) / 2 * D2R), y = a2 - a1; return Math.hypot(x, y) * 111; }
