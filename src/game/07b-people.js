/* ============================== lidé, psi, kočárky ============================== */
// Člověk je jeden SkinnedMesh (jedno vykreslení): části těla z jednoduchých tvarů jsou pevně
// přivázané ke kostem, barvy oblečení jsou v barvách vrcholů. Chůze se řídí uraženou
// vzdáleností (délka kroku podle rychlosti a délky nohou, nohy neklouzají), pánev se zvedá
// a klesá podle natažené nohy. Ve stoje člověk přenáší váhu, dýchá, rozhlíží se nebo kouká do mobilu.
const VC_MAT = () => cached('m:vcol', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }));
const VEST_MAT = () => cached('m:vcvest', () => new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xd8ff2a, emissive: 0x7aa600, emissiveIntensity: 0.55, roughness: 0.6 }));
const _pcol = new THREE.Color();
// vážený náhodný výběr jen pro vzhled (neovlivňuje seedované varianty denní výzvy)
function pickW(o) { let r = Math.random() * Object.values(o).reduce((a, b) => a + b, 0); for (const k in o) { r -= o[k]; if (r <= 0) return k; } return Object.keys(o)[0]; }
// části: { g: geometrie (spotřebuje se), c: barva, b: index kosti, m: materiál }
function skinParts(parts) {
  const byM = [[], []];
  for (const p of parts) {
    const g = p.g; if (g.attributes.uv) g.deleteAttribute('uv');
    const n = g.attributes.position.count, col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    _pcol.setHex(p.c);
    for (let i = 0; i < n; i++) { col[i * 3] = _pcol.r; col[i * 3 + 1] = _pcol.g; col[i * 3 + 2] = _pcol.b; si[i * 4] = p.b; sw[i * 4] = 1; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    byM[p.m || 0].push(g);
  }
  const merged = byM.filter(l => l.length).map(l => { const m = mergeGeometries(l, false); l.forEach(g => g.dispose()); return m; });
  if (merged.length === 1) return { geo: merged[0], mats: byM[0].length ? [VC_MAT()] : [VEST_MAT()] };
  const geo = mergeGeometries(merged, true); merged.forEach(g => g.dispose()); return { geo, mats: [VC_MAT(), VEST_MAT()] };
}
// kosti: [rodič, x, y, z] v klidové poloze (souřadnice modelu)
function skinnedMesh(boneDefs, parts, radius, cy) {
  const { geo, mats } = skinParts(parts);
  const mesh = new THREE.SkinnedMesh(geo, mats.length > 1 ? mats : mats[0]);
  const bs = boneDefs.map(() => new THREE.Bone());
  boneDefs.forEach(([par, x, y, z], i) => { if (par < 0) { bs[i].position.set(x, y, z); mesh.add(bs[i]); } else { const q = boneDefs[par]; bs[i].position.set(x - q[1], y - q[2], z - q[3]); bs[par].add(bs[i]); } });
  mesh.bind(new THREE.Skeleton(bs));
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, cy, 0), radius);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return { mesh, bones: bs };
}
// tvary částí (vždy nová geometrie, posunutá na místo)
const PG = {
  cap: (r, len, x, y, z, sx = 1, sz = 1, rx = 0, rz = 0) => { const g = new THREE.CapsuleGeometry(r, len, 2, 8); g.scale(sx, 1, sz); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); return g.translate(x, y, z); },
  sph: (rx, ry, rz, x, y, z, ws = 9, hs = 7) => new THREE.SphereGeometry(1, ws, hs).scale(rx, ry, rz).translate(x, y, z),
  cyl: (rt, rb, h, x, y, z, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z),
  box: (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z),
};
const SKINS = [0xe8c0a0, 0xe2b896, 0xd9a882, 0xc68f69, 0xf0cfb4, 0x9c6b4a];
const HAIRS = [0x2b1d14, 0x5a3a22, 0xc9a36a, 0x1b1b1b, 0x8a6a4a, 0x6b4a2e, 0xa8743f];
const TOPS = [0xc0392b, 0x2e86c1, 0x27ae60, 0xf1c40f, 0x8e44ad, 0xe67e22, 0x34495e, 0xecf0f1, 0x16a085, 0x9b5f3a, 0x7f8c8d, 0xd35d6e, 0x1f3a5f, 0x5d6d3e];
const COATS = [0x2c3e50, 0x5b3a29, 0x1d1f24, 0x6d7b8a, 0x7a2e2e, 0x3d4f3a, 0x8a7560, 0x23395b];
const BOTTOMS = [0x1f2a44, 0x2d2d2d, 0x4a5a6a, 0x6b4f3a, 0x23395b, 0x3b3b3b, 0x34495e, 0x8b7d6b];
const SHOES = [0x1a1a1a, 0x2b2118, 0xe8e8e8, 0x4a3426, 0x22252b];
// B = indexy kostí člověka
const PB = { root: 0, hips: 1, spine: 2, chest: 3, head: 4, uaL: 5, faL: 6, uaR: 7, faR: 8, thL: 9, shL: 10, ftL: 11, thR: 12, shR: 13, ftR: 14 };
function personLook(o) {
  const child = !!o.child, senior = !child && (o.senior ?? false), female = o.female ?? chance(0.5);
  const winter = BUILD && BUILD.snow, wet = BUILD && BUILD.wet;
  const L = {
    child, senior, female,
    k: o.k ?? (child ? rand(0.6, 0.72) : senior ? rand(0.93, 1.0) : female ? rand(0.93, 0.99) : rand(0.99, 1.06)),
    bw: o.bw ?? (child ? 0.9 : rand(0.92, 1.14)),
    skin: o.skin ?? pick(SKINS),
    hair: o.hair ?? (senior ? pick([0x9a9a9a, 0xc8c8c8, 0xdedede, 0x7d7d7d]) : pick(HAIRS)),
    hairStyle: o.hairStyle ?? (female ? pick(['long', 'long', 'bun', 'short']) : senior && chance(0.5) ? 'bald' : 'short'),
    top: o.shirt ?? (winter || (senior && chance(0.6)) ? pick(COATS) : pick(TOPS)),
    bottom: o.pants ?? (senior ? pick([0x4a4a4a, 0x5b4f43, 0x2d2d2d, 0x3e4a5a]) : pick(BOTTOMS)),
    shoes: pick(SHOES),
    sleeves: o.sleeves ?? (winter || wet || senior ? 'long' : pick(['long', 'long', 'short'])),
    legs: o.legs ?? (female && !winter && !senior && chance(0.3) ? 'skirt' : !winter && !wet && !senior && chance(0.12) ? 'shorts' : 'pants'),
    coat: o.coat ?? (winter ? true : senior ? chance(0.5) : chance(0.12)),
    hat: o.hat ?? (winter ? pick([0xc0392b, 0x2e4057, 0xecf0f1, 0x1d1f24, 0x7a2e2e]) : senior && chance(0.35) ? pick([0x4a4a4a, 0x5b4f43, 0x2d3a4a]) : null),
    backpack: o.backpack ?? (child ? chance(0.5) : chance(0.1)), bag: o.bag ?? (female && !child && chance(0.35)),
    phone: !!o.phone, cane: !!o.cane, vest: !!o.vest, gloves: !!o.gloves, cap: o.cap ?? null,
  };
  if (L.legs === 'skirt') L.skirt = pick([0x1d1f24, 0x7a2e2e, 0x23395b, 0x5d6d3e, 0x8e44ad, 0x34495e]);
  if (L.coat) L.coatCol = winter || !o.shirt ? pick(COATS) : L.top;
  return L;
}
function buildPerson(L) {
  const k = L.k, hs = L.child ? 1.32 : 1, fem = L.female && !L.child;
  const sw = (fem ? 0.172 : 0.19) * L.bw, hx = fem ? 0.1 : 0.092, bw = L.bw;
  const Y = { hips: 0.95, spine: 1.06, chest: 1.24, neck: 1.47, sh: 1.42, el: 1.135, wr: 0.89, hipJ: 0.91, knee: 0.5, ank: 0.085 };
  // dítě: větší hlava, kratší trup a nohy jsou dané celkovým měřítkem k
  const v3 = (x, y, z) => [x * k, y * k, z * k];
  const bdef = [
    [-1, 0, 0, 0], [0, ...v3(0, Y.hips, 0)], [1, ...v3(0, Y.spine, 0)], [2, ...v3(0, Y.chest, 0)], [3, ...v3(0, Y.neck, 0)],
    [3, ...v3(-sw, Y.sh, 0)], [5, ...v3(-sw - 0.012, Y.el, 0)], [3, ...v3(sw, Y.sh, 0)], [7, ...v3(sw + 0.012, Y.el, 0)],
    [1, ...v3(-hx, Y.hipJ, 0)], [9, ...v3(-hx, Y.knee, 0)], [10, ...v3(-hx, Y.ank, 0)],
    [1, ...v3(hx, Y.hipJ, 0)], [12, ...v3(hx, Y.knee, 0)], [13, ...v3(hx, Y.ank, 0)],
  ];
  const parts = [], add = (g, c, b, m = 0) => { g.scale(k, k, k); parts.push({ g, c, b, m }); };
  // geometrie se zadává pro k = 1 a pak se zvětší; kvůli tomu se translate dělá před scale (add)
  const torsoC = L.coat ? L.coatCol : L.top, vm = L.vest ? 1 : 0, tc = L.vest ? 0xffffff : torsoC;
  add(PG.sph(0.155 * bw, 0.11, 0.115 * bw, 0, 0.945, 0), L.coat ? L.coatCol : L.bottom, PB.hips);
  add(PG.cap(0.13, 0.12, 0, 1.11, 0.005, 1.06 * bw, 0.8 * bw), tc, PB.spine, vm);
  add(PG.cap(0.14, 0.13, 0, 1.3, 0, (fem ? 1.12 : 1.24) * bw, fem ? 0.86 : 0.8), tc, PB.chest, vm);
  add(PG.cap(0.062, 2 * sw - 0.1, 0, 1.405, 0.005, 1, 0.9, 0, Math.PI / 2), tc, PB.chest, vm);
  if (L.vest) { add(PG.cyl(0.152 * bw, 0.15 * bw, 0.035, 0, 1.12, 0.004, 12).scale(1.0, 1, 0.78), 0xbfc4c8, PB.spine); add(PG.cyl(0.17 * bw, 0.175 * bw, 0.035, 0, 1.26, 0, 12).scale(1.0, 1, 0.78), 0xbfc4c8, PB.chest); }
  if (L.coat) { add(PG.cyl(0.17 * bw, 0.21 * bw, 0.4, 0, 0.75, 0.005, 12).scale(1, 1, 0.82), L.coatCol, PB.hips); }
  // hlava
  const hc = Y.neck + 0.14 * hs;
  add(PG.cyl(0.046, 0.05, 0.11, 0, Y.neck + 0.035, 0.008, 8), L.skin, PB.head);
  add(PG.sph(0.092 * hs, 0.112 * hs, 0.102 * hs, 0, hc, 0, 12, 10), L.skin, PB.head);
  add(PG.box(0.022, 0.034, 0.03, 0, hc - 0.01 * hs, -0.098 * hs), L.skin, PB.head);
  for (const sx of [-1, 1]) {
    add(PG.sph(0.013, 0.013, 0.008, sx * 0.034 * hs, hc + 0.016 * hs, -0.092 * hs, 6, 4), 0x1d1a18, PB.head);
    add(PG.sph(0.016, 0.026, 0.012, sx * 0.09 * hs, hc - 0.002, 0.006, 6, 4), L.skin, PB.head);
  }
  if (L.hairStyle === 'bald') add(PG.sph(0.096 * hs, 0.06 * hs, 0.104 * hs, 0, hc - 0.004, 0.022, 10, 7), L.hair, PB.head);
  else add(PG.sph(0.099 * hs, 0.082 * hs, 0.108 * hs, 0, hc + 0.036 * hs, 0.012, 10, 7), L.hair, PB.head);
  if (L.hairStyle === 'long') add(PG.cap(0.075, 0.14 * hs, 0, hc - 0.085 * hs, 0.05 * hs, 1.25, 0.62), L.hair, PB.head);
  if (L.hairStyle === 'bun') add(PG.sph(0.042, 0.042, 0.042, 0, hc + 0.06 * hs, 0.085 * hs, 7, 5), L.hair, PB.head);
  if (L.hat) add(PG.sph(0.104 * hs, 0.08 * hs, 0.112 * hs, 0, hc + 0.05 * hs, 0.008, 10, 7), L.hat, PB.head);
  if (L.cap) { add(PG.cyl(0.108 * hs, 0.11 * hs, 0.07, 0, hc + 0.075 * hs, 0.005, 12), L.cap, PB.head); add(PG.box(0.17, 0.016, 0.1, 0, hc + 0.045 * hs, -0.12 * hs), L.cap, PB.head); }
  // ruce
  const sleeve = L.coat ? L.coatCol : L.vest ? L.top : L.top, fore = L.sleeves === 'long' || L.coat ? sleeve : L.skin, hand = L.gloves ? 0xffffff : L.skin;
  for (const [sx, ua, fa] of [[-1, PB.uaL, PB.faL], [1, PB.uaR, PB.faR]]) {
    add(PG.cap(0.054, 0.19, sx * sw, Y.sh - 0.135, 0, 1, 1), L.vest && L.sleeves !== 'long' ? L.skin : sleeve, ua);
    add(PG.cap(0.044, 0.17, sx * (sw + 0.012), Y.el - 0.118, 0, 1, 1), L.vest ? L.top : fore, fa);
    add(PG.sph(0.032, 0.062, 0.046, sx * (sw + 0.014), Y.wr - 0.045, -0.006, 7, 6), hand, fa);
  }
  // nohy
  const thighC = L.legs === 'skirt' ? L.skin : L.bottom, shinC = L.legs === 'pants' ? L.bottom : L.skin;
  for (const [sx, th, sh, ft] of [[-1, PB.thL, PB.shL, PB.ftL], [1, PB.thR, PB.shR, PB.ftR]]) {
    add(PG.cap(0.077 * Math.min(1.08, bw), 0.27, sx * hx, Y.hipJ - 0.205, 0), thighC, th);
    add(PG.cap(0.057, 0.33, sx * hx, Y.knee - 0.2, 0.004), shinC, sh);
    add(PG.cap(0.044, 0.16, sx * hx, 0.046, -0.045, 1.12, 0.92, Math.PI / 2), L.shoes, ft);
  }
  if (L.legs === 'skirt') add(PG.cyl(0.15 * bw, 0.24 * bw, 0.4, 0, 0.75, 0.005, 12), L.skirt, PB.hips);
  if (L.legs === 'shorts') for (const sx of [-1, 1]) add(PG.cyl(0.078, 0.082, 0.24, sx * hx, 0.74, 0, 8), L.bottom, sx < 0 ? PB.thL : PB.thR);
  // doplňky
  if (L.backpack) add(PG.box(0.27 * bw, 0.34, 0.13, 0, 1.26, 0.155).scale(1, 1, 1), pick([0x1f6fb2, 0xc0392b, 0x2d2d2d, 0x27ae60, 0xe67e22]), PB.chest);
  if (L.bag) add(PG.box(0.08, 0.2, 0.26, -(sw + 0.06), 0.98, 0.02), pick([0x5b3a29, 0x1d1f24, 0x8a3b3b, 0xc49a6c]), PB.hips);
  if (L.phone) add(PG.box(0.072, 0.145, 0.012, sw + 0.014, Y.wr - 0.06, -0.035), 0x15171a, PB.faR);
  if (L.cane) add(PG.cyl(0.012, 0.012, 0.86, sw + 0.014, Y.wr - 0.47, -0.03, 6), 0x3b2a1c, PB.faR);
  const { mesh, bones } = skinnedMesh(bdef, parts, 1.25 * k, 0.9 * k);
  return { mesh, bones, k, hipJ: Y.hipJ * k, Lt: (Y.hipJ - Y.knee) * k, Ls: (Y.knee - Y.ank) * k, ank: Y.ank * k, hipsY: Y.hips * k };
}
// dvoukloubová IK v rovině (y nahoru, z dozadu): vrátí [úhel horní části od svislice dolů (+ dopředu), ohyb kloubu]
function ik2(L1, L2, dz, dy, bendFwd) {
  const d = Math.min(L1 + L2 - 1e-4, Math.max(Math.abs(L1 - L2) + 1e-4, Math.hypot(dz, dy)));
  const a = Math.atan2(-dz, -dy), b = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))), c = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2))));
  return bendFwd ? [a + b, -(Math.PI - c)] : [a - b, Math.PI - c];
}
function makePerson(o = {}) {
  const L = personLook(o), R = buildPerson(L), g = new THREE.Group(); g.add(R.mesh);
  const b = R.bones, by = {}; for (const n in PB) by[n] = b[PB[n]];
  g.userData.bones = by; g.userData.arms = [by.uaL, by.uaR]; g.userData.look = L; g.userData.dims = R;
  g.userData.walkV = o.walkV ?? (L.child ? rand(1.2, 1.5) : L.senior ? rand(0.8, 1.05) : rand(1.15, 1.5));
  if (o.umbrella) {
    // deštník v pravé ruce: předloktí nahoru, tyč svisle
    const u = new THREE.Group();
    const cn = new THREE.Mesh(cached('g:umb', () => new THREE.ConeGeometry(0.55, 0.25, 10)), mat('umb' + o.umbrella, { color: o.umbrella, roughness: 0.6, side: THREE.DoubleSide }));
    cn.position.y = 0.68; cn.castShadow = true; u.add(cn); B(u, 0.02, 0.7, 0.02, M.dark, 0, 0.3, 0, false);
    u.position.set(0.012 * R.k, -0.24 * R.k, -0.01); u.rotation.x = -1.45; by.faR.add(u); L.umbrella = true;
  }
  if (o.pose === 'static') { g.userData.anim = null; return g; }
  if (o.pose === 'ride') return g;
  g.userData.anim = personAnimator(g, L, R, o);
  // lidé mimo herce (stojící na zastávce, u přechodu…) se hýbou přes tick
  let drv = false, lt = null; const anim = g.userData.anim;
  g.userData.anim = (v, dt) => { drv = true; anim(v, dt); };
  g.userData.tick = t => { if (drv) { drv = false; lt = t; return; } const dt = lt == null ? 0 : Math.min(0.1, t - lt); lt = t; anim(0, dt); };
  if (BUILD) BUILD.tickers.push(g);
  return g;
}
const HOLD_R = { phone: 'phone', push: 'push', leash: 'leash', cane: 'cane', umb: 'umb' };
function personAnimator(g, L, R, o) {
  const by = g.userData.bones, { Lt, Ls, k } = R, legL = Lt + Ls, hipBase = R.hipsY;
  let ph = rand(0, 6.3), t = rand(0, 60), w = 0, look = 0, lookTo = 0, lookT = rand(0.5, 3), seed = rand(0, 6);
  // držení rukou: phone, push (kočárek), leash (pes), cane, umb, crossed, pockets
  const arms = o.arms || (L.phone ? 'phone' : L.cane ? 'cane' : L.umbrella ? 'umb' : null);
  const idleArms = arms ? null : L.child ? null : pick([null, null, null, 'crossed', 'pockets']);
  const play = !!o.play;
  const hunch = L.senior ? 0.2 : 0;
  return (v, dt) => {
    t += dt;
    w += ((v > 0.15 ? 1 : 0) - w) * Math.min(1, dt * 5);
    const run = Math.max(0, Math.min(1, (v - 2.1) / 0.8));
    const vw = Math.max(0.3, v), hipH = R.hipJ;
    const stride = hipH * ((0.6 + 0.95 * Math.min(vw, 2.2) / 1.4) * (1 - run) + (0.8 + 0.9 * vw / 2) * run);
    const H = Math.asin(Math.min(0.9, stride * (0.25 - 0.06 * run) / legL)), K = (0.4 + 0.6 * Math.min(1, vw / 1.4)) * (0.85 + 0.95 * run);
    ph += v * dt / stride * Math.PI * 2;
    const s = Math.sin(ph), si = Math.sin(t * 0.7 + seed);
    // nohy: chůze vs. stání (přenášení váhy)
    const leg = (a, bendIdle) => {
      const th = H * Math.sin(a), kn = -(0.06 + K * Math.max(0, Math.cos(a + 0.3))) - run * 0.3 * Math.max(0, Math.sin(a + 2.4));
      const ith = 0.07 * bendIdle, ikn = -0.15 * bendIdle;
      return [th * w + ith * (1 - w), kn * w + ikn * (1 - w), Math.cos(a)];
    };
    const [tl, kl, cl] = leg(ph, Math.max(0, si)), [tr, kr, cr] = leg(ph + Math.PI, Math.max(0, -si));
    by.thL.rotation.x = tl; by.shL.rotation.x = kl; by.ftL.rotation.x = -(tl + kl) + 0.12 * cl * w;
    by.thR.rotation.x = tr; by.shR.rotation.x = kr; by.ftR.rotation.x = -(tr + kr) + 0.12 * cr * w;
    // pánev: nejdelší noha stojí na zemi
    const ext = (th, kn) => Lt * Math.cos(th) + Ls * Math.cos(th + kn);
    let hy = Math.max(ext(tl, kl), ext(tr, kr)) - legL;
    if (run > 0) hy += run * 0.05 * k * Math.abs(Math.cos(ph));
    if (play && w < 0.5) hy += 0.12 * k * Math.max(0, Math.sin(t * 7 + seed)) * (1 - w);
    by.hips.position.y = hipBase + hy;
    by.hips.position.x = 0.022 * k * si * (1 - w);
    by.hips.rotation.y = -0.09 * s * w; by.hips.rotation.z = -0.035 * si * (1 - w);
    by.spine.rotation.x = -(0.03 + run * 0.2 + hunch * 0.6) * (w * 0.5 + 0.5) - hunch * 0.4 + 0.012 * Math.sin(t * 1.7) * (1 - w);
    by.chest.rotation.y = 0.15 * s * w + look * 0.22 * (1 - w); by.chest.rotation.x = -hunch * 0.3;
    // hlava: rozhlížení ve stoje, při chůzi dívá dopředu (s mobilem dolů)
    lookT -= dt; if (lookT <= 0) { lookT = rand(1.5, 5); lookTo = chance(0.35) ? 0 : rand(-1.1, 1.1); }
    look += (lookTo * (1 - w) * (arms === 'phone' ? 0.2 : 1) - look) * Math.min(1, dt * 2.5);
    by.head.rotation.y = look * 0.75;
    by.head.rotation.x = (arms === 'phone' ? -0.45 : 0.02) + run * 0.15 + hunch * 0.9 + 0.02 * Math.sin(ph * 2) * w;
    // ruce
    const A = H * (0.85 - 0.25 * run) + 0.05, elb = run * 1.35;
    const swingL = -A * s, swingR = A * s;
    const setArm = (side, swing) => {
      const ua = side < 0 ? by.uaL : by.uaR, fa = side < 0 ? by.faL : by.faR;
      // volné houpání (ve stoje ruce visí)
      let x = 0.04 * (1 - w) + swing * w, z = side * (0.07 + run * 0.12), fx = 0.12 + 0.02 * Math.sin(t * 1.7) + (0.08 + 0.45 * Math.max(0, swing) + elb) * w, fz = 0;
      const hold = side > 0 ? HOLD_R[arms] : arms === 'push' ? 'push' : null;
      if (hold === 'phone') { x = 0.32; z = -0.12; fx = 1.42; fz = -0.25; }
      else if (hold === 'push') { x = 0.55 + 0.04 * Math.sin(ph * 2) * w; z = side * 0.02; fx = 0.6; }
      else if (hold === 'leash') { x = 0.3 + 0.05 * s * w; z = 0.1; fx = 0.55; }
      else if (hold === 'cane') { x = 0.08 + 0.12 * s * w; z = 0.12; fx = 0.08; }
      else if (hold === 'umb') { x = 0.25; z = -0.05; fx = 1.3; }
      else if (idleArms === 'crossed' || idleArms === 'pockets') {
        // ve stoje založené ruce / ruce v kapsách, při chůzi se plynule uvolní
        const q = 1 - w, cx = idleArms === 'crossed' ? 0.32 : -0.06, cz = side * (idleArms === 'crossed' ? 0.1 : 0.16), cfx = idleArms === 'crossed' ? 1.62 : 0.38, cfz = idleArms === 'crossed' ? -side * 1.0 : 0;
        x = x * w + cx * q; z = z * w + cz * q; fx = fx * w + cfx * q; fz = cfz * q;
      }
      if (play && w < 0.5) { x = 0.4 + 0.9 * Math.max(0, Math.sin(t * 7 + seed + side)); z = side * 0.3; }
      ua.rotation.x = x; ua.rotation.z = z; fa.rotation.x = fx; fa.rotation.z = fz;
    };
    setArm(-1, swingL); setArm(1, swingR);
    if (o.onAnim) o.onAnim(v, dt, ph, w);
  };
}
/* ---------- pes ---------- */
const DOG_COLS = [[0x8a5a33, 0xe8d8c0], [0x1d1d1d, 0x3a3a3a], [0xd7a55a, 0xf0dcb0], [0xf0ece4, 0x5a4636], [0x6b4a2e, 0x2a1d14], [0x9a9a9a, 0xe0e0e0]];
function makeDog(o = {}) {
  const k = o.k ?? pick([0.55, 0.75, 0.9, 1.05]), [c1, c2] = o.cols ?? pick(DOG_COLS), g = new THREE.Group();
  const H = 0.5 * k, Lb = 0.62 * k;
  // kosti: root, tělo, hlava, ocas, nohy PL PP ZL ZP
  const bones = [[-1, 0, 0, 0], [0, 0, H, 0], [1, 0, H + 0.06 * k, -Lb / 2], [1, 0, H + 0.04 * k, Lb / 2],
    [1, -0.09 * k, H - 0.02 * k, -Lb / 2 + 0.06 * k], [1, 0.09 * k, H - 0.02 * k, -Lb / 2 + 0.06 * k], [1, -0.09 * k, H - 0.02 * k, Lb / 2 - 0.07 * k], [1, 0.09 * k, H - 0.02 * k, Lb / 2 - 0.07 * k]];
  const parts = [], add = (gg, c, b) => parts.push({ g: gg, c, b });
  add(PG.cap(0.13 * k, Lb * 0.75, 0, H, 0, 0.95, 1.05, Math.PI / 2), c1, 1);
  add(PG.sph(0.11 * k, 0.1 * k, 0.16 * k, 0, H - 0.04 * k, -Lb * 0.18), c2, 1);
  add(PG.cap(0.06 * k, 0.12 * k, 0, H + 0.1 * k, -Lb / 2 - 0.02 * k, 1, 1, 0.5), c1, 2);
  add(PG.sph(0.095 * k, 0.09 * k, 0.11 * k, 0, H + 0.2 * k, -Lb / 2 - 0.08 * k), c1, 2);
  add(PG.sph(0.05 * k, 0.045 * k, 0.08 * k, 0, H + 0.17 * k, -Lb / 2 - 0.19 * k), c2, 2);
  add(PG.sph(0.022 * k, 0.02 * k, 0.02 * k, 0, H + 0.19 * k, -Lb / 2 - 0.265 * k, 6, 4), 0x111111, 2);
  for (const sx of [-1, 1]) {
    add(PG.sph(0.035 * k, 0.07 * k, 0.025 * k, sx * 0.065 * k, H + 0.26 * k, -Lb / 2 - 0.06 * k, 6, 5).rotateZ(0), sx < 0 ? c1 : c1, 2);
    add(PG.sph(0.014 * k, 0.014 * k, 0.01 * k, sx * 0.04 * k, H + 0.23 * k, -Lb / 2 - 0.165 * k, 5, 4), 0x111111, 2);
  }
  add(PG.cap(0.022 * k, 0.2 * k, 0, H + 0.1 * k, Lb / 2 + 0.1 * k, 1, 1, -0.9), c1, 3);
  for (let i = 0; i < 4; i++) { const bx = bones[4 + i]; add(PG.cap(0.04 * k, H - 0.07 * k, bx[1], (H - 0.02 * k) / 2, bx[3]), i < 2 ? c2 : c1, 4 + i); }
  add(PG.cyl(0.07 * k, 0.075 * k, 0.03, 0, H + 0.1 * k, -Lb / 2 + 0.01 * k, 10).rotateX(0.5), o.collar ?? pick([0xc0392b, 0x2e86c1, 0x27ae60]), 2);
  const { mesh, bones: bs } = skinnedMesh(bones, parts, 0.7 * k + 0.2, H);
  g.add(mesh);
  let ph = rand(0, 6), t = rand(0, 20), sniff = 0;
  g.userData.anim = (v, dt) => {
    t += dt; ph += v * dt / (0.9 * k + 0.25) * Math.PI * 2;
    const a = Math.min(0.6, 0.25 + v * 0.18) * Math.min(1, v * 2), s = Math.sin(ph);
    bs[4].rotation.x = a * s; bs[7].rotation.x = a * s; bs[5].rotation.x = -a * s; bs[6].rotation.x = -a * s;
    bs[1].position.y = H + Math.abs(Math.cos(ph)) * 0.025 * k * Math.min(1, v);
    sniff += ((v < 0.2 && Math.sin(t * 0.4) > 0.2 ? 1 : 0) - sniff) * Math.min(1, dt * 2);
    bs[2].rotation.x = -0.75 * sniff + 0.05 * Math.sin(ph * 2) * Math.min(1, v); bs[2].rotation.y = 0.4 * Math.sin(t * 0.7) * (1 - Math.min(1, v));
    bs[3].rotation.y = 0.55 * Math.sin(t * (v > 0.2 ? 9 : 6)); bs[3].rotation.x = -0.2;
  };
  g.userData.collar = new THREE.Vector3(0, H + 0.12 * k, -Lb / 2 - 0.02 * k);
  return g;
}
/* ---------- kočárek ---------- */
function strollerGeo(col) {
  return cached('g:stroller' + col, () => {
    const parts = [], dk = 0x1b1c1e;
    const add = (gg, c) => { if (gg.attributes.uv) gg.deleteAttribute('uv'); const n = gg.attributes.position.count, a = new Float32Array(n * 3); _pcol.setHex(c); for (let i = 0; i < n; i++) { a[i * 3] = _pcol.r; a[i * 3 + 1] = _pcol.g; a[i * 3 + 2] = _pcol.b; } gg.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(gg.index ? gg.toNonIndexed() : gg); };
    add(new RoundedBoxGeometry(0.46, 0.3, 0.72, 2, 0.1).translate(0, 0.62, 0), col);
    const hood = new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2); hood.scale(0.98, 1.05, 1.15); add(hood.translate(0, 0.76, 0.16), new THREE.Color(col).multiplyScalar(0.7).getHex());
    add(new THREE.BoxGeometry(0.42, 0.04, 0.6).translate(0, 0.785, -0.05), 0x2a2a2a);
    for (const sx of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.78, 6).rotateX(0.55).translate(sx * 0.2, 0.68, 0.38), dk);
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 6).rotateX(-0.3).translate(sx * 0.2, 0.3, -0.12), dk);
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 6).rotateX(0.35).translate(sx * 0.2, 0.3, 0.2), dk);
      for (const z of [-0.3, 0.3]) add(new THREE.CylinderGeometry(0.11, 0.11, 0.045, 14).rotateZ(Math.PI / 2).translate(sx * 0.23, 0.11, z), dk);
    }
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 8).rotateZ(Math.PI / 2).translate(0, 1.0, 0.7), dk);
    const m = mergeGeometries(parts, false); parts.forEach(p => p.dispose()); return m;
  });
}
function makeStroller(col) { const m = new THREE.Mesh(strollerGeo(col ?? pick([0x1f3a5f, 0x7a2e2e, 0x3d4f3a, 0x5b5f66, 0x8e6f9e, 0x2d2d2d])), VC_MAT()); m.castShadow = true; m.receiveShadow = true; return m; }
/* ---------- chodci s doplňky ---------- */
// druh: walker, phone, senior, stroller, dog, jogger, kid, pair (rodič s dítětem)
function makePed(kind, o = {}) {
  const wet = BUILD && BUILD.wet, snow = BUILD && BUILD.snow;
  kind = kind || pickW({ walker: 0.36, phone: 0.12, senior: 0.12, stroller: 0.09, dog: 0.1, jogger: wet || snow ? 0 : 0.06, kid: 0.07, pair: 0.08 });
  const umb = wet && kind !== 'jogger' && kind !== 'stroller' && chance(0.75) ? pick([0x2255aa, 0xc0392b, 0x222222, 0x27ae60, 0xf1c40f, 0x6c3483]) : null;
  if (kind === 'stroller') {
    const p = makePerson({ female: chance(0.85), arms: 'push', ...o }); const st = makeStroller(), kk = p.userData.dims.k; st.position.set(0, 1.04 * kk - 1.0, -0.42 * kk - 0.7); p.add(st);
    p.userData.walkV = rand(0.95, 1.25); return p;
  }
  if (kind === 'dog') {
    const p = makePerson({ arms: 'leash', umbrella: null, ...o }), d = makeDog(); const dx = 0.55, dz = -0.95; d.position.set(dx, 0, dz); p.add(d);
    const prev = p.userData.anim; p.userData.anim = (v, dt) => { prev(v, dt); d.userData.anim(v, dt); };
    // vodítko: prověšená čára z ruky k obojku
    const hand = new THREE.Vector3(0.22, 0.95, -0.31).multiplyScalar(p.userData.dims.k), col = d.userData.collar.clone().add(d.position), pts = [];
    for (let i = 0; i <= 8; i++) { const u = i / 8, q = hand.clone().lerp(col, u); q.y -= Math.sin(u * Math.PI) * 0.18; pts.push(q); }
    p.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), cached('m:leash', () => new THREE.LineBasicMaterial({ color: 0x202020 }))));
    p.userData.walkV = rand(1.0, 1.3); return p;
  }
  if (kind === 'jogger') { const p = makePerson({ sleeves: 'short', legs: chance(0.6) ? 'shorts' : 'pants', coat: false, hat: null, bag: false, backpack: false, shirt: pick([0xe74c3c, 0x2ecc71, 0x3498db, 0xf39c12, 0xecf0f1, 0x1d1f24]), ...o }); p.userData.walkV = rand(2.6, 3.2); return p; }
  if (kind === 'senior') { const p = makePerson({ senior: true, cane: !umb && chance(0.4), umbrella: umb, ...o }); return p; }
  if (kind === 'phone') return makePerson({ phone: !umb, umbrella: umb, ...o });
  if (kind === 'kid') { const p = makePerson({ child: true, backpack: true, ...o }); p.userData.walkV = rand(1.2, 1.6); return p; }
  if (kind === 'pair') {
    // rodič vede dítě za ruku
    const p = makePerson({ arms: null, umbrella: umb, ...o }), c = makePerson({ child: true, arms: 'hold', pose: 'ride' });
    const kd = p.userData.dims.k, side = chance(0.5) ? 1 : -1; c.position.set(side * 0.5 * kd, 0, 0.02); p.add(c);
    const ca = personAnimator(c, c.userData.look, c.userData.dims, { arms: null });
    const cb = c.userData.bones, ua = side > 0 ? cb.uaL : cb.uaR, pua = side > 0 ? p.userData.bones.uaR : p.userData.bones.uaL;
    const prev = p.userData.anim;
    p.userData.anim = (v, dt) => { prev(v, dt); ca(v, dt); ua.rotation.z = -side * 0.55; ua.rotation.x = 0.15; pua.rotation.z = side * 0.28; pua.rotation.x = 0.05; };
    p.userData.walkV = rand(1.0, 1.25); return p;
  }
  return makePerson({ umbrella: umb, ...o });
}
// chodec po chodníku od a do b (souřadnice x, s)
function spawnPed(sc, x, a, b, o = {}) {
  const p = makePed(o.kind, o.look); const pts = [[x, Z(a)], [x, Z(b)]];
  const ac = spawn(sc, p, pts, { s0: o.s0 ?? rand(0, Math.abs(b - a) * 0.8), v: p.userData.walkV }); ac.y = o.y ?? 0.15; return ac;
}
/* ---------- sedící jezdec (kolo, motorka) ---------- */
// o.hip, o.foot, o.grip: [y, z] v souřadnicích vozidla; lean = předklon trupu
function seatRider(p, o) {
  const R = p.userData.dims, rb = p.userData.bones, kk = R.k, [hipY, hipZ] = o.hip, lean = o.lean;
  p.position.set(0, hipY - R.hipJ, hipZ);
  rb.spine.rotation.x = -lean; rb.head.rotation.x = lean * 0.8;
  const spineY = hipY - R.hipJ + R.hipsY + 0.11 * kk, shRel = 0.36 * kk;
  const shY = spineY + shRel * Math.cos(lean), shZ = hipZ - shRel * Math.sin(lean);
  const [ua, fe] = ik2(0.285 * kk, 0.3 * kk, o.grip[1] - shZ, o.grip[0] - shY, false);
  for (const [u, f, sx] of [[rb.uaL, rb.faL, -1], [rb.uaR, rb.faR, 1]]) { u.rotation.x = ua + lean; u.rotation.z = sx * 0.12; f.rotation.x = fe; }
  const legs = (fy, fz, side) => {
    const [th, sh, ft] = side < 0 ? [rb.thL, rb.shL, rb.ftL] : [rb.thR, rb.shR, rb.ftR];
    const [t1, k1] = ik2(R.Lt, R.Ls, fz - hipZ, fy + R.ank * 0.9 - hipY, true);
    th.rotation.x = t1; sh.rotation.x = k1; ft.rotation.x = -(t1 + k1); th.rotation.z = side * 0.06;
  };
  if (o.foot) { legs(o.foot[0], o.foot[1], -1); legs(o.foot[0], o.foot[1], 1); }
  return legs;
}
/* ---------- cyklista ---------- */
function makeCyclist(o = {}) {
  const g = new THREE.Group();
  const tor = cached('g:biketire', () => new THREE.TorusGeometry(0.34, 0.035, 8, 24).rotateY(Math.PI / 2));
  const frame = mat('bikeframe' + (o.dark ? 'd' : ''), { color: o.dark ? 0x1a1a1a : 0x1f7ac4, metalness: 0.5, roughness: 0.4 });
  const w1 = new THREE.Mesh(tor, M.tire); w1.position.set(0, 0.36, -0.55); const w2 = new THREE.Mesh(tor, M.tire); w2.position.set(0, 0.36, 0.55); g.add(w1, w2);
  const sp = cached('g:bikespokes', () => { const s = new THREE.CircleGeometry(0.31, 12).rotateY(Math.PI / 2); return s; }), spm = mat('spokes', { color: 0x9aa0a6, metalness: 0.6, roughness: 0.4, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  w1.add(new THREE.Mesh(sp, spm)); w2.add(new THREE.Mesh(sp, spm));
  // rám: zadní stavba, sedlová a spodní trubka, vidlice, řídítka, sedlo
  const bar = (x0, y0, z0, x1, y1, z1, r = 0.022, m = frame) => { const l = Math.hypot(x1 - x0, y1 - y0, z1 - z0), c = new THREE.Mesh(postG, m); c.scale.set(r / 0.035, l, r / 0.035); c.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0).normalize()); g.add(c); return c; };
  const BBy = 0.33, BBz = 0.03;
  bar(0, BBy, BBz, 0, 0.36, 0.55); bar(0, 0.84, 0.18, 0, 0.36, 0.55, 0.016); bar(0, BBy, BBz, 0, 0.86, 0.2); bar(0, BBy, BBz, 0, 0.8, -0.42); bar(0, 0.86, 0.17, 0, 0.84, -0.42);
  bar(0, 0.36, -0.55, 0, 0.95, -0.44, 0.02); bar(0, 0.95, -0.44, 0, 1.0, -0.5, 0.02, M.dark); B(g, 0.52, 0.03, 0.03, M.dark, 0, 1.0, -0.5, false);
  RB(g, 0.13, 0.05, 0.25, 0.02, M.black, 0, 0.94, 0.22, false); bar(0, 0.86, 0.2, 0, 0.92, 0.22, 0.014, M.dark);
  const crank = new THREE.Group(); crank.position.set(0, BBy, BBz); g.add(crank);
  const cr = cached('g:chainring', () => new THREE.CylinderGeometry(0.1, 0.1, 0.02, 16).rotateZ(Math.PI / 2)); const ring = new THREE.Mesh(cr, M.dark); ring.position.x = 0.06; crank.add(ring);
  if (!o.dark) { const rl = mat('bikelamp', { color: 0x440000, emissive: 0xff2010, emissiveIntensity: 2 }); B(g, 0.08, 0.06, 0.03, rl, 0, 0.86, 0.6, false); B(g, 0.07, 0.06, 0.05, M.head, 0, 0.93, -0.53, false); }
  const rider = makePerson({ shirt: o.dark ? 0x22252a : (o.shirt ?? 0x2e86c1), pants: o.dark ? 0x15171a : undefined, pose: 'ride', coat: false, backpack: false, bag: false, legs: 'pants', hat: o.dark ? null : undefined, child: o.child });
  const R = rider.userData.dims, rb = rider.userData.bones, kk = R.k, hipY = 1.0, hipZ = 0.2;
  const legs = seatRider(rider, { hip: [hipY, hipZ], grip: [1.0, -0.5], lean: 0.62 }); g.add(rider);
  if (o.helmet !== false && !o.dark) { const hm = new THREE.Mesh(sphereG, paintMat(o.helmetCol ?? pick([0xf2f2f2, 0xe74c3c, 0x1d1f24, 0x2e86c1]))); hm.scale.set(0.112 * kk, 0.09 * kk, 0.13 * kk); hm.position.set(0, 0.185 * kk, 0.01); hm.castShadow = true; rb.head.add(hm); }
  let c = rand(0, 6);
  const pedal = () => {
    legs(BBy + Math.cos(c) * 0.17, BBz - Math.sin(c) * 0.17, -1); legs(BBy - Math.cos(c) * 0.17, BBz + Math.sin(c) * 0.17, 1);
    crank.rotation.x = -c;
  };
  pedal();
  g.userData.anim = (v, dt) => { c += v * dt / 0.34 / 2.4; w1.rotation.x -= v * dt / 0.34; w2.rotation.x -= v * dt / 0.34; pedal(); };
  return g;
}
