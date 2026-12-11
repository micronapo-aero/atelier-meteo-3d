// Atelier météo 3D : globe CesiumJS, couches météo, fiches explicatives, leçons.
import * as A from './atmo.js';
import { Clouds, TYPES, MOBILE } from './clouds.js';
import { EXPLAIN } from './explain.js';
const C = window.Cesium, { D2R, KT, clamp, wrap } = A;
const $ = id => document.getElementById(id);

/* ---------- état ---------- */
const S = { t: 30, model: 'arpege', chart: 'all', field: 'none', base: 'temsi', EX: 30,
  L: { iso: true, wind: true, clouds: true, fronts: true, surf: false, jets: false, z500: false, prel: false, cells: false, spread: false } };
const LAYERS = [['iso', 'Isobares, D et A'], ['wind', 'Vent (particules)'], ['clouds', 'Nuages'], ['fronts', 'Fronts'], ['surf', 'Surfaces frontales'], ['jets', 'Courants-jets'],
  ['z500', 'Creux et dorsales (500 hPa)'], ['prel', 'Pression en relief'], ['cells', 'Circulation générale'], ['spread', 'Dispersion des modèles']];
const CHARTS = { all: { n: 'Vue complète', z0: 0, z1: 14, w: 0 }, temsiF: { n: 'TEMSI France', z0: 0, z1: 4.6, w: 0 }, temsiE: { n: 'TEMSI EUROC', z0: 3, z1: 13.7, w: 9.2 },
  w050: { n: 'WINTEM FL050', z0: .3, z1: 2.8, w: 1.5 }, w100: { n: 'WINTEM FL100', z0: 1.8, z1: 4.3, w: 3.05 }, w180: { n: 'WINTEM FL180', z0: 4.3, z1: 6.8, w: 5.5 },
  w240: { n: 'WINTEM FL240', z0: 6.1, z1: 8.6, w: 7.3 }, w300: { n: 'WINTEM FL300', z0: 7.9, z1: 10.4, w: 9.15 }, w340: { n: 'WINTEM FL340', z0: 9.1, z1: 11.7, w: 10.4 }, w390: { n: 'WINTEM FL390', z0: 10.6, z1: 13.2, w: 11.9 } };
const lev = () => CHARTS[S.chart].w;
const fl = z => 'FL' + String(Math.round(z * 3280.84 / 100 / 5) * 5).padStart(3, '0');
const H = z => z * 1000 * S.EX;
const pos = (lat, lon, z) => C.Cartesian3.fromDegrees(lon, lat, H(z));
const posM = (lat, lon, m) => C.Cartesian3.fromDegrees(lon, lat, m);

/* ---------- globe ---------- */
const viewer = new C.Viewer('scene', { baseLayer: false, baseLayerPicker: false, geocoder: false, homeButton: false, sceneModePicker: false, navigationHelpButton: false,
  animation: false, timeline: false, fullscreenButton: false, infoBox: false, selectionIndicator: false, creditContainer: $('credits'), msaaSamples: MOBILE ? 1 : 4, targetFrameRate: MOBILE ? 30 : 60 });
