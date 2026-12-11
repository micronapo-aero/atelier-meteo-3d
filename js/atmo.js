// Atmosphère du scénario de cours (données simulées).
// Même interface que la future couche de données réelles (GRIB -> tuiles) :
// P(lat,lon) hPa mer, wind(lat,lon,zKm) m/s, Tz(lat,lon,zKm) °C, RH(lat,lon,zKm) %, fronts, jets.
export const D2R = Math.PI / 180, R = 6371, KT = 1.9438;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const G = (x, c, s) => Math.exp(-(((x - c) / s) ** 2));
export const wrap = d => ((d + 540) % 360) - 180;
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const MODELS = {
  arome: { n: 'AROME', reach: 48, o: [0, 0, 0], c: '#ffffff', dom: [-12, 37, 16, 55] },
  arpege: { n: 'ARPEGE', reach: 72, o: [1, 2.5, 3], c: '#4fc1c6' },
  ifs: { n: 'IFS', reach: 72, o: [-1.2, 1.5, -4], c: '#f7e463' },
  gfs: { n: 'GFS', reach: 72, o: [2, -3.5, 5], c: '#ff8a5c' },
  icon: { n: 'ICON', reach: 72, o: [-.4, -2, 1.5], c: '#b8a4ff' },
};
export const STORMS = [
  { id: 'atl', n: 'Dépression atlantique', lat0: 43, lon0: -46, vlat: .15, vlon: .66, p0: 1004, dp: -36, td: 42, r: 850, sh: 1 },
  { id: 'pac', n: 'Dépression du Pacifique Nord', lat0: 42, lon0: 160, vlat: .09, vlon: .55, p0: 1000, dp: -24, td: 50, r: 800, sh: 1 },
  { id: 'sud', n: 'Dépression australe', lat0: -48, lon0: 40, vlat: -.06, vlon: .75, p0: 992, dp: -16, td: 36, r: 950, sh: -1 },
];

export function unit(lat, lon) { const p = lat * D2R, l = lon * D2R, c = Math.cos(p); return [c * Math.cos(l), Math.sin(p), -c * Math.sin(l)]; }
export function dest(lat, lon, brg, d) {
  const p1 = lat * D2R, l1 = lon * D2R, b = brg * D2R, a = d / R;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(a) + Math.cos(p1) * Math.sin(a) * Math.cos(b));
  const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(a) * Math.cos(p1), Math.cos(a) - Math.sin(p1) * Math.sin(p2));
  return [p2 / D2R, wrap(l2 / D2R)];
}
export function brgTo(a, b) { const p1 = a[0] * D2R, p2 = b[0] * D2R, dl = (b[1] - a[1]) * D2R; return Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) / D2R; }
export function gcd(a1, o1, a2, o2) { const p1 = a1 * D2R, p2 = a2 * D2R, dp = p2 - p1, dl = (o2 - o1) * D2R; const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); }

function g2(lat, lon, a, o, sa, so) { const dl = wrap(lon - o) * Math.cos(lat * D2R); return Math.exp(-(((lat - a) / sa) ** 2 + (dl / so) ** 2)); }
export function bgP(lat, lon) {
  return 1011 + 8 * G(lat, 33, 11) + 7 * G(lat, -33, 11) - 10 * G(lat, 62, 10) - 16 * G(lat, -62, 10) - 4 * G(lat, 3, 8) + 5 * G(lat, 88, 8)
    + 11 * g2(lat, lon, 36, -28, 9, 22) + 20 * g2(lat, lon, 50, 95, 12, 30) + 8 * g2(lat, lon, 52, -105, 10, 20) + 6 * g2(lat, lon, 32, -140, 9, 25) - 10 * g2(lat, lon, 53, -170, 9, 25)
    - 8 * g2(lat, lon, 63, -32, 8, 18) + 5 * g2(lat, lon, -30, -10, 8, 20) + 6 * g2(lat, lon, -32, 75, 8, 25) + 5 * g2(lat, lon, -34, -100, 8, 25) - 4 * g2(lat, lon, -22, 133, 8, 12) + 3 * g2(lat, lon, 27, 10, 8, 20);
}

