/* ============================== osobní auta: plynulá karoserie z průřezů ============================== */
// Karoserie vzniká "loftem": podél délky auta (osa z, předek je -z) se skládají průřezy.
// Každý typ popisují křivky: top = horní hrana spodní části (kapota, bok pod okny, víko kufru),
// bot = spodní hrana, hw = poloviční šířka, roof = výška střechy (jen tam, kde je kabina).
// Z boků se vyříznou podběhy kol. Sklo, sloupky a střecha vznikají z druhého loftu nad bokem.
function mono(pts) {
  // monotónní kubická interpolace (bez přestřelů) přes body [z, hodnota]
  const n = pts.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return z => {
    if (z <= pts[0][0]) return pts[0][1]; if (z >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (i < n - 2 && z > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (z - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
const CAR_DEFS = {
  // liftback jako Octavie
  sedan: { L: 4.66, r: 0.32, ax: [-1.37, 1.32], doors: 4, lampY: -0.07,
    top: [[-2.33, 0.6], [-2.22, 0.72], [-1.95, 0.8], [-1.5, 0.86], [-0.98, 0.93], [0.2, 0.965], [1.6, 0.99], [2.12, 0.975], [2.28, 0.9], [2.33, 0.8]],
    bot: [[-2.33, 0.42], [-2.05, 0.3], [-1.6, 0.27], [1.6, 0.27], [2.1, 0.32], [2.33, 0.46]],
    hw: [[-2.33, 0.68], [-2.2, 0.8], [-1.95, 0.875], [-1.3, 0.905], [1.3, 0.905], [1.95, 0.88], [2.22, 0.82], [2.33, 0.72]],
    roof: [[-0.98, 0.93], [-0.55, 1.2], [-0.2, 1.405], [0.1, 1.45], [0.75, 1.45], [1.15, 1.38], [1.6, 1.15], [2.02, 0.98]] },
  // kombi
  wagon: { L: 4.69, r: 0.32, ax: [-1.37, 1.33], doors: 4, lampY: -0.07,
    top: [[-2.345, 0.6], [-2.24, 0.72], [-1.97, 0.8], [-1.52, 0.86], [-0.98, 0.93], [0.2, 0.965], [1.7, 0.99], [2.2, 0.985], [2.31, 0.92], [2.345, 0.82]],
    bot: [[-2.345, 0.42], [-2.07, 0.3], [-1.6, 0.27], [1.6, 0.27], [2.12, 0.32], [2.345, 0.46]],
    hw: [[-2.345, 0.68], [-2.22, 0.8], [-1.97, 0.875], [-1.3, 0.905], [1.3, 0.905], [2.0, 0.885], [2.26, 0.84], [2.345, 0.75]],
    roof: [[-0.98, 0.93], [-0.55, 1.2], [-0.2, 1.41], [0.1, 1.46], [1.75, 1.45], [2.02, 1.41], [2.16, 1.25], [2.25, 0.985]], rails: true },
  // hatchback jako Fabia
  hatch: { L: 4.1, r: 0.31, ax: [-1.27, 1.24], doors: 4, lampY: -0.07,
    top: [[-2.05, 0.62], [-1.95, 0.73], [-1.7, 0.81], [-1.3, 0.87], [-0.85, 0.94], [0.5, 0.975], [1.75, 1.0], [1.95, 0.97], [2.05, 0.86]],
    bot: [[-2.05, 0.42], [-1.8, 0.3], [-1.4, 0.27], [1.45, 0.27], [1.85, 0.32], [2.05, 0.46]],
    hw: [[-2.05, 0.69], [-1.92, 0.8], [-1.7, 0.865], [-1.1, 0.885], [1.2, 0.885], [1.8, 0.87], [1.98, 0.82], [2.05, 0.75]],
    roof: [[-0.85, 0.94], [-0.45, 1.2], [-0.1, 1.43], [0.25, 1.475], [1.45, 1.465], [1.72, 1.42], [1.86, 1.22], [1.96, 0.99]] },
  // SUV jako Karoq
  suv: { L: 4.55, r: 0.355, ax: [-1.35, 1.33], doors: 4, lampY: -0.09, rails: true,
    top: [[-2.27, 0.72], [-2.15, 0.85], [-1.9, 0.93], [-1.4, 0.99], [-0.85, 1.05], [0.5, 1.08], [1.8, 1.1], [2.15, 1.07], [2.27, 0.95]],
    bot: [[-2.27, 0.52], [-2.0, 0.4], [-1.6, 0.36], [1.6, 0.36], [2.0, 0.41], [2.27, 0.54]],
    hw: [[-2.27, 0.72], [-2.12, 0.84], [-1.9, 0.9], [-1.2, 0.92], [1.2, 0.92], [1.9, 0.9], [2.15, 0.85], [2.27, 0.77]],
    roof: [[-0.85, 1.05], [-0.45, 1.35], [-0.1, 1.6], [0.25, 1.665], [1.75, 1.65], [1.98, 1.59], [2.1, 1.38], [2.18, 1.1]] },
  // malé městské auto
  small: { L: 3.6, r: 0.29, ax: [-1.18, 1.17], doors: 4, lampY: -0.07,
    top: [[-1.8, 0.64], [-1.7, 0.75], [-1.45, 0.83], [-1.1, 0.89], [-0.7, 0.95], [0.6, 0.98], [1.55, 1.0], [1.72, 0.96], [1.8, 0.86]],
    bot: [[-1.8, 0.42], [-1.55, 0.3], [-1.2, 0.28], [1.2, 0.28], [1.6, 0.33], [1.8, 0.46]],
    hw: [[-1.8, 0.66], [-1.68, 0.76], [-1.45, 0.81], [-0.9, 0.82], [1.0, 0.82], [1.55, 0.8], [1.74, 0.76], [1.8, 0.7]],
    roof: [[-0.7, 0.95], [-0.3, 1.22], [0.0, 1.43], [0.3, 1.48], [1.3, 1.47], [1.55, 1.42], [1.66, 1.22], [1.74, 0.99]] },
  // dodávka (skříňová, okna jen v předních dveřích a vzadu)
  van: { L: 5.6, r: 0.36, ax: [-1.8, 1.75], doors: 2, lampY: -0.1, inset: 0.04, tumble: 0.08, panel: -0.12,
    top: [[-2.8, 0.74], [-2.68, 0.92], [-2.4, 1.06], [-1.95, 1.14], [-1.5, 1.2], [0.5, 1.22], [2.4, 1.24], [2.62, 1.6], [2.8, 1.6]],
    bot: [[-2.8, 0.44], [-2.55, 0.36], [-2.2, 0.34], [2.25, 0.34], [2.6, 0.38], [2.8, 0.44]],
    hw: [[-2.8, 0.84], [-2.66, 0.93], [-2.35, 0.98], [-1.6, 1.0], [2.6, 1.0], [2.8, 0.97]],
    roof: [[-1.5, 1.2], [-1.12, 1.72], [-0.86, 2.04], [-0.56, 2.3], [-0.2, 2.44], [0.4, 2.47], [2.6, 2.47], [2.72, 2.36], [2.78, 1.6]] },
};
const CAR_TYPES = CAR_DEFS;
function carType(type) {
  return cached('cartype:' + type, () => {
    const D = CAR_DEFS[type], T = { ...D, top: mono(D.top), bot: mono(D.bot), hw: mono(D.hw), roofF: mono(D.roof) };
    T.ra = D.r + 0.085; T.rz = [D.roof[0][0], D.roof[D.roof.length - 1][0]];
    T.roof = z => z < T.rz[0] || z > T.rz[1] ? -1 : T.roofF(z);
    T.W = 2 * Math.max(...D.hw.map(p => p[1])); T.xw = T.W / 2 - 0.135; T.roofY = Math.max(...D.roof.map(p => p[1]));
    T.ya = z => { let ya = T.bot(z); for (const az of D.ax) { const d = z - az; if (Math.abs(d) < T.ra) ya = Math.max(ya, D.r + Math.sqrt(T.ra * T.ra - d * d)); } return ya; };
    return T;
  });
}
// pravá polovina průřezu spodní části: [x, y, materiál úseku k dalšímu bodu] (0 lak, 1 plast, 2 sklo)
function carSection(T, z) {
  const yb = T.bot(z), yt = T.top(z), hw = T.hw(z), ya = T.ya(z), h = yt - ya;
  return [[0, yb, 1], [hw - 0.3, yb, 1, 1], [hw - 0.3, ya, 1, 1], [hw - 0.05, ya, 1, 1], [hw - 0.008, ya + 0.07, 0, 1], [hw, ya + 0.36 * h, 0], [hw - 0.008, ya + 0.72 * h, 0], [hw - 0.05, yt - 0.022, 0], [hw - 0.13, yt, 0], [0, yt + 0.012, 0]];
}
// x boku karoserie ve výšce y (mezi podběhem a horní hranou)
function carSideX(T, z, y) {
  const s = carSection(T, z).slice(3, 9);
  for (let i = 0; i < s.length - 1; i++) if (y >= s[i][1] && y <= s[i + 1][1]) { const t = (y - s[i][1]) / Math.max(1e-6, s[i + 1][1] - s[i][1]); return s[i][0] + (s[i + 1][0] - s[i][0]) * t; }
  return y < s[0][1] ? s[0][0] : s[s.length - 1][0];
}
function carGlass(T, z) {
  const yt = T.top(z), yr = T.roof(z), h = yr - yt; if (h <= 0.002) return null;
  const g0 = T.hw(z) - (T.inset ?? 0.13), g1 = g0 - (T.tumble ?? 0.16) * Math.min(1, h / 0.5);
  const sl = Math.abs(T.roof(Math.min(T.rz[1], z + 0.03)) - T.roof(Math.max(T.rz[0], z - 0.03))) / 0.06;
  return { pts: [[g0, yt], [g1, yr - 0.055], [Math.max(0.02, g1 - 0.055), yr], [0, yr + 0.014]], roofMat: sl > 0.45 ? 2 : 0 };
}
// sestaví loft z kruhů bodů; ring(z) vrací pole [x, y, mat, hard] po obvodu, closed = spojit poslední s prvním.
// hard = v tomto bodě je ostrá hrana (sousední plochy nesdílí normály)
function loftGeo(zs, ring, closed, caps) {
  const pos = [], idx = [[], [], []], rings = zs.map(z => ring(z)), K = rings[0].length;
  let n = 0; const vs = [], ve = [];
  for (let j = 0; j < zs.length; j++) {
    const a = [], e = [];
    for (let i = 0; i < K; i++) { const p = rings[j][i]; pos.push(p[0], p[1], zs[j]); e.push(n); if (p[3]) { pos.push(p[0], p[1], zs[j]); n++; } a.push(n); n++; }
    vs.push(a); ve.push(e);
  }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < K - (closed ? 0 : 1); i++) {
    const i2 = (i + 1) % K, m = rings[j][i][2]; if (m < 0) continue;
    const a = vs[j][i], b = ve[j][i2], c = ve[j + 1][i2], d = vs[j + 1][i];
    idx[m].push(a, b, c, a, c, d);
  }
  if (caps) for (const [j, flip] of [[0, false], [zs.length - 1, true]]) {
    const r = rings[j]; let cx = 0, cy = 0; for (const p of r) { cx += p[0]; cy += p[1]; } cx /= K; cy /= K;
    const cap = []; for (let i = 0; i < K; i++) { pos.push(r[i][0], r[i][1], zs[j]); cap.push(n++); }
    pos.push(cx, cy, zs[j]); const c = n++;
    for (let i = 0; i < K; i++) { const a = cap[i], b = cap[(i + 1) % K], m = r[i][2] === 1 ? 1 : 0; if (flip) idx[m].push(c, a, b); else idx[m].push(c, b, a); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const all = []; let st = 0;
  for (let m = 0; m < 3; m++) { for (const v of idx[m]) all.push(v); if (idx[m].length) g.addGroup(st, idx[m].length, m); st += idx[m].length; }
  g.setIndex(all); g.computeVertexNormals(); return g;
}
// otočí trojúhelníky, pokud normála v krajním bodě ve směru dir míří dovnitř
function orientGeo(g, _vi, dir) {
  const p = g.attributes.position, n = g.attributes.normal; let best = -1e9, vi = 0;
  for (let i = 0; i < p.count; i++) { const d = p.getX(i) * dir[0] + p.getY(i) * dir[1] + p.getZ(i) * dir[2]; if (d > best) { best = d; vi = i; } }
  if (n.getX(vi) * dir[0] + n.getY(vi) * dir[1] + n.getZ(vi) * dir[2] >= 0) return g;
  const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  g.index.needsUpdate = true; g.computeVertexNormals(); return g;
}
function carStations(T) {
  const L2 = T.L / 2, zs = new Set();
  for (let z = -L2; z <= L2 + 1e-6; z += 0.13) zs.add(+z.toFixed(3));
  for (const az of T.ax) for (let k = -8; k <= 8; k++) { const z = az + T.ra * k / 8; if (Math.abs(z) < L2 - 0.01) zs.add(+z.toFixed(3)); }
  for (const z of [T.rz[0], T.rz[1], T.rz[0] + 0.01, T.rz[1] - 0.01]) zs.add(+z.toFixed(3));
  for (let z = T.rz[0]; z < T.rz[1]; z += 0.1) zs.add(+z.toFixed(3));
  zs.add(-L2); zs.add(L2);
  return [...zs].filter(z => z >= -L2 && z <= L2).sort((a, b) => a - b);
}
function carBodyGeo(type) {
  return cached('g:car2:' + type, () => {
    const T = carType(type), zs = carStations(T), L2 = T.L / 2;
    // průřez kolem dokola: pravá strana zdola nahoru, pak levá shora dolů; konce se zúží a sníží
    const ring = z => {
      const out = Math.abs(z) > L2, s = carSection(T, Math.max(-L2, Math.min(L2, z)));
      const ym = (s[0][1] + s[9][1]) / 2, R = out ? s.map(p => [p[0] * 0.93, ym + (p[1] - ym) * 0.9, p[2], p[3]]) : s;
      const r = R.slice(0, 9).concat([[0, R[9][1], R[8][2]]]);
      for (let k = 8; k >= 1; k--) r.push([-R[k][0], R[k][1], R[k - 1][2], R[k][3]]);
      return r;
    };
    const zx = [-L2 - 0.03, ...zs, L2 + 0.03];
    const body = loftGeo(zx, ring, true, true);
    orientGeo(body, (zx.length >> 1) * 18 + 5, [1, 0, 0]);
    // kabina: okna, sloupky, střecha
    const gz = zs.filter(z => z >= T.rz[0] - 1e-6 && z <= T.rz[1] + 1e-6);
    const gring = z => {
      const q = carGlass(T, z) || { pts: [[T.hw(z) - 0.13, T.top(z)], [T.hw(z) - 0.13, T.top(z)], [T.hw(z) - 0.15, T.top(z)], [0, T.top(z)]], roofMat: 0 };
      const P = q.pts, rm = q.roofMat, sg = T.panel != null && z > T.panel ? 0 : 2;
      return [[-P[0][0], P[0][1], sg], [-P[1][0], P[1][1], 0, 1], [-P[2][0], P[2][1], rm, rm === 2 ? 1 : 0], [P[3][0], P[3][1], rm], [P[2][0], P[2][1], 0, rm === 2 ? 1 : 0], [P[1][0], P[1][1], sg, 1], [P[0][0], P[0][1], -1]];
    };
    const cab = loftGeo(gz, gring, false, false);
    orientGeo(cab, (gz.length >> 1) * 7 + 3, [0, 1, 0]);
    return { body, cab, T };
  });
}
// tenký pásek po boku karoserie (spáry dveří, lišty): body [x, y, z], šířka do strany w podél osy u
function ribbonGeo(pts, w, axis) {
  const pos = [], idx = [];
  pts.forEach((p, i) => { const o = axis === 'z' ? [0, 0, w / 2] : [0, w / 2, 0]; pos.push(p[0] - o[0], p[1] - o[1], p[2] - o[2], p[0] + o[0], p[1] + o[1], p[2] + o[2]); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function carTrimGeo(type) {
  return cached('g:car2trim:' + type, () => {
    const T = carType(type), geos = [];
    const zB = T.ax[0] + (T.ax[1] - T.ax[0]) * 0.47, zF = Math.max(T.rz[0] + 0.03, T.ax[0] + T.ra + 0.03), zR = T.ax[1] - T.ra - 0.02;
    for (const sx of [-1, 1]) {
      // spáry dveří
      for (const z of [zF, zB, zR]) {
        const y0 = T.ya(z) + 0.09, y1 = T.top(z) - 0.03, pts = [];
        for (let k = 0; k <= 8; k++) { const y = y0 + (y1 - y0) * k / 8; pts.push([sx * (carSideX(T, z, y) + 0.003), y, z]); }
        const g = ribbonGeo(pts, 0.011, 'z'); if (sx < 0) orientGeo(g, 0, [-1, 0, 0]); else orientGeo(g, 0, [1, 0, 0]); geos.push(g);
      }
      // B-sloupek (černý) a gumová lišta pod okny
      const bp = []; const q = carGlass(T, zB);
      if (q) { for (let k = 0; k <= 4; k++) { const t = k / 4, x = q.pts[0][0] + (q.pts[1][0] - q.pts[0][0]) * t + 0.006, y = q.pts[0][1] + (q.pts[1][1] - q.pts[0][1]) * t; bp.push([sx * x, y, zB]); } const g = ribbonGeo(bp, 0.085, 'z'); orientGeo(g, 0, [sx, 0, 0]); geos.push(g); }
      const lp = []; for (let z = T.rz[0] + 0.05; z <= T.rz[1] - 0.05; z += 0.08) lp.push([sx * (T.hw(z) - 0.125), T.top(z) + 0.016, z]);
      if (lp.length > 1) { const g = ribbonGeo(lp, 0.03, 'y'); orientGeo(g, 0, [sx, 0, 0]); geos.push(g); }
    }
    const m = mergeGeometries(geos.map(g => g.toNonIndexed()), false); geos.forEach(g => g.dispose()); m.computeVertexNormals(); return m;
  });
}
function rimTex() {
  return cached('t:rim2', () => {
    const [c, g] = makeCanvas(256, 256); g.fillStyle = '#1b1d20'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#5c6066'; g.beginPath(); g.arc(128, 128, 78, 0, Math.PI * 2); g.fill(); // brzdový kotouč
    g.fillStyle = '#2a2d31'; g.beginPath(); g.arc(128, 128, 30, 0, Math.PI * 2); g.fill();
    const sp = (a, col) => { g.save(); g.translate(128, 128); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(-15, -26); g.lineTo(15, -26); g.lineTo(26, -116); g.lineTo(-26, -116); g.closePath(); g.fill(); g.restore(); };
    for (let k = 0; k < 5; k++) { sp(k * Math.PI * 2 / 5, '#c9ced4'); sp(k * Math.PI * 2 / 5 + 0.04, 'rgba(255,255,255,0.18)'); }
    g.lineWidth = 12; g.strokeStyle = '#c3c8ce'; g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#7d838a'; g.beginPath(); g.arc(128, 128, 111, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#d6dadf'; g.beginPath(); g.arc(128, 128, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3b3f44'; for (let k = 0; k < 5; k++) { const a = k * Math.PI * 2 / 5 + Math.PI / 5; g.beginPath(); g.arc(128 + Math.sin(a) * 14, 128 - Math.cos(a) * 14, 2.6, 0, Math.PI * 2); g.fill(); }
    return toTex(c, false);
  });
}
function carAxleGeo(type) {
  return cached('g:car2axle:' + type, () => {
    const T = carType(type), r = T.r, w = 0.205, h = w / 2;
    const prof = [[r * 0.66, -h], [r * 0.9, -h], [r - 0.02, -h + 0.012], [r, -h + 0.04], [r, h - 0.04], [r - 0.02, h - 0.012], [r * 0.9, h], [r * 0.66, h], [r * 0.66, -h]].map(p => new THREE.Vector2(p[0], p[1]));
    const tire = new THREE.LatheGeometry(prof, 16).rotateZ(Math.PI / 2);
    const tires = mergeGeometries([tire.clone().translate(T.xw, 0, 0), tire.clone().translate(-T.xw, 0, 0)], false); tire.dispose();
    const disc = new THREE.CircleGeometry(r * 0.665, 16);
    const dR = disc.clone().rotateY(Math.PI / 2).translate(T.xw + h - 0.018, 0, 0), dL = disc.clone().rotateY(-Math.PI / 2).translate(-T.xw - h + 0.018, 0, 0); disc.dispose();
    const rims = mergeGeometries([dR, dL], false); dR.dispose(); dL.dispose();
    return { tires, rims };
  });
}
function carLamps(g, T, parked) {
  const L2 = T.L / 2, brake = parked ? mat(parked === 'brake' ? 'brakeOn' : 'brakeOff', { color: 0x4a0000, emissive: 0xff1a10, emissiveIntensity: parked === 'brake' ? 3.6 : 0.6 }) : new THREE.MeshStandardMaterial({ color: 0x4a0000, emissive: 0xff1a10, emissiveIntensity: 0.6, roughness: 0.3 });
  const indL = parked ? mat('indOff', { color: 0x553300, emissive: 0xff9a00, emissiveIntensity: 0 }) : new THREE.MeshStandardMaterial({ color: 0x553300, emissive: 0xff9a00, emissiveIntensity: 0 });
  const indR = parked ? indL : indL.clone();
  const zh = -L2 + 0.17, yh = T.top(zh) + T.lampY, zt = L2 - 0.13, yt = T.top(zt) + T.lampY - 0.01;
  const grille = CAR_TRIM(), chrome = mat('chrome', { color: 0xdfe3e8, metalness: 1, roughness: 0.18 });
  const pos = [], bm = [], im = { [-1]: [], [1]: [] };
  for (const sx of [-1, 1]) {
    const xh = sx * (T.hw(zh) - 0.26), xt = sx * (T.hw(zt) - 0.25);
    const hl = RB(g, 0.46, 0.1, 0.22, 0.04, M.head, xh, yh, zh, false, 1); hl.rotation.set(-0.1, sx * 0.34, 0);
    B(g, 0.5, 0.025, 0.2, chrome, xh, yh - 0.062, zh + 0.01, false).rotation.y = sx * 0.34;
    const tl = RB(g, 0.44, 0.11, 0.2, 0.04, brake, xt, yt, zt, false, 1); tl.rotation.y = -sx * 0.3; bm.push(tl);
    im[sx].push(B(g, 0.13, 0.07, 0.16, sx < 0 ? indL : indR, sx * (T.hw(zh + 0.1) - 0.07), yh, zh + 0.1, false));
    im[sx].push(B(g, 0.12, 0.06, 0.12, sx < 0 ? indL : indR, sx * (T.hw(zt) - 0.48), yt, zt + 0.05, false));
    bm.push(B(g, 0.1, 0.035, 0.03, brake, sx * (T.hw(L2) - 0.12), T.bot(L2) + 0.08, L2 + 0.03, false));
    pos.push([xh, yh, zh], [xt, yt, zt]);
  }
  // světla s vlastním (blikajícím) materiálem sloučit aspoň mezi sebou
  if (!parked) { mergeMeshes(g, bm); mergeMeshes(g, im[-1]); mergeMeshes(g, im[1]); }
  // maska chladiče a spodní sání
  const gw = Math.max(0.45, Math.min(0.78, 2 * (T.hw(-L2 + 0.05) - 0.5)));
  RB(g, gw, 0.13, 0.14, 0.04, grille, 0, yh - 0.01, -L2 + 0.03, false, 1);
  B(g, gw + 0.04, 0.02, 0.14, chrome, 0, yh + 0.065, -L2 + 0.035, false);
  B(g, Math.min(1.1, T.W * 0.6), 0.1, 0.14, grille, 0, T.bot(-L2) + 0.09, -L2 + 0.03, false);
  if (BUILD && BUILD.night) {
    const wm = cached('spr:w', () => new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff3d0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    const rm = cached('spr:r', () => new THREE.SpriteMaterial({ map: glowTex(), color: 0xff2a1a, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.7 }));
    for (let i = 0; i < pos.length; i++) { const p = pos[i], s = new THREE.Sprite(i % 2 ? rm : wm); s.scale.setScalar(i % 2 ? 0.8 : 1.6); s.position.set(p[0], p[1], p[2] + (i % 2 ? 0.12 : -0.12)); g.add(s); }
  }
  g.userData.blink = null;
  if (parked) { g.userData.setBrake = g.userData.setBlink = () => {}; return; }
  g.userData.setBrake = b => { brake.emissiveIntensity = b ? 3.6 : 0.6; };
  g.userData.setBlink = m => { g.userData.blink = m; };
  const prev = g.userData.tick;
  g.userData.tick = t => { const on = Math.floor(t * 2.7) % 2 === 0, m = g.userData.blink; indL.emissiveIntensity = (m === 'left' || m === 'hazard') && on ? 3.5 : 0; indR.emissiveIntensity = (m === 'right' || m === 'hazard') && on ? 3.5 : 0; if (prev) prev(t); };
  if (BUILD) BUILD.tickers.push(g);
}
const CAR_GLASS = () => cached('m:carglass', () => new THREE.MeshPhysicalMaterial({ color: 0x18222c, metalness: 0.1, roughness: 0.05, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.05 }));
const CAR_PLASTIC = () => mat('carplastic', { color: 0x1c1e21, roughness: 0.65 });
// karoserie rozdělená podle materiálů (lak / plast / sklo), aby se dala sloučit s drobnými díly stejného materiálu
function geoAddUV(g) { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }
function geoPart(geo, mi) {
  const idx = geo.index.array, map = new Map(), ni = [], keys = Object.keys(geo.attributes), out = {};
  for (const k of keys) out[k] = [];
  for (const gr of geo.groups) if (gr.materialIndex === mi) for (let i = gr.start; i < gr.start + gr.count; i++) {
    const v = idx[i]; let n = map.get(v);
    if (n === undefined) { n = map.size; map.set(v, n); for (const k of keys) { const a = geo.attributes[k]; for (let c = 0; c < a.itemSize; c++) out[k].push(a.array[v * a.itemSize + c]); } }
    ni.push(n);
  }
  const g = new THREE.BufferGeometry(); for (const k of keys) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], geo.attributes[k].itemSize)); g.setIndex(ni); return geoAddUV(g);
}
function carParts(type) {
  return cached('g:car2parts:' + type, () => { const { body, cab } = carBodyGeo(type); const parts = [0, 1, 2].map(mi => mergeGeometries([geoPart(body, mi), geoPart(cab, mi)])); parts.forEach(p => { p.userData.shared = true; }); return { parts }; });
}
const CAR_TRIM = () => mat('cartrim', { color: 0x0b0c0d, metalness: 0.3, roughness: 0.38 });
function makeCar(color, type, parked) {
  type = type || pick(['sedan', 'sedan', 'wagon', 'wagon', 'hatch', 'hatch', 'suv', 'small']);
  const { T } = carBodyGeo(type), g = new THREE.Group(), paint = paintMat(color), glass = CAR_GLASS(), plastic = CAR_PLASTIC();
  carParts(type).parts.forEach((pg, i) => { const m = new THREE.Mesh(pg, [paint, plastic, glass][i]); m.castShadow = i !== 2; m.receiveShadow = true; g.add(m); });
  const tg = carTrimGeo(type); geoAddUV(tg);
  const trim = new THREE.Mesh(tg, CAR_TRIM()); g.add(trim);
  // kola po nápravách (obě kola nápravy se točí spolu)
  const ax = carAxleGeo(type), rimM = cached('m:rim2', () => new THREE.MeshStandardMaterial({ map: rimTex(), metalness: 0.55, roughness: 0.38 })), axles = [];
  for (const az of T.ax) { const a = new THREE.Group(); a.position.set(0, T.r, az); const t = new THREE.Mesh(ax.tires, M.tire); t.castShadow = true; a.add(t, new THREE.Mesh(ax.rims, rimM)); g.add(a); axles.push(a); }
  g.userData.anim = (v, dt) => { for (const a of axles) a.rotation.x -= v * dt / T.r; };
  // zrcátka, kliky, anténa, výfuk, lišty na střeše
  const zm = T.rz[0] + 0.26, ym = T.top(zm) + 0.065;
  for (const sx of [-1, 1]) {
    RB(g, 0.19, 0.115, 0.1, 0.04, paint, sx * (T.hw(zm) + 0.06), ym, zm, false, 1);
    B(g, 0.16, 0.085, 0.01, glass, sx * (T.hw(zm) + 0.07), ym, zm + 0.051, false);
    B(g, 0.16, 0.05, 0.09, plastic, sx * (T.hw(zm) - 0.06), ym - 0.035, zm + 0.02, false);
    const zB = T.ax[0] + (T.ax[1] - T.ax[0]) * 0.47;
    for (const z of [zB - 0.3, T.ax[1] - T.ra - 0.3]) { const y = T.top(z) - 0.11; B(g, 0.03, 0.035, 0.15, paint, sx * (carSideX(T, z, y) + 0.012), y, z, false); }
    if (T.rails) B(g, 0.04, 0.05, (T.rz[1] - T.rz[0]) * 0.55, plastic, sx * 0.55, T.roofY + 0.035, (T.rz[0] + T.rz[1]) / 2 + 0.25, false);
  }
  B(g, 0.05, 0.05, 0.13, plastic, 0, T.roofY + 0.03, T.rz[1] - 0.55, false);
  const ex = new THREE.Mesh(cylG, CAR_TRIM()); ex.scale.set(0.035, 0.14, 0.035); ex.rotation.x = Math.PI / 2; ex.position.set(0.48, T.bot(T.L / 2) - 0.02, T.L / 2 - 0.04); g.add(ex);
  carLamps(g, T, parked);
  const pm = plateMat((Math.random() * 10) | 0);
  for (const [z, ry, y] of [[-T.L / 2 - 0.04, Math.PI, T.bot(-T.L / 2) + 0.17], [T.L / 2 + 0.042, 0, T.top(T.L / 2 - 0.05) - 0.17]]) { const pl = new THREE.Mesh(vPlane, pm); pl.scale.set(0.52, 0.115, 1); pl.position.set(0, y, z); pl.rotation.y = ry; g.add(pl); }
  g.userData.dims = { L: T.L, W: T.W, roofY: T.roofY, type };
  mergeLocal(g);
  return g;
}