const scene = viewer.scene, cam = viewer.camera;
scene.globe.baseColor = C.Color.fromCssColorString('#dfe3e8');
scene.globe.showGroundAtmosphere = false; scene.fog.enabled = false; scene.skyAtmosphere.show = !MOBILE;
if (MOBILE) { scene.globe.maximumScreenSpaceError = 3; scene.globe.tileCacheSize = 60; }
scene.screenSpaceCameraController.minimumZoomDistance = 3000;
scene.screenSpaceCameraController.maximumZoomDistance = 4.5e7;
const THEMES = { light: { ink: '#14181f', halo: '#ffffff', iso: '#1b1f27', globe: '#e6ebf0' }, dark: { ink: '#eef2ff', halo: '#0b1433', iso: '#dfe6ff', globe: '#0e1a44' } };
const BASES = {
  temsi: { th: 'light', p: () => new C.UrlTemplateImageryProvider({ url: 'https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}.png', subdomains: 'abcd', maximumLevel: 19, credit: '© OpenStreetMap contributors © CARTO' }), sat: 0 },
  night: { th: 'dark', p: () => new C.UrlTemplateImageryProvider({ url: 'https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}.png', subdomains: 'abcd', maximumLevel: 19, credit: '© OpenStreetMap contributors © CARTO' }) },
  sat: { th: 'dark', p: () => new C.UrlTemplateImageryProvider({ url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', maximumLevel: 18, credit: 'Esri, Maxar, Earthstar Geographics' }) },
  oaci: { th: 'light', p: () => new C.WebMapTileServiceImageryProvider({ url: 'https://data.geopf.fr/private/wmts?apikey=' + encodeURIComponent(ignKey()), layer: 'GEOGRAPHICALGRIDSYSTEMS.MAPS.SCAN-OACI', style: 'normal', format: 'image/jpeg', tileMatrixSetID: 'PM', tilingScheme: new C.WebMercatorTilingScheme(), maximumLevel: 11, credit: '© IGN · SIA, SCAN OACI' }) },
  ne: { th: 'dark', p: () => C.TileMapServiceImageryProvider.fromUrl(C.buildModuleUrl('Assets/Textures/NaturalEarthII')) },
};
const ignKey = () => { try { return localStorage.getItem('ignKey') || ''; } catch { return ''; } };
let baseLayer = null;
const theme = () => THEMES[BASES[S.base].th];
function setBase() {
  if (S.base === 'oaci' && !ignKey()) { $('keyRow').hidden = false; return; }
  $('keyRow').hidden = S.base !== 'oaci';
  if (baseLayer) viewer.imageryLayers.remove(baseLayer, true);
  const p = BASES[S.base].p();
  baseLayer = p instanceof Promise ? C.ImageryLayer.fromProviderAsync(p) : new C.ImageryLayer(p);
  if (S.base === 'temsi') { baseLayer.saturation = 0; baseLayer.contrast = 1.1; }
  viewer.imageryLayers.add(baseLayer, 0);
  scene.globe.baseColor = C.Color.fromCssColorString(theme().globe);
  scene.backgroundColor = C.Color.fromCssColorString(BASES[S.base].th === 'light' ? '#cfd6df' : '#0b1433');
}

/* ---------- collections ---------- */
const P = scene.primitives;
const iso = P.add(new C.PolylineCollection()), labels = P.add(new C.LabelCollection()), fx = P.add(new C.PolylineCollection());
let prims = [];
const keep = p => (prims.push(P.add(p)), p);
function clearPrims() { for (const p of prims) P.remove(p); prims = []; fx.removeAll(); syms.removeAll(); }
const colMat = (css, a = 1) => C.Material.fromType('Color', { color: C.Color.fromCssColorString(css).withAlpha(a) });
const clouds = new Clouds(scene);
function mesh(positions, indices, color, id, translucent = true) {
  const geometry = new C.Geometry({ attributes: { position: new C.GeometryAttribute({ componentDatatype: C.ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values: new Float64Array(positions) }) },
    indices: new Uint32Array(indices), primitiveType: C.PrimitiveType.TRIANGLES, boundingSphere: C.BoundingSphere.fromVertices(positions) });
  return new C.Primitive({ geometryInstances: new C.GeometryInstance({ geometry, id, attributes: { color: C.ColorGeometryInstanceAttribute.fromColor(color) } }),
    appearance: new C.PerInstanceColorAppearance({ flat: true, translucent, closed: false }), asynchronous: false });
}
function label(text, p, o = {}) { const th = theme(); return labels.add({ text, position: p, font: `${o.weight || 700} ${o.size || 15}px "Red Hat Display", sans-serif`, fillColor: C.Color.fromCssColorString(o.color || th.ink),
  outlineColor: C.Color.fromCssColorString(th.halo), outlineWidth: 4, style: C.LabelStyle.FILL_AND_OUTLINE, verticalOrigin: C.VerticalOrigin.CENTER, horizontalOrigin: o.h || C.HorizontalOrigin.CENTER,
  disableDepthTestDistance: 0, distanceDisplayCondition: o.ddc, id: o.id }); }

/* ---------- isobares, D et A ---------- */
function contours(F, NX, NY, lat0, lon0, step, levels) {
  const out = [];
  for (const lv of levels) {
    const segs = [];
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const a = F[j * NX + i], b = F[j * NX + i + 1], c = F[(j + 1) * NX + i + 1], d = F[(j + 1) * NX + i];
      const k = (a > lv) | (b > lv) << 1 | (c > lv) << 2 | (d > lv) << 3; if (k === 0 || k === 15) continue;
      const la = lat0 + j * step, lo = lon0 + i * step, I = (p, q) => (lv - p) / (q - p) * step, e = [];
      if ((a > lv) !== (b > lv)) e.push([la, lo + I(a, b)]); if ((b > lv) !== (c > lv)) e.push([la + I(b, c), lo + step]);
      if ((c > lv) !== (d > lv)) e.push([la + step, lo + step - I(c, d)]); if ((d > lv) !== (a > lv)) e.push([la + step - I(d, a), lo]);
      for (let n = 0; n + 1 < e.length; n += 2) segs.push([e[n], e[n + 1]]);
    }
    for (const line of join(segs)) out.push({ lv, line });
  }
  return out;
}
function join(segs) {
  const key = p => p[0].toFixed(4) + ',' + p[1].toFixed(4), m = new Map();
  segs.forEach((s, i) => { for (const e of s) { const k = key(e); if (!m.has(k)) m.set(k, []); m.get(k).push(i); } });
  const used = new Uint8Array(segs.length), lines = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue; used[i] = 1; const line = [segs[i][0], segs[i][1]];
    for (const fwd of [true, false]) {
      let cur = fwd ? line[line.length - 1] : line[0];
      for (;;) { const k = key(cur), nx = (m.get(k) || []).find(j => !used[j]); if (nx === undefined) break; used[nx] = 1; const s = segs[nx], o = key(s[0]) === k ? s[1] : s[0]; fwd ? line.push(o) : line.unshift(o); cur = o; }
    }
    lines.push(line);
  }
  return lines;
}
let PGRID = null;
function buildIso() {
  iso.removeAll(); labels.removeAll();
  const NX = 361, NY = 181, F = new Float32Array(NX * NY); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) F[j * NX + i] = A.P(j - 90, i - 180); PGRID = F;
  if (!S.L.iso) return;
  const th = theme(), lvls = []; for (let p = 944; p <= 1060; p += 4) lvls.push(p);
  for (const { lv, line } of contours(F, NX, NY, -90, -180, 1, lvls)) {
    if (line.length < 3) continue; const bold = lv % 20 === 0;
    iso.add({ positions: line.map(([la, lo]) => posM(la, lo, 1500)), width: bold ? 2.2 : 1.3, material: colMat(th.iso, bold ? .95 : .6), id: { ex: 'isobar', lv } });
    if (line.length > 12) for (let k = 6; k < line.length; k += 18) { const [la, lo] = line[k]; if (Math.abs(la) < 78) label(String(lv), posM(la, lo, 2000), { size: 13, id: { ex: 'isobar', lv }, ddc: k % 72 === 6 ? undefined : new C.DistanceDisplayCondition(0, 3e6) }); }
  }
  for (let j = 4; j < NY - 4; j += 2) for (let i = 0; i < NX - 1; i += 2) {
    const p = F[j * NX + i]; let mn = true, mx = true;
    for (let dj = -6; dj <= 6 && (mn || mx); dj += 2) for (let di = -8; di <= 8; di += 2) { if (!dj && !di) continue; const q = F[(j + dj) * NX + ((i + di + 360) % 360)]; if (q <= p) mn = false; if (q >= p) mx = false; }
    if (mn && p < 1006) { label('D', posM(j - 90, i - 180, 3000), { size: 34, weight: 800, color: '#e3261b', id: { ex: 'D', p } }); label(Math.round(p) + '', posM(j - 90 - 1.4, i - 180, 3000), { size: 14, color: '#e3261b', id: { ex: 'D', p } }); }
    if (mx && p > 1020) { label('A', posM(j - 90, i - 180, 3000), { size: 34, weight: 800, color: '#1d4fd8', id: { ex: 'A', p } }); label(Math.round(p) + '', posM(j - 90 - 1.4, i - 180, 3000), { size: 14, color: '#1d4fd8', id: { ex: 'A', p } }); }
  }
}