export const W = { t: 24, model: 'arpege', ST: [] }; // état du scénario
export function stormState(s, t, mk) {
  const m = MODELS[mk], k = t / 72;
  const lat = s.lat0 + s.vlat * t + m.o[0] * k * 2 * s.sh, lon = wrap(s.lon0 + s.vlon * t + m.o[1] * k * 3);
  const pc = s.p0 + s.dp * sstep(0, s.td, t) + Math.max(0, t - s.td - 8) * .22 + m.o[2] * k;
  const occ = clamp((t - 10) / 48, 0, .85);
  const st = { s, lat, lon, pc, occ, A: pc - bgP(lat, lon), u: unit(lat, lon), fronts: [], fv: [] };
  const mb = b => s.sh > 0 ? b : 180 - b, side = s.sh;
  const oL = 120 + 620 * occ, T = dest(lat, lon, mb(150), oL);
  const occl = [[lat, lon]]; for (let i = 1; i <= 8; i++) occl.push(dest(lat, lon, mb(150), oL * i / 8));
  const line = (start, b0, b1, L) => { const p = [start]; let c = start; const n = Math.round(L / 60); for (let i = 1; i <= n; i++) { c = dest(c[0], c[1], mb(b0 + (b1 - b0) * i / n), 60); p.push(c); } return p; };
  st.T = T;
  st.fronts = [{ type: 'occl', pts: occl, side }, { type: 'warm', pts: line(T, 100, 128, 760 + 200 * (1 - occ)), side }, { type: 'cold', pts: line(T, 198, 238, 1900), side }];
  for (const f of st.fronts) for (const p of f.pts) st.fv.push(unit(p[0], p[1]));
  return st;
}
export function setScenario(t, model) { W.t = t; W.model = model; W.ST = STORMS.map(s => stormState(s, t, model)); }

