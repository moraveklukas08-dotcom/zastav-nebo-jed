/* ============================== detaily budov a ulic ============================== */
// Rám průčelí: skupina na ulici přivrácené straně domu; lokálně x = podél fasády, y nahoru, z ven do ulice.
function facadeFrame(G, face, xc, z, xw, zd) {
  const f = new THREE.Group();
  if (face === 'x-') { f.position.set(xc - xw / 2, 0, z); f.rotation.y = -Math.PI / 2; }
  else if (face === 'x+') { f.position.set(xc + xw / 2, 0, z); f.rotation.y = Math.PI / 2; }
  else if (face === 'z+') { f.position.set(xc, 0, z + zd / 2); }
  else { f.position.set(xc, 0, z - zd / 2); f.rotation.y = Math.PI; }
  G.add(f); return { f, A: face[0] === 'x' ? zd : xw };
}
const AWN_COLS = [['#b3261e', '#f3efe6'], ['#1f5b3a', '#f3efe6'], ['#1f3a5f', '#e9e4d8'], ['#c98a1b', '#3a2a1a'], ['#6c2a4a', '#f0e6ea'], ['#2d2d2d', '#d8d2c4']];
function awningMat(i) {
  return cached('m:awn' + i, () => {
    const [c1, c2] = AWN_COLS[i % AWN_COLS.length], [c, g] = makeCanvas(128, 16);
    for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? c2 : c1; g.fillRect(k * 16, 0, 16, 16); }
    return new THREE.MeshStandardMaterial({ map: toTex(c), roughness: 0.85, side: THREE.DoubleSide });
  });
}
function facadeDetails(G, face, xc, z, xw, zd, h, gf, style, ci) {
  const { f, A } = facadeFrame(G, face, xc, z, xw, zd), tiles = Math.max(1, Math.round(A / 3)), tw = A / tiles;
  const sill = mat('sill', { color: 0xe4ded0, roughness: 0.8 }), tx = i => -A / 2 + (i + 0.5) * tw;
  if (style === 'panel') {
    // lodžie ve dvou sloupcích, vstup se stříškou
    const acc = mat('loggia' + ci, { color: new THREE.Color(PANEL_ACC[ci % PANEL_ACC.length]).getHex(), roughness: 0.8 }), cols = tiles > 3 ? [1, tiles - 2] : [0];
    for (let fl = 1; fl < Math.floor(h / 3); fl++) for (const i of cols) {
      const x = tx(i), y = fl * 3;
      B(f, tw * 0.92, 0.14, 1.1, M.concrete, x, y + 0.07, 0.55, false);
      B(f, tw * 0.92, 1.0, 0.07, acc, x, y + 0.64, 1.07, false);
      for (const sx of [-1, 1]) B(f, 0.07, 2.9, 1.1, M.concrete, x + sx * tw * 0.46, y + 1.45, 0.55, false);
    }
    const ex = tx((tiles / 2) | 0);
    B(f, 3.2, 0.2, 1.7, M.concrete, ex, 2.85, 0.85); B(f, 1.7, 2.4, 0.06, mat('entrydoor', { color: 0x3a4650, metalness: 0.4, roughness: 0.35 }), ex, 1.2, 0.03, false);
    return;
  }
  // parapety pod okny, u klasických domů i římsy mezi patry
  const fl = Math.floor((h - gf) / 3);
  for (let k = 0; k < fl; k++) {
    const y = gf + k * 3;
    for (let i = 0; i < tiles; i++) B(f, Math.min(1.25, tw * 0.42), 0.07, 0.16, sill, tx(i), y + 0.8, 0.08, false);
    if (style === 'classic') B(f, A, 0.13, 0.09, sill, 0, y + 0.02, 0.045, false);
  }
  // vchodové dveře v přízemí mezi výlohami, markýzy nad částí výloh
  const dx = tiles > 1 ? -A / 2 + tw * (1 + ((Math.random() * (tiles - 1)) | 0)) : -A / 2 + 0.9;
  B(f, 1.25, 2.5, 0.08, mat('shopdoor' + (ci % 3), { color: [0x3b2a1e, 0x2a2d33, 0x23395b][ci % 3], roughness: 0.55 }), dx, 1.25, 0.04, false);
  B(f, 1.45, 0.12, 0.12, sill, dx, 2.56, 0.06, false);
  if (chance(0.45)) {
    const am = awningMat((Math.random() * AWN_COLS.length) | 0), n = Math.min(tiles, 1 + ((Math.random() * 2) | 0)), i0 = (Math.random() * (tiles - n + 1)) | 0;
    const W = n * tw - 0.4, x = -A / 2 + (i0 + n / 2) * tw;
    const a = B(f, W, 0.03, 1.45, am, x, 3.0, 0.64, true); a.rotation.x = 0.42;
    B(f, W, 0.26, 0.03, am, x, 2.58, 1.3, false);
  }
}
/* ---------- sedící lidé (kavárna, lavička) ---------- */
function makeSitter(o = {}) {
  const p = makePerson({ pose: 'ride', backpack: false, umbrella: null, ...o }), b = p.userData.bones;
  seatRider(p, { hip: [0.53, 0], foot: [0.0, -0.4], grip: [0.68, -0.32], lean: -0.05 });
  for (const [u, f, sx] of [[b.uaL, b.faL, -1], [b.uaR, b.faR, 1]]) { u.rotation.x = 0.35; u.rotation.z = sx * 0.1; f.rotation.x = 0.9; }
  const s0 = rand(0, 9); let look = 0, to = 0, lt = 0, sip = 0;
  p.userData.tick = t => {
    if (t > lt) { lt = t + rand(1.5, 5); to = chance(0.4) ? 0 : rand(-0.9, 0.9); sip = chance(0.25) ? t + 1.6 : 0; }
    look += (to - look) * 0.04; b.head.rotation.y = look; b.spine.rotation.x = 0.05 + 0.012 * Math.sin(t * 1.6 + s0);
    const lift = sip && t < sip ? Math.sin((sip - t) / 1.6 * Math.PI) : 0; b.faR.rotation.x = 0.9 + lift * 0.9; b.uaR.rotation.x = 0.35 + lift * 0.2;
  };
  if (BUILD) BUILD.tickers.push(p);
  return p;
}
function chair(G, x, z, rot) { const g = new THREE.Group(), m = mat('cafechair', { color: 0x2b2e31, metalness: 0.5, roughness: 0.45 }); B(g, 0.42, 0.04, 0.42, m, 0, 0.45, 0, false); B(g, 0.42, 0.42, 0.04, m, 0, 0.68, 0.2, false); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.03, 0.45, 0.03, m, sx * 0.18, 0.225, sz * 0.18, false); g.position.set(x, 0, z); g.rotation.y = rot; G.add(g); return g; }
function cafeTerrace(G, side, s, n = 2) {
  const g = new THREE.Group(); g.position.set(side * 6.75, 0.15, Z(s)); G.add(g);
  const top = mat('cafetable', { color: 0xe8e4dc, roughness: 0.5 }), leg = mat('cafechair', { color: 0x2b2e31, metalness: 0.5, roughness: 0.45 });
  const pc = pick([0xb3261e, 0x1f5b3a, 0xefe9dc, 0x1f3a5f]), pm = mat('parasol' + pc, { color: pc, roughness: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < n; i++) {
    const zt = (i - (n - 1) / 2) * 2.2;
    const t = new THREE.Mesh(cylG, top); t.scale.set(0.38, 0.04, 0.38); t.position.set(0, 0.74, zt); g.add(t); B(g, 0.05, 0.72, 0.05, leg, 0, 0.36, zt, false);
    for (const dz of [-0.62, 0.62]) {
      chair(g, 0, zt + dz, dz < 0 ? Math.PI : 0);
      if (chance(0.55 * Q.detail)) { const p = makeSitter(); p.position.z = zt + dz * 1.05; p.rotation.y = dz < 0 ? Math.PI : 0; g.add(p); }
    }
    if (i % 2 === 0) { const u = new THREE.Mesh(cached('g:parasol', () => new THREE.ConeGeometry(1.25, 0.45, 8, 1, true)), pm); u.position.set(0, 2.3, zt + 1.1); u.castShadow = true; g.add(u); B(g, 0.04, 2.2, 0.04, leg, 0, 1.1, zt + 1.1, false); }
  }
}
function bikeStand(G, side, s) {
  const g = new THREE.Group(); g.position.set(side * 7.0, 0.15, Z(s)); G.add(g);
  const st = mat('steel', { color: 0xb5bcc2, metalness: 0.75, roughness: 0.32 });
  for (let i = 0; i < 3; i++) { const a = B(g, 0.04, 0.7, 0.04, st, 0, 0.35, -1 + i, false); const b2 = B(g, 0.04, 0.04, 0.6, st, 0, 0.7, -1 + i, false); a.position.z -= 0.3; b2.position.z -= 0; B(g, 0.04, 0.7, 0.04, st, 0, 0.35, -1 + i + 0.3, false); }
  for (let i = 0; i < 3; i++) if (chance(0.6)) {
    const b = new THREE.Group(), fm = mat('bikeframe' + i, { color: pick([0x1f7ac4, 0xc0392b, 0x1a1a1a, 0x27ae60, 0xecf0f1]), metalness: 0.5, roughness: 0.4 });
    const tor = cached('g:biketire', () => new THREE.TorusGeometry(0.34, 0.035, 8, 24).rotateY(Math.PI / 2));
    for (const z of [-0.55, 0.55]) { const w = new THREE.Mesh(tor, M.tire); w.position.set(0, 0.36, z); b.add(w); }
    B(b, 0.04, 0.04, 1.0, fm, 0, 0.62, 0, false); B(b, 0.04, 0.5, 0.04, fm, 0, 0.62, 0.18, false).rotation.x = -0.3; B(b, 0.04, 0.5, 0.04, fm, 0, 0.66, -0.48, false).rotation.x = 0.25;
    B(b, 0.48, 0.03, 0.03, M.dark, 0, 0.95, -0.52, false); B(b, 0.12, 0.05, 0.24, M.black, 0, 0.9, 0.24, false);
    b.position.set(-side * 0.7, 0, -1 + i); b.rotation.y = side * Math.PI / 2; g.add(b);
  }
}
function posterTex() {
  return cached('t:posters', () => {
    const [c, g] = makeCanvas(256, 128); g.fillStyle = '#e8e2d2'; g.fillRect(0, 0, 256, 128);
    const T = ['KONCERT', 'DIVADLO', 'CIRKUS', 'VÝSTAVA', 'KINO', 'FESTIVAL', 'PLES', 'JARMARK'];
    for (let i = 0; i < 6; i++) { const x = (i % 3) * 85 + 3, y = (i / 3 | 0) * 64 + 3; g.fillStyle = `hsl(${(Math.random() * 360) | 0},55%,${35 + Math.random() * 25}%)`; g.fillRect(x, y, 79, 58); g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText(pick(T), x + 40, y + 22); g.fillRect(x + 12, y + 32, 55, 3); g.fillRect(x + 18, y + 40, 43, 3); }
    const t = toTex(c); t.wrapS = THREE.RepeatWrapping; return t;
  });
}
function adColumn(G, x, s) {
  const g = new THREE.Group(); g.position.set(x, 0.15, Z(s)); G.add(g);
  const body = new THREE.Mesh(cached('g:adcol', () => new THREE.CylinderGeometry(0.55, 0.55, 2.6, 18, 1, true)), cached('m:adcol', () => new THREE.MeshStandardMaterial({ map: posterTex(), roughness: 0.8 })));
  body.position.y = 1.55; body.castShadow = true; g.add(body);
  const cap = new THREE.Mesh(cylG, M.dark); cap.scale.set(0.66, 0.2, 0.66); cap.position.y = 2.95; g.add(cap);
  const top = new THREE.Mesh(cached('g:adtop', () => new THREE.ConeGeometry(0.5, 0.45, 18)), M.dark); top.position.y = 3.27; g.add(top);
  const base = new THREE.Mesh(cylG, M.concrete); base.scale.set(0.6, 0.25, 0.6); base.position.y = 0.12; g.add(base);
}
function streetPlanter(G, x, s) { B(G, 1.3, 0.55, 0.6, M.concrete, x, 0.42, Z(s)); bushes(G, [[x, s, 0.42]]); }
// vybavení chodníků ve městě mimo křižovatky; zabraná místa zapíše do sc.occ (kvůli stojícím chodcům)
function cityDecor(sc, XS, len, avoid = []) {
  const G = sc.group, gaps = XS.map(x => [x - 28, x + 28]).concat(avoid.map(x => [x - 16, x + 16])), occ = sc.occ = sc.occ || [];
  const free = s => { const t = ((s - 12) % 15 + 15) % 15, l = ((s - 13) % 32 + 32) % 32; return t > 3.5 && t < 11.5 && l > 3 && l < 29; };
  for (const [a, b] of segs(20, Math.min(len, 380), gaps)) for (const side of [-1, 1]) {
    for (let s = a + rand(4, 14); s < b - 6; s += rand(16, 34)) {
      if (!free(s) || occ.some(o => o[0] === side && Math.abs(o[1] - s) < 4) || !chance(Q.detail)) continue;
      const k = pickW({ cafe: 0.28, bike: 0.24, ad: 0.14, plant: 0.2, none: 0.14 });
      if (k === 'cafe') { if (!free(s - 2.3) || !free(s + 2.3)) continue; cafeTerrace(G, side, s, 2); occ.push([side, s, 3.5]); }
      else if (k === 'bike') { bikeStand(G, side, s); occ.push([side, s, 2]); }
      else if (k === 'ad') { adColumn(G, side * 6.9, s); occ.push([side, s, 1]); }
      else if (k === 'plant') { streetPlanter(G, side * 7.0, s); occ.push([side, s, 1]); }
    }
  }
}
/* ---------- obec: zahrady, vjezdy ---------- */
function laundryLine(G, x, s, rot) {
  const g = new THREE.Group(); g.position.set(x, 0, Z(s)); g.rotation.y = rot; G.add(g);
  for (const dx of [-1.4, 1.4]) B(g, 0.06, 1.8, 0.06, mat('postgrey', { color: 0x8a8f94, metalness: 0.4 }), dx, 0.9, 0, false);
  B(g, 2.8, 0.01, 0.01, M.dark, 0, 1.72, 0, false);
  for (let i = 0; i < 4; i++) { const c = pick([0xffffff, 0xd94f4f, 0x4f7fd9, 0xf2d24f, 0x8fd98f, 0xf0a0c0]); B(g, rand(0.35, 0.6), rand(0.4, 0.7), 0.02, mat('cloth' + c, { color: c, roughness: 0.9, side: THREE.DoubleSide }), -1.0 + i * 0.66, 1.42, 0, false).position.y = 1.72 - 0.28; }
}
function swingSet(G, x, s, rot, kid) {
  const g = new THREE.Group(); g.position.set(x, 0, Z(s)); g.rotation.y = rot; G.add(g);
  const wm = mat('swingwood', { color: 0x8a6a46, roughness: 0.9 });
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) { const l = B(g, 0.08, 2.2, 0.08, wm, dx * 1.0, 1.05, dz * 0.45, false); l.rotation.x = -dz * 0.22; }
  B(g, 2.2, 0.1, 0.1, wm, 0, 2.08, 0);
  for (const dx of [-0.2, 0.2]) B(g, 0.015, 1.5, 0.015, M.dark, dx, 1.3, 0, false);
  B(g, 0.5, 0.04, 0.2, mat('swingseat', { color: 0xc0392b }), 0, 0.55, 0, false);
  if (kid) { const p = makeSitter({ child: true }); p.position.y += 0.1; p.position.z = 0.05; p.rotation.y = Math.PI; g.add(p); }
}
function trampoline(G, x, s) {
  const g = new THREE.Group(); g.position.set(x, 0, Z(s)); G.add(g);
  const r = 1.3, mt = new THREE.Mesh(cylG, mat('trampmat', { color: 0x1a1a1a, roughness: 0.8 })); mt.scale.set(r, 0.03, r); mt.position.y = 0.7; g.add(mt);
  const rim = new THREE.Mesh(cached('g:tramprim', () => new THREE.TorusGeometry(1.32, 0.07, 6, 24).rotateX(Math.PI / 2)), mat('tramppad', { color: pick([0x2e86c1, 0x27ae60, 0xc0392b]), roughness: 0.7 })); rim.position.y = 0.72; rim.castShadow = true; g.add(rim);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; B(g, 0.05, 0.7, 0.05, M.dark, Math.cos(a) * r, 0.35, Math.sin(a) * r, false); }
  if (chance(0.6)) { const k = makePerson({ child: true }); k.position.set(rand(-0.4, 0.4), 0.73, rand(-0.4, 0.4)); k.rotation.y = rand(0, 6); g.add(k); k.userData.tick = (() => { const a = personAnimator(k, k.userData.look, k.userData.dims, { play: true }); let lt = null; return t => { const dt = lt == null ? 0 : Math.min(0.1, t - lt); lt = t; a(0, dt); }; })(); }
}
function dogHouse(G, x, s, rot) { const g = new THREE.Group(); g.position.set(x, 0, Z(s)); g.rotation.y = rot; G.add(g); B(g, 0.8, 0.6, 1.0, M.wood, 0, 0.3, 0); gable(g, 0.8, 1.0, 0.35, roofTileMat(0x5d6066), 0, 0.6, 0, 0, M.wood); B(g, 0.3, 0.38, 0.02, M.black, 0, 0.22, -0.51, false); }
function woodPile(G, x, s, rot) { const g = new THREE.Group(); g.position.set(x, 0, Z(s)); g.rotation.y = rot; G.add(g); B(g, 1.8, 0.9, 0.5, mat('logs', { color: 0x8a6a46, roughness: 1 }), 0, 0.45, 0); B(g, 2.0, 0.05, 0.7, M.wood, 0, 0.95, 0, false); }
function flowerBed(G, x, s) {
  FL(G, 1.8, 0.8, mat('soil', { color: 0x4a3626, roughness: 1 }), x, 0.02, Z(s));
  const cols = [0xe74c3c, 0xf1c40f, 0xecf0f1, 0x9b59b6, 0xff7fa0];
  for (let i = 0; i < 9; i++) { const c = pick(cols), f = new THREE.Mesh(sphereG, mat('flower' + c, { color: c, roughness: 0.7 })); f.scale.setScalar(rand(0.07, 0.11)); f.position.set(x + rand(-0.8, 0.8), rand(0.12, 0.3), Z(s) + rand(-0.32, 0.32)); G.add(f); }
}
function thuja(G, x, s, k = 1) { const t = new THREE.Mesh(cached('g:thuja', () => new THREE.ConeGeometry(0.45, 2.0, 9)), mat('thuja', { color: 0x2f4f2a, roughness: 0.95 })); t.scale.setScalar(k); t.position.set(x, 1.0 * k, Z(s)); t.castShadow = true; G.add(t); }
// předzahrádka: pás mezi plotem a domem (xa..xb v absolutní hodnotě x), side = strana silnice
function gardenProps(G, side, xa, xb, s) {
  if (xb - xa < 0.8 || !chance(0.4 + 0.6 * Q.detail)) return;
  const n = 1 + ((Math.random() * (1 + 2 * Q.detail)) | 0), used = [];
  for (let i = 0; i < n; i++) {
    let ss = s + rand(-6, 6), k = 0; while (used.some(u => Math.abs(u - ss) < 3) && k++ < 8) ss = s + rand(-6, 6); used.push(ss);
    const xm = side * (xa + xb) / 2, wide = xb - xa > 2.6, rot = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    const kind = pickW({ flowers: 0.25, thuja: 0.2, laundry: wide ? 0.14 : 0, swing: wide ? 0.1 : 0, tramp: wide ? 0.08 : 0, dog: 0.08, wood: 0.1, person: 0.12 });
    if (kind === 'flowers') flowerBed(G, side * (xa + 0.6), ss);
    else if (kind === 'thuja') for (let j = 0; j < 3; j++) thuja(G, side * (xa + 0.5), ss + j * 0.9, rand(0.8, 1.1));
    else if (kind === 'laundry') laundryLine(G, xm, ss, rot + Math.PI / 2);
    else if (kind === 'swing') swingSet(G, xm, ss, rot + Math.PI / 2, chance(0.5));
    else if (kind === 'tramp') trampoline(G, xm, ss);
    else if (kind === 'dog') { dogHouse(G, side * (xb - 0.6), ss, rot); if (chance(0.7)) { const d = makeDog(); d.position.set(side * (xb - 0.6) - side * 1.0, 0, Z(ss)); d.rotation.y = rot + rand(-1, 1); G.add(d); d.userData.tick = (() => { let lt = null; return t => { const dt = lt == null ? 0 : Math.min(0.1, t - lt); lt = t; d.userData.anim(0, dt); }; })(); BUILD.tickers.push(d); } }
    else if (kind === 'wood') woodPile(G, side * (xb - 0.4), ss, rot + Math.PI / 2);
    else { const p = makePed(pick(['senior', 'walker', 'kid'])); p.position.set(xm, 0, Z(ss)); p.rotation.y = rand(0, 6); G.add(p); }
  }
}
// vjezd k domu: brána v plotě (sloupky), dlážděná cesta a zaparkované auto čelem k silnici
function driveway(G, side, s) {
  FL(G, 7.2, 2.6, mat('drive', { color: 0x8d8a84, roughness: 0.95 }), side * 8.9, 0.02, Z(s));
  for (const ds of [-1.45, 1.45]) B(G, 0.18, 1.3, 0.18, mat('gatepost', { color: 0xd8d2c4, roughness: 0.9 }), side * 8.2, 0.65, Z(s + ds));
  if (chance(0.75 * Q.detail)) { const c = makeCar(pick(CAR_COLORS), null, true); c.position.set(side * 11.0, 0, Z(s)); c.rotation.y = side * Math.PI / 2; G.add(c); }
}