/* ---------- fronts et surfaces frontales ---------- */
const FCOL = { cold: '#1d4fd8', warm: '#e3261b', occl: '#8e3bd6' };
const syms = P.add(new C.BillboardCollection());
const SYM = {}; for (const t in FCOL) for (const k of ['tri', 'semi']) { const c = document.createElement('canvas'); c.width = c.height = 44; const x = c.getContext('2d'); x.fillStyle = FCOL[t];
  x.beginPath(); if (k === 'tri') { x.moveTo(4, 44); x.lineTo(22, 6); x.lineTo(40, 44); } else x.arc(22, 44, 19, Math.PI, 0); x.closePath(); x.fill(); SYM[t + k] = c.toDataURL(); }
function buildFronts() {
  for (const st of A.W.ST) for (const f of st.fronts) {
    if (S.L.fronts) {
      fx.add({ positions: f.pts.map(p => posM(p[0], p[1], 2500)), width: 4.5, material: colMat(FCOL[f.type]), id: { ex: f.type } });
      for (let i = 1; i < f.pts.length - 1; i++) { // symboles à taille fixe à l'écran, orientés vers le sens du déplacement
        const a0 = f.pts[i - 1], a1 = f.pts[i + 1], m = f.pts[i], nb = A.brgTo(a0, a1) - 90 * f.side, far = i % 3 === 1;
        if (!far && i % 3 !== 2) continue;
        const p0 = posM(m[0], m[1], 2500), q = A.dest(m[0], m[1], nb, 20), p1 = posM(q[0], q[1], 2500), ax = C.Cartesian3.normalize(C.Cartesian3.subtract(p1, p0, new C.Cartesian3()), new C.Cartesian3());
        const kind = f.type === 'occl' ? (i % 2 ? 'tri' : 'semi') : f.type === 'cold' ? 'tri' : 'semi';
        syms.add({ position: p0, image: SYM[f.type + kind], alignedAxis: ax, width: 22, height: 22, verticalOrigin: C.VerticalOrigin.BOTTOM, id: { ex: f.type },
          distanceDisplayCondition: far ? undefined : new C.DistanceDisplayCondition(0, 2.5e6) });
      }

    }
    if (S.L.surf && f.type !== 'occl') { // front chaud : air froid devant, pente 1/150 ; front froid : air froid derrière, pente 1/50
      const warm = f.type === 'warm', slope = warm ? 150 : 50, D = warm ? 1000 : 360, nd = 8, P3 = [], I3 = [];
      f.pts.forEach((p, i) => { const b = A.brgTo(f.pts[Math.max(0, i - 1)], f.pts[Math.min(f.pts.length - 1, i + 1)]), nb = warm ? b - 90 * f.side : b + 90 * f.side;
        for (let k = 0; k <= nd; k++) { const d = D * k / nd, q = A.dest(p[0], p[1], nb, d), c = pos(q[0], q[1], d / slope + .05); P3.push(c.x, c.y, c.z); } });
      for (let i = 0; i < f.pts.length - 1; i++) for (let k = 0; k < nd; k++) { const a = i * (nd + 1) + k, b = a + 1, c = a + nd + 1, d = c + 1; I3.push(a, c, b, b, c, d); }
      keep(mesh(P3, I3, C.Color.fromCssColorString(FCOL[f.type]).withAlpha(.22), { ex: warm ? 'surfWarm' : 'surfCold' }));
    }
  }
  if (S.L.spread) for (const mk in A.MODELS) { const s = A.stormState(A.STORMS[0], S.t, mk); label('× ' + A.MODELS[mk].n + ' ' + Math.round(s.pc), posM(s.lat, s.lon, 4000), { size: 14, color: A.MODELS[mk].c === '#ffffff' ? '#14181f' : A.MODELS[mk].c, id: { ex: 'spread' } }); }
  if (S.model === 'arome') { const d = A.MODELS.arome.dom, c = [[d[1], d[0]], [d[1], d[2]], [d[3], d[2]], [d[3], d[0]], [d[1], d[0]]], pts = [];
    for (let i = 0; i < 4; i++) for (let k = 0; k <= 20; k++) pts.push(posM(c[i][0] + (c[i + 1][0] - c[i][0]) * k / 20, c[i][1] + (c[i + 1][1] - c[i][1]) * k / 20, 2000));
    fx.add({ positions: pts, width: 2, material: colMat('#4fc1c6'), id: { ex: 'arome' } }); label('Domaine AROME', posM(d[3] + 1, d[0] + 6, 3000), { size: 13, color: '#0d7f86', id: { ex: 'arome' } }); }
}

/* ---------- courants-jets ---------- */
const STOPS = [[0, [59, 79, 216]], [.33, [79, 193, 198]], [.66, [247, 228, 99]], [1, [232, 69, 44]]];
function ramp(t, s = STOPS) { t = clamp(t, 0, 1); for (let i = 1; i < s.length; i++) if (t <= s[i][0]) { const [a, ca] = s[i - 1], [b, cb] = s[i], k = (t - a) / (b - a); return ca.map((x, j) => Math.round(x + (cb[j] - x) * k)); } return s[s.length - 1][1]; }
function buildJets() {
  if (!S.L.jets) return;
  for (let ji = 0; ji < 4; ji++) {
    let seg = [], cols = [], best = { U: 0 };
    const flush = () => {
      if (seg.length > 4) {
        keep(new C.Primitive({ geometryInstances: new C.GeometryInstance({ geometry: new C.PolylineGeometry({ positions: seg.map(s => s.p), width: 7, colors: cols, colorsPerVertex: true, arcType: C.ArcType.NONE }), id: { ex: ji % 2 ? 'jetSub' : 'jetPol' } }),
          appearance: new C.PolylineColorAppearance(), asynchronous: false }));
        keep(new C.Primitive({ geometryInstances: new C.GeometryInstance({ geometry: new C.WallGeometry({ positions: seg.map(s => s.g), maximumHeights: seg.map(s => s.h), minimumHeights: seg.map(s => s.h - H(2.2)), vertexFormat: C.PerInstanceColorAppearance.FLAT_VERTEX_FORMAT }),
          id: { ex: ji % 2 ? 'jetSub' : 'jetPol' }, attributes: { color: C.ColorGeometryInstanceAttribute.fromColor(C.Color.fromCssColorString('#f7c948').withAlpha(.16)) } }),
          appearance: new C.PerInstanceColorAppearance({ flat: true, translucent: true, closed: false }), asynchronous: false }));
      }
      seg = []; cols = [];
    };
    for (let lon = -180; lon <= 180; lon += 1.5) {
      const j = A.jets(lon)[ji]; if (j.U < 30) { flush(); continue; }
      seg.push({ p: pos(j.lat, lon, j.z), g: posM(j.lat, lon, 0), h: H(j.z) }); const c = ramp(j.U * KT / 160); cols.push(new C.Color(c[0] / 255, c[1] / 255, c[2] / 255, 1));
      if (j.U > best.U) best = { U: j.U, lat: j.lat, lon, z: j.z, n: j.n };
    }
    flush();
    if (best.U) label(`${best.n} · ${Math.round(best.U * KT)} kt · ${fl(best.z)}`, pos(best.lat + 2, best.lon, best.z + .8), { size: 14, color: '#b07a00', id: { ex: ji % 2 ? 'jetSub' : 'jetPol' } });
  }
}