function frontDist2(u, st) { let m = 1e12; for (const v of st.fv) { const e = 2 * (1 - (u[0] * v[0] + u[1] * v[1] + u[2] * v[2])) * R * R; if (e < m) m = e; } return m; }
export function P(lat, lon) {
  let p = bgP(lat, lon); const u = unit(lat, lon);
  for (const st of W.ST) {
    const d2 = 2 * (1 - (u[0] * st.u[0] + u[1] * st.u[1] + u[2] * st.u[2])) * R * R; if (d2 > 9e6) continue;
    p += st.A * Math.exp(-d2 / (st.s.r * st.s.r)) - 2.6 * Math.exp(-frontDist2(u, st) / 25600);
  }
  return p;
}
export function frontInfo(lat, lon) {
  let best = { d: 1e9 };
  for (const st of W.ST) for (const f of st.fronts) for (let i = 0; i < f.pts.length - 1; i++) {
    const a = f.pts[i], d = gcd(lat, lon, a[0], a[1]);
    if (d < best.d) { const b = f.pts[i + 1], s = Math.sin((brgTo(a, [lat, lon]) - brgTo(a, b)) * D2R); best = { d, f, st, left: s < 0 }; }
  }
  return best;
}
export function warmSector(lat, lon) {
  for (const st of W.ST) {
    if (gcd(lat, lon, st.lat, st.lon) > 2200) continue;
    const fi = frontInfo(lat, lon); if (!fi.f || fi.st !== st) continue;
    const n = st.s.sh > 0, warm = fi.f.type === 'cold' ? fi.left === n : fi.f.type === 'warm' ? fi.left !== n : false;
    if (warm) return Math.exp(-((fi.d / 900) ** 2));
  }
  return 0;
}
export function T0(lat, lon) {
  let t = 27 * Math.pow(Math.cos(lat * D2R), 1.3);
  if (lat > 0) t -= 12 * Math.pow(Math.sin(lat * D2R), 1.2) + 18 * G(lat, 90, 20); else t += 3 * Math.sin(-lat * D2R) - 25 * G(lat, -90, 15);
  return t - 18 * g2(lat, lon, 60, 100, 12, 35) - 12 * g2(lat, lon, 58, -100, 10, 25) + 3 * g2(lat, lon, -25, 133, 10, 15);
}
export const ztrop = lat => 8.5 + 7.5 * Math.cos(lat * D2R) ** 2;
export function Tz(lat, lon, z, ws) { return T0(lat, lon) + 4 * (ws ?? 0) - 6.5 * Math.min(z, ztrop(lat)); }
export function RH(lat, lon, z) {
  const a = Math.abs(lat); let r = 74 + 16 * G(lat, 5, 8) - 32 * G(a, 24, 8) + 6 * G(a, 55, 15) - 4.5 * z + 6 * G(lat, 5, 8) * z;
  const u = unit(lat, lon);
  for (const st of W.ST) {
    const d2 = 2 * (1 - (u[0] * st.u[0] + u[1] * st.u[1] + u[2] * st.u[2])) * R * R; if (d2 > 9e6) continue;
    r += (z < 9 ? 40 : 15) * Math.exp(-frontDist2(u, st) / 122500) + 25 * Math.exp(-d2 / 490000);
  }
  return clamp(r, 4, 100);
}
export function jets(lon) {
  const t = W.t, a = W.ST[0] ? W.ST[0].lon : 0;
  return [
    { lat: 50 + 7 * Math.sin((2 * (lon + 40) + t * 1.2) * D2R) + 5 * Math.sin((3 * lon - t * .8) * D2R) - 7 * Math.exp(-((wrap(lon - a + 8) / 14) ** 2)), U: 55 + 22 * Math.exp(-((wrap(lon + 45) / 30) ** 2)) + 28 * Math.exp(-((wrap(lon - 140) / 25) ** 2)), z: 10.4, n: 'Jet polaire' },
    { lat: 28 + 2 * Math.sin((lon * 2 + t) * D2R), U: 42 + 20 * Math.exp(-((wrap(lon - 130) / 40) ** 2)), z: 12, n: 'Jet subtropical' },
    { lat: -53 + 4 * Math.sin((3 * lon + t) * D2R), U: 48, z: 10, n: 'Jet polaire austral' },
    { lat: -30 + 2 * Math.sin((2 * lon - t) * D2R), U: 36, z: 12, n: 'Jet subtropical austral' },
  ];
}
export function wind(lat, lon, z) {
  const h = .5, c = Math.max(.15, Math.cos(lat * D2R));
  const dy = (P(lat + h, lon) - P(lat - h, lon)) * 100 / (2 * h * 111e3), dx = (P(lat, lon + h) - P(lat, lon - h)) * 100 / (2 * h * 111e3 * c);
  const f = 2 * 7.292e-5 * Math.sin(Math.sign(lat || 1) * Math.max(Math.abs(lat), 12) * D2R);
  const ug = -dy / (1.2 * f), vg = dx / (1.2 * f);
  const w = sstep(10, 24, Math.abs(lat)), a = Math.abs(lat), tr = Math.sin(Math.PI * Math.min(a, 30) / 30);
  const ut = -7.5 * tr, vt = -2.6 * Math.sign(lat) * tr;
  let u, v;
  if (z < .5) {
    const r = 25 * D2R * Math.sign(lat || 1), cs = Math.cos(r), sn = Math.sin(r);
    let u1 = (ug * cs - vg * sn) * .7, v1 = (ug * sn + vg * cs) * .7; const sp = Math.hypot(u1, v1); if (sp > 35) { u1 *= 35 / sp; v1 *= 35 / sp; }
    u = w * u1 + (1 - w) * ut; v = w * v1 + (1 - w) * vt;
  } else {
    const geo = Math.max(.25, 1 - z / 14); let u1 = ug * geo * .8, v1 = vg * geo * .8; const sp = Math.hypot(u1, v1); if (sp > 40) { u1 *= 40 / sp; v1 *= 40 / sp; }
    u = w * u1 + (1 - w) * ut * Math.max(0, 1 - z / 6) + 2.3 * z * G(a, 45, 18) - (a < 12 && z > 8 ? 6 : 0); v = w * v1 + (1 - w) * vt * Math.max(0, 1 - z / 4);
    const J0 = jets(lon), J1 = jets(lon + 1);
    J0.forEach((j, i) => {
      const prof = Math.exp(-(((z - j.z) / 3.6) ** 2)), acr = Math.exp(-(((lat - j.lat) / 4.5) ** 2)); if (prof * acr < .01) return;
      const ddx = Math.cos(lat * D2R), ddy = J1[i].lat - j.lat, n = Math.hypot(ddx, ddy), U = j.U * prof * acr; u += U * ddx / n; v += U * ddy / n;
    });
  }
  return [u, v];
}

// Altitude de la surface 500 hPa (km) : basse dans les thalwegs froids, haute dans les dorsales chaudes.
// Liée à l'axe du jet polaire, qui suit la zone où cette surface pente le plus.
export function Z500(lat, lon) {
  const J = jets(lon), n = J[0].lat, s = J[2].lat;
  let z = lat >= 0 ? 5.12 + .7 / (1 + Math.exp((lat - n) / 7)) : 5.15 + .66 / (1 + Math.exp((s - lat) / 7));
  for (const st of W.ST) { const q = dest(st.lat, st.lon, st.s.sh > 0 ? 270 : 270, 450), d = gcd(lat, lon, q[0], q[1]); z -= .1 * (1 - st.occ * .3) * Math.exp(-((d / 1300) ** 2)) * (st.pc < 1000 ? 1.6 : 1); }
  return z;
}