/* ---------- creux et dorsales : surface 500 hPa ; pression mer en relief ---------- */
function reliefMesh(fn, hOf, bins, colorOf, id, latMax) {
  const step = 2, NX = 181, NY = Math.round(2 * latMax / step) + 1, V = new Float64Array(NX * NY * 3), val = new Float32Array(NX * NY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const la = -latMax + j * step, lo = -180 + i * step, v = fn(la, lo), c = posM(la, lo, hOf(v)), k = j * NX + i; val[k] = v; V[k * 3] = c.x; V[k * 3 + 1] = c.y; V[k * 3 + 2] = c.z; }
  const groups = bins.map(() => []);
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1, m = (val[a] + val[b] + val[c] + val[d]) / 4; let g = bins.findIndex(x => m < x); if (g < 0) g = bins.length - 1; groups[g].push(a, c, b, b, c, d); }
  const inst = [];
  groups.forEach((idx, g) => { if (!idx.length) return; inst.push(new C.GeometryInstance({ id, geometry: new C.Geometry({ attributes: { position: new C.GeometryAttribute({ componentDatatype: C.ComponentDatatype.DOUBLE, componentsPerAttribute: 3, values: V }) },
    indices: new Uint32Array(idx), primitiveType: C.PrimitiveType.TRIANGLES, boundingSphere: C.BoundingSphere.fromVertices(Array.from(V)) }), attributes: { color: C.ColorGeometryInstanceAttribute.fromColor(colorOf(g)) } })); });
  keep(new C.Primitive({ geometryInstances: inst, appearance: new C.PerInstanceColorAppearance({ flat: true, translucent: true, closed: false }), asynchronous: false }));
  return { val, NX, NY, step, latMax };
}
function buildRelief() {
  if (S.L.z500) { // relief accentué ×4 autour de 5,5 km
    const hz = z => H(5.5 + (z - 5.5) * 4), bins = [5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 9];
    const g = reliefMesh(A.Z500, hz, bins, k => { const c = ramp(k / (bins.length - 1)); return new C.Color(c[0] / 255, c[1] / 255, c[2] / 255, .33); }, { ex: 'z500' }, 80);
    for (const { lv, line } of contours(g.val, g.NX, g.NY, -80, -180, 2, [5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8])) if (line.length > 3)
      fx.add({ positions: line.map(([la, lo]) => posM(la, lo, hz(lv) + 200)), width: 1.6, material: colMat('#2b3350', .8), id: { ex: 'z500' } });
    label('Surface 500 hPa (relief ×4)', posM(62, -40, hz(5.3) + H(1)), { size: 14, color: '#3b4fd8', id: { ex: 'z500' } });
  }
  if (S.L.prel) { // la pression mer sert de hauteur : creux = dépressions, bosses = anticyclones
    const base = 17, hp = p => H(base + (p - 1013) * .12), bins = [976, 988, 1000, 1008, 1016, 1024, 1032, 2000];
    const g = reliefMesh(A.P, hp, bins, k => { const c = ramp(k / (bins.length - 1)); return new C.Color(c[0] / 255, c[1] / 255, c[2] / 255, .3); }, { ex: 'prel' }, 70);
    for (const { lv, line } of contours(g.val, g.NX, g.NY, -70, -180, 2, Array.from({ length: 30 }, (_, i) => 944 + i * 4))) if (line.length > 3)
      fx.add({ positions: line.map(([la, lo]) => posM(la, lo, hp(lv) + 300)), width: 1.2, material: colMat('#2b3350', .7), id: { ex: 'prel' } });
  }
}

/* ---------- circulation générale ---------- */
function buildCells() {
  if (!S.L.cells) return;
  const cells = [['de Hadley', 0, 30, 15, 1, '#ff8a5c'], ['de Ferrel', 30, 60, 11, -1, '#2a9da3'], ['polaire', 60, 88, 8, 1, '#8e6bff'], ['de Hadley', 0, -30, 15, 1, '#ff8a5c'], ['de Ferrel', -30, -60, 11, -1, '#2a9da3'], ['polaire', -60, -88, 8, 1, '#8e6bff']];
  for (const lon of [-30, 120]) for (const [n, a, b, top, dir, col] of cells) {
    const cm = (a + b) / 2, hw = (b - a) / 2, pts = [];
    for (let k = 0; k <= 60; k++) { const th = dir > 0 ? Math.PI - k / 60 * 2 * Math.PI * .9 : k / 60 * 2 * Math.PI * .9; pts.push(pos(cm + hw * .86 * Math.cos(th), lon, Math.max(.3, top / 2 + top / 2 * .85 * Math.sin(th)))); }
    for (let q = 0; q < 4; q++) fx.add({ positions: pts.slice(q * 15, q * 15 + 16), width: 9, material: C.Material.fromType('PolylineArrow', { color: C.Color.fromCssColorString(col) }), id: { ex: 'cells' } });
    if (lon === -30) label('Cellule ' + n, pos(cm, lon - 9, top * .55), { size: 14, id: { ex: 'cells' } });
  }
  label('ZCIT', pos(6, -25, 1.5), { size: 18, color: '#b07a00', id: { ex: 'itcz' } });
}

/* ---------- champ coloré ---------- */
const RHS = [[0, [201, 154, 91]], [.45, [214, 220, 230]], [.75, [79, 193, 198]], [1, [59, 79, 216]]];
const FIELDS = { wind: { min: 0, max: 160, u: 'kt', f: (la, lo, z) => Math.hypot(...windAt(la, lo, z)) * KT }, temp: { min: -60, max: 30, u: '°C', f: (la, lo, z) => A.Tz(la, lo, z) },
  rh: { min: 0, max: 100, u: '%', f: (la, lo, z) => A.RH(la, lo, z), s: RHS }, pmer: { min: 960, max: 1040, u: 'hPa', f: (la, lo) => A.P(la, lo) } };
let fieldLayer = null; const fC = document.createElement('canvas'); fC.width = 240; fC.height = 120;
function buildField() {
  if (fieldLayer) { viewer.imageryLayers.remove(fieldLayer, true); fieldLayer = null; }
  const F = FIELDS[S.field], L = $('legend'); if (!F) { L.innerHTML = ''; return; }
  const c = fC.getContext('2d'), img = c.createImageData(240, 120), z = lev();
  for (let j = 0; j < 120; j++) for (let i = 0; i < 240; i++) { const t = (F.f(89.25 - j * 1.5, -179.25 + i * 1.5, z) - F.min) / (F.max - F.min), col = ramp(t, F.s), k = (j * 240 + i) * 4;
    img.data[k] = col[0]; img.data[k + 1] = col[1]; img.data[k + 2] = col[2]; img.data[k + 3] = S.field === 'wind' ? Math.round(40 + 215 * clamp(t * 1.6, 0, 1)) : 255; }
  c.putImageData(img, 0, 0);
  fieldLayer = viewer.imageryLayers.addImageryProvider(new C.SingleTileImageryProvider({ url: fC.toDataURL(), tileWidth: 240, tileHeight: 120 }));
  fieldLayer.alpha = .5;
  const grad = (F.s || STOPS).map(([p, c]) => `rgb(${c}) ${p * 100}%`).join(','), ticks = [0, .25, .5, .75, 1].map(p => Math.round(F.min + (F.max - F.min) * p));
  L.innerHTML = `<div class="lbar" style="background:linear-gradient(90deg,${grad})"></div><div class="lticks">${ticks.map(t => `<span>${t}</span>`).join('')}</div><div class="lticks"><span>${S.field === 'pmer' ? 'niveau de la mer' : z ? 'à ' + fl(z) : 'au sol'}</span><span>${F.u}</span></div>`;
}

/* ---------- vent précalculé sur une grille de 2° (interpolé : rapide et lisse à tout zoom) ---------- */
const WG = new Map();
function windGrid(z) {
  const k = S.t + '|' + S.model + '|' + z; if (WG.has(k)) return WG.get(k); if (WG.size > 6) WG.clear();
  const NX = 181, NY = 91, U = new Float32Array(NX * NY), V = new Float32Array(NX * NY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const [u, v] = A.wind(-90 + j * 2, -180 + i * 2, z); U[j * NX + i] = u; V[j * NX + i] = v; }
  const g = { NX, NY, U, V }; WG.set(k, g); return g;
}
function windAt(lat, lon, z) {
  const g = windGrid(z), x = (lon + 180) / 2, y = clamp((lat + 90) / 2, 0, g.NY - 1.001), i = Math.floor(x) % 180, j = Math.floor(y), fx = x - Math.floor(x), fy = y - j;
  const a = j * g.NX + i, b = a + 1, c = a + g.NX, d = c + 1, w = (A_, B_, C_, D_) => (A_ * (1 - fx) + B_ * fx) * (1 - fy) + (C_ * (1 - fx) + D_ * fx) * fy;
  return [w(g.U[a], g.U[b], g.U[c], g.U[d]), w(g.V[a], g.V[b], g.V[c], g.V[d])];
}

/* ---------- particules de vent (calque 2D projeté depuis la 3D) ---------- */
const wc = $('windCanvas'), wx = wc.getContext('2d');
const NP = MOBILE ? 500 : 1800, TR = MOBILE ? 5 : 7, part = [];
const occl = () => new C.EllipsoidalOccluder(C.Ellipsoid.WGS84, cam.positionWC);
let view = { w: -Math.PI, s: -1.2, e: Math.PI, n: 1.2, span: 1 };
function updView() { const r = cam.computeViewRectangle(); if (!r) return; let e = r.east; if (e < r.west) e += 2 * Math.PI; view = { w: r.west, s: Math.max(r.south, -1.4), e, n: Math.min(r.north, 1.4), span: Math.min(e - r.west, 2) }; }
function spawn(p) { p.lat = (view.s + Math.random() * (view.n - view.s)) / D2R; p.lon = wrap((view.w + Math.random() * (view.e - view.w)) / D2R); p.age = -(Math.random() * 50 | 0); p.h = []; p.sp = 0; }
for (let i = 0; i < NP; i++) { const p = {}; spawn(p); part.push(p); }
const scratch = new C.Cartesian2();
function stepWind(dt) {
  const W = wc.clientWidth, Hh = wc.clientHeight; if (wc.width !== W * devicePixelRatio) { wc.width = W * devicePixelRatio; wc.height = Hh * devicePixelRatio; }
  wx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); wx.clearRect(0, 0, W, Hh); if (!S.L.wind) return;
  const z = lev(), k = view.span * .0011 * Math.min(2, dt * 60), oc = occl(), white = S.field === 'wind', light = theme() === THEMES.light;
  wx.lineWidth = 1.4; wx.lineCap = 'round';
  for (const p of part) {
    p.age++; if (p.age > 70 || Math.abs(p.lat) > 85) { spawn(p); continue; } if (p.age <= 0) continue;
    const [u, v] = windAt(p.lat, p.lon, z); p.sp = Math.hypot(u, v);
    p.lat += v * k; p.lon = wrap(p.lon + u * k / Math.max(.15, Math.cos(p.lat * D2R)));
    p.h.unshift(pos(p.lat, p.lon, z + .08)); if (p.h.length > TR) p.h.pop();
    const c = white ? (light ? [20, 24, 31] : [245, 248, 255]) : ramp(p.sp * KT / 160), fade = Math.min(1, p.age / 8) * Math.min(1, (70 - p.age) / 10);
    let prev = null;
    for (let i = 0; i < p.h.length; i++) {
      const q = p.h[i]; if (!oc.isPointVisible(q)) { prev = null; continue; }
      const s = C.SceneTransforms.worldToWindowCoordinates(scene, q, scratch); if (!s) { prev = null; continue; }
      if (prev) { wx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${(fade * (1 - i / TR) * .9).toFixed(3)})`; wx.beginPath(); wx.moveTo(prev.x, prev.y); wx.lineTo(s.x, s.y); wx.stroke(); }
      prev = { x: s.x, y: s.y };
    }
  }
}
cam.changed.addEventListener(() => { updView(); for (const p of part) if (Math.random() < .5) spawn(p); }); cam.percentageChanged = .2;

/* ---------- colonne d'air, fiches ---------- */
const side = $('side'); let pin = null; const pinL = P.add(new C.LabelCollection()), pinP = P.add(new C.PolylineCollection());
const LEVELS = [['Sol', 0], ['FL050', 1.52], ['FL100', 3.05], ['FL180', 5.49], ['FL240', 7.32], ['FL300', 9.14], ['FL340', 10.36], ['FL390', 11.89]];
const dirOf = (u, v) => (Math.round(((Math.atan2(-u, -v) / D2R + 360) % 360) / 10) * 10 || 360).toString().padStart(3, '0');
const ft = z => String(Math.round(z * 3280.84 / 100)).padStart(3, '0');
function panel(html) { side.hidden = false; side.innerHTML = '<button class="x" aria-label="Fermer">×</button>' + html; side.querySelector('.x').onclick = () => { side.hidden = true; pin = null; buildPin(); }; }
function showColumn() {
  const [la, lo] = pin, ws = A.warmSector(la, lo), t0 = A.T0(la, lo) + 4 * ws, iso0 = t0 > 0 ? t0 / 6.5 : 0;
  const rows = LEVELS.map(([n, z]) => { const [u, v] = A.wind(la, lo, z + .01); return `<tr><td>${n}</td><td>${dirOf(u, v)}°/${Math.round(Math.hypot(u, v) * KT)} kt</td><td>${Math.round(A.Tz(la, lo, z, ws))}°</td><td>${Math.round(A.RH(la, lo, z))} %</td></tr>`; }).join('');
  const by = {}; for (const c of clouds.near(la, lo, 150)) { const b = by[c.type] ??= [1e9, 0]; b[0] = Math.min(b[0], c.base ?? c.z); b[1] = Math.max(b[1], c.top ?? c.z); }
  const cl = Object.entries(by).sort((a, b) => a[1][0] - b[1][0]).map(([k, [b, t]]) => `<tr><td>${TYPES[k].n}</td><td>${fl(b)}</td><td>${fl(t + .3)}</td></tr>`).join('');
  const fi = A.frontInfo(la, lo), fname = { cold: 'front froid', warm: 'front chaud', occl: 'occlusion' };
  let tm = 'Ciel peu nuageux, pas de phénomène significatif.';
  if (by.CB) tm = `<b>CB ISOL/EMBD ${ft(by.CB[0])}/${ft(by.CB[1] + .3)}</b> · averses, orage possible, grêle · givrage fort · turbulence forte`;
  else if (by.NS) tm = `<b>NS ${ft(by.NS[0])}/${ft(by.NS[1] + .3)}</b> · pluie continue · givrage modéré au-dessus de l'iso 0 °C`;
  else if (by.AS) tm = `<b>AS ${ft(by.AS[0])}/${ft(by.AS[1] + .3)}</b> · ciel voilé, pluie faible possible`;
  else if (Object.keys(by).length) { const k = by.ST ? 'ST' : by.SC ? 'SC' : by.CU ? 'CU' : 'CI'; tm = `<b>${k} ${ft(by[k][0])}/${ft(by[k][1] + .3)}</b>`; }
  panel(`<div class="kind">Colonne d'air</div><h2>${Math.abs(la).toFixed(1)}° ${la >= 0 ? 'N' : 'S'} · ${Math.abs(lo).toFixed(1)}° ${lo >= 0 ? 'E' : 'W'}</h2>
  <p>Pression mer <b>${Math.round(A.P(la, lo))} hPa</b> · iso 0 °C <b>${iso0 ? fl(iso0) : 'au sol'}</b> · tropopause <b>${fl(A.ztrop(la))}</b> · 500 hPa à <b>${Math.round(A.Z500(la, lo) * 1000)} m</b>${fi.d < 600 ? ` · ${fname[fi.f.type]} à ${Math.round(fi.d / 10) * 10} km` : ''}${ws > .3 ? ' · secteur chaud' : ''}</p>
  <table><thead><tr><th>Niveau</th><th>Vent</th><th>T</th><th>HR</th></tr></thead><tbody>${rows}</tbody></table>
  ${cl ? `<p style="margin-top:10px"><b>Nuages dans un rayon de 150 km</b></p><table><thead><tr><th>Genre</th><th>Base</th><th>Sommet</th></tr></thead><tbody>${cl}</tbody></table>` : ''}
  <div class="temsi">Lecture façon TEMSI : ${tm}</div>`);
}
function buildPin() {
  pinL.removeAll(); pinP.removeAll(); if (!pin) return; const [la, lo] = pin;
  pinP.add({ positions: [pos(la, lo, 0), pos(la, lo, 13.7)], width: 2, material: colMat(theme().ink) });
  for (const [n, z] of LEVELS.slice(1)) pinL.add({ text: n, position: pos(la, lo, z), font: '600 12px "Red Hat Text",sans-serif', fillColor: C.Color.fromCssColorString(theme().ink), outlineColor: C.Color.fromCssColorString(theme().halo), outlineWidth: 3, style: C.LabelStyle.FILL_AND_OUTLINE, horizontalOrigin: C.HorizontalOrigin.LEFT, pixelOffset: new C.Cartesian2(8, 0) });
  const t0 = A.T0(la, lo) + 4 * A.warmSector(la, lo); if (t0 > 0) pinL.add({ text: '0 °C', position: pos(la, lo, t0 / 6.5), font: '700 12px "Red Hat Text",sans-serif', fillColor: C.Color.fromCssColorString('#0d7f86'), outlineColor: C.Color.WHITE, outlineWidth: 3, style: C.LabelStyle.FILL_AND_OUTLINE, horizontalOrigin: C.HorizontalOrigin.RIGHT, pixelOffset: new C.Cartesian2(-8, 0) });
}
function explain(key, extra = '') {
  const e = EXPLAIN[key]; if (!e) return false;
  panel(`<div class="kind">${e.kind}</div><h2>${e.t}</h2>${extra}${e.p.map(x => `<p>${x}</p>`).join('')}${e.temsi ? `<div class="temsi">Sur la TEMSI : ${e.temsi}</div>` : ''}`); return true;
}
const handler = new C.ScreenSpaceEventHandler(scene.canvas);
handler.setInputAction(ev => {
  const picked = scene.pick(ev.position), id = picked && (picked.id ?? picked.primitive?.id);
  if (id && id.ex) { let extra = ''; if (id.ex === 'D' || id.ex === 'A') extra = `<p><b>${Math.round(id.p)} hPa</b> au centre.</p>`; if (id.ex === 'isobar') extra = `<p>Cette isobare : <b>${id.lv} hPa</b>.</p>`; if (explain(id.ex, extra)) return; }
  // nuage le plus proche à l'écran
  let best = null, bd = 28;
  for (const it of clouds.items) { if (it.a < .5) continue; const q = pos(it.lat, it.lon, it.z); const s = C.SceneTransforms.worldToWindowCoordinates(scene, q); if (!s) continue; const d = Math.hypot(s.x - ev.position.x, s.y - ev.position.y); if (d < bd && occl().isPointVisible(q)) { bd = d; best = it; } }
  if (best) { const T = TYPES[best.type]; explain('cloud_' + best.type, `<p>Ce nuage : de <b>${fl(best.base ?? best.z)}</b> à <b>${fl((best.top ?? best.z) + .3)}</b>. Animation : ${T.anim}.</p>`); return; }
  const c = cam.pickEllipsoid(ev.position); if (!c) return; const g = C.Cartographic.fromCartesian(c); pin = [g.latitude / D2R, g.longitude / D2R]; buildPin(); showColumn();
}, C.ScreenSpaceEventType.LEFT_CLICK);

/* ---------- leçons ---------- */
const LESSONS = [
  { n: 'Circulation générale', cam: { lat: 12, lon: 40, range: 2.2e7, pitch: -90, head: 0 }, chart: 'all', field: 'temp', L: { cells: true, jets: true, wind: true, clouds: true, iso: true, surf: false, fronts: true, z500: false, prel: false },
    h: `<p>L'équateur reçoit plus d'énergie solaire que les pôles. L'atmosphère rééquilibre cet excès avec trois cellules par hémisphère : <b>Hadley</b> (0–30°), <b>Ferrel</b> (30–60°) et <b>polaire</b> (60–90°).</p><p>L'air monte à la <b>ZCIT</b>, redescend vers 30° et forme les <b>anticyclones subtropicaux</b> comme celui des Açores. Au sol, les alizés soufflent de l'est sous la cellule de Hadley, et les vents d'ouest dominent aux latitudes moyennes.</p>` },
  { n: 'Perturbation et fronts', cam: { lat: 47, lon: -24, range: 2.6e6, pitch: -32, head: 20 }, chart: 'all', field: 'none', t: 30, L: { cells: false, surf: true, fronts: true, clouds: true, iso: true, wind: false, jets: false, z500: false, prel: false },
    h: `<p>Le <b>front chaud</b> (rouge) est une surface en pente douce, environ 1/150 : l'air chaud glisse dessus et donne, de loin en près, cirrus, altostratus puis nimbostratus et une pluie continue.</p><p>Le <b>front froid</b> (bleu) est plus raide, environ 1/50 : l'air froid soulève brutalement l'air chaud et forme une ligne de <b>cumulonimbus</b>. Entre les deux, le <b>secteur chaud</b>.</p><p>Avance le temps : le front froid rattrape le front chaud et forme l'<b>occlusion</b> (violet).</p>` },
  { n: 'Creux et dorsales', cam: { lat: 40, lon: -35, range: 9e6, pitch: -40, head: 0 }, chart: 'w180', field: 'none', L: { z500: true, prel: false, jets: true, wind: true, clouds: false, surf: false, fronts: true, iso: true, cells: false },
    h: `<p>La nappe colorée est la <b>surface 500 hPa</b> (vers FL180), relief accentué 4 fois. Elle descend dans les <b>thalwegs</b> (air froid, en bleu) et monte dans les <b>dorsales</b> (air chaud, en rouge).</p><p>Le vent d'altitude suit les isohypses et souffle d'autant plus fort que la pente est raide : c'est là que passe le <b>jet</b>. Une dépression au sol se creuse quand elle se trouve à l'avant (à l'est) d'un thalweg d'altitude.</p>` },
  { n: 'Courants-jets', cam: { lat: 40, lon: -40, range: 8e6, pitch: -50, head: 0 }, chart: 'w340', field: 'wind', L: { jets: true, wind: true, cells: false, clouds: false, surf: false, fronts: true, iso: false, z500: false, prel: false },
    h: `<p>Le <b>jet polaire</b> se trouve vers le FL300–FL350, sous la tropopause, au-dessus du front polaire où le contraste de température est le plus fort. Il dépasse souvent 100 kt, et 200 kt en hiver.</p><p>Le <b>jet subtropical</b> est plus haut (vers le FL390). Les bords du jet sont des zones de <b>turbulence en air clair</b> (CAT).</p>` },
  { n: 'Du 3D à la TEMSI', cam: { lat: 47, lon: -4, range: 1.8e6, pitch: -40, head: 10 }, chart: 'temsiF', field: 'none', t: 40, L: { fronts: true, surf: true, clouds: true, iso: true, wind: true, jets: false, cells: false, z500: false, prel: false },
    h: `<p>La TEMSI France couvre la tranche du sol au FL150 : seuls les nuages de cette tranche restent nets.</p><p>Chaque masse nuageuse y est notée par son genre, sa base et son sommet en centaines de pieds, par exemple <b>CB 020/380</b>, avec l'iso 0 °C, le givrage et la turbulence. Touche le sol près du front froid puis dans le secteur chaud et compare.</p>` },
  { n: 'Comparer les modèles', cam: { lat: 52, lon: -14, range: 5e6, pitch: -70, head: 0 }, chart: 'all', field: 'pmer', t: 60, L: { spread: true, iso: true, fronts: true, clouds: false, wind: false, surf: false, jets: false, cells: false, z500: false, prel: false },
    h: `<p>Chaque modèle place la dépression un peu différemment, et l'écart grandit avec l'échéance : c'est l'incertitude de la prévision.</p><p><b>AROME</b> (1,3 km) ne couvre que l'Europe de l'Ouest. <b>ARPEGE</b>, <b>IFS</b>, <b>GFS</b> et <b>ICON</b> couvrent tout le globe.</p>` },
];
function flyTo(c) { cam.flyToBoundingSphere(new C.BoundingSphere(C.Cartesian3.fromDegrees(c.lon, c.lat, 0), 1), { offset: new C.HeadingPitchRange(c.head * D2R, c.pitch * D2R, c.range), duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2 }); }
function lesson(i) { const l = LESSONS[i]; Object.assign(S.L, l.L); S.chart = l.chart; S.field = l.field; if (l.t != null) S.t = l.t; pin = null; buildPin(); syncUI(); rebuild(); flyTo(l.cam);
  [...$('lessons').children].forEach((b, k) => b.setAttribute('aria-current', k === i)); panel(`<div class="kind">Leçon</div><h2>${l.n}</h2>${l.h}`); }

/* ---------- interface ---------- */
const BASE = new Date(Date.UTC(2026, 11, 11, 0));
function syncUI() {
  $('model').value = S.model; $('chart').value = S.chart; $('field').value = S.field; $('base').value = S.base;
  const m = A.MODELS[S.model]; $('time').max = m.reach; if (S.t > m.reach) S.t = m.reach; $('time').value = S.t;
  const d = new Date(BASE.getTime() + S.t * 36e5);
  $('whenT').textContent = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }) + ' ' + String(d.getUTCHours()).padStart(2, '0') + ' UTC';
  $('whenR').textContent = `${m.n} · réseau 00 UTC · échéance +${S.t} h`;
  $('layers').innerHTML = LAYERS.map(([k, n]) => `<button class="chip" data-k="${k}" aria-pressed="${S.L[k]}">${n}</button>`).join('');
  clouds.setBand(CHARTS[S.chart].z0, CHARTS[S.chart].z1);
}
$('cloudKey').innerHTML = Object.entries(TYPES).map(([k, t]) => `<button data-c="${k}" aria-pressed="false"><b>${k}</b><span>${t.n} · ${t.anim}</span></button>`).join('');
$('cloudKey').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.c, on = clouds.only !== k; clouds.setOnly(on ? k : null);
  [...$('cloudKey').children].forEach(x => x.setAttribute('aria-pressed', on && x === b)); if (on) explain('cloud_' + k); };
$('lessons').innerHTML = LESSONS.map((l, i) => `<button data-i="${i}">${l.n}</button>`).join('');
$('lessons').onclick = e => { const b = e.target.closest('button'); if (b) lesson(+b.dataset.i); };
$('layers').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; S.L[b.dataset.k] = !S.L[b.dataset.k]; syncUI(); rebuild(); };
$('model').onchange = e => { S.model = e.target.value; syncUI(); rebuild(); };
$('chart').onchange = e => { S.chart = e.target.value; syncUI(); buildField(); for (const p of part) spawn(p); };
$('field').onchange = e => { S.field = e.target.value; buildField(); };
$('base').onchange = e => { S.base = e.target.value; setBase(); rebuild(); };
$('ignOk').onclick = () => { try { localStorage.setItem('ignKey', $('ignKey').value.trim()); } catch {} setBase(); rebuild(); };
let tq = null; $('time').oninput = e => { S.t = +e.target.value; syncUI(); clearTimeout(tq); tq = setTimeout(rebuild, 80); };
$('exa').oninput = e => { S.EX = +e.target.value; $('exaV').textContent = '×' + S.EX; clearTimeout(tq); tq = setTimeout(rebuild, 120); };
let playing = null; $('play').onclick = () => { if (playing) { clearInterval(playing); playing = null; $('play').textContent = '▶'; return; } $('play').textContent = '❚❚';
  playing = setInterval(() => { S.t = (S.t + 1) % (A.MODELS[S.model].reach + 1); syncUI(); rebuild(); }, 700); };
$('toggleCtl').onclick = () => { const o = $('ctl').classList.toggle('open'); $('toggleCtl').setAttribute('aria-expanded', o); };

function rebuild() {
  A.setScenario(S.t, S.model); clearPrims();
  buildIso(); buildFronts(); buildJets(); buildRelief(); buildCells(); buildField();
  clouds.EX = S.EX; clouds.show = S.L.clouds; clouds.build(); clouds.setBand(CHARTS[S.chart].z0, CHARTS[S.chart].z1);
  if (pin) { buildPin(); showColumn(); }
}

/* ---------- démarrage ---------- */
setBase(); syncUI(); rebuild();
cam.lookAt(C.Cartesian3.fromDegrees(-14, 47), new C.HeadingPitchRange(0, -48 * D2R, MOBILE ? 7.5e6 : 5.5e6)); cam.lookAtTransform(C.Matrix4.IDENTITY); updView();
let last = performance.now(), t0 = last, fr = 0;
scene.preRender.addEventListener(() => { const now = performance.now(), dt = (now - last) / 1000; last = now; clouds.update((now - t0) / 1000, dt, view); if (!MOBILE || (fr++ & 1)) stepWind(MOBILE ? dt * 2 : dt); });
$('loading').remove();
window.__app = { S, rebuild, lesson, scene, cam, clouds };
