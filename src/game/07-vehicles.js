/* ============================== vehicles & people ============================== */
let BUILD = null;
function extrudeProfile(pts, depth, bevel) {
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 1 });
  g.translate(0, 0, -depth / 2); g.rotateY(-Math.PI / 2); g.computeVertexNormals(); return g;
}
function lampSet(g, W, L, yF, yR, zF, zR, parked) {
  // zaparkovaná auta sdílí materiály světel, takže se dají sloučit do pár vykreslení
  const brake = parked ? mat(parked === 'brake' ? 'brakeOn' : 'brakeOff', { color: 0x4a0000, emissive: 0xff1a10, emissiveIntensity: parked === 'brake' ? 3.6 : 0.6 }) : new THREE.MeshStandardMaterial({ color: 0x4a0000, emissive: 0xff1a10, emissiveIntensity: 0.6 });
  const indL = parked ? mat('indOff', { color: 0x553300, emissive: 0xff9a00, emissiveIntensity: 0 }) : new THREE.MeshStandardMaterial({ color: 0x553300, emissive: 0xff9a00, emissiveIntensity: 0 });
  const indR = parked ? indL : indL.clone();
  const bm = [], im = { [-1]: [], [1]: [] };
  for (const sx of [-1, 1]) {
    RB(g, 0.38, 0.13, 0.08, 0.03, M.head, sx * (W / 2 - 0.32), yF, zF, false);
    bm.push(RB(g, 0.36, 0.14, 0.08, 0.03, brake, sx * (W / 2 - 0.3), yR, zR, false));
    im[sx].push(B(g, 0.1, 0.1, 0.06, sx < 0 ? indL : indR, sx * (W / 2 - 0.05), yF, zF + 0.02, false));
    im[sx].push(B(g, 0.1, 0.1, 0.06, sx < 0 ? indL : indR, sx * (W / 2 - 0.05), yR + 0.14, zR - 0.02, false));
  }
  if (!parked) { mergeMeshes(g, bm); mergeMeshes(g, im[-1]); mergeMeshes(g, im[1]); }
  if (BUILD && BUILD.night) {
    const wm = cached('spr:w', () => new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff3d0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    const rm = cached('spr:r', () => new THREE.SpriteMaterial({ map: glowTex(), color: 0xff2a1a, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.7 }));
    for (const sx of [-1, 1]) { const s = new THREE.Sprite(wm); s.scale.setScalar(1.6); s.position.set(sx * (W / 2 - 0.32), yF, zF - 0.1); g.add(s); const r = new THREE.Sprite(rm); r.scale.setScalar(0.8); r.position.set(sx * (W / 2 - 0.3), yR, zR + 0.1); g.add(r); }
  }
  g.userData.blink = null;
  if (parked) { g.userData.setBrake = g.userData.setBlink = () => {}; return; }
  g.userData.setBrake = b => { brake.emissiveIntensity = b ? 3.6 : 0.6; };
  g.userData.setBlink = m => { g.userData.blink = m; };
  const prev = g.userData.tick;
  g.userData.tick = t => { const on = Math.floor(t * 2.7) % 2 === 0, m = g.userData.blink; indL.emissiveIntensity = (m === 'left' || m === 'hazard') && on ? 3.5 : 0; indR.emissiveIntensity = (m === 'right' || m === 'hazard') && on ? 3.5 : 0; if (prev) prev(t); };
  if (BUILD) BUILD.tickers.push(g);
}
function wheelSet(g, W, zs, r, wide = 0.24) {
  const tg = cached('g:tire' + r + wide, () => new THREE.CylinderGeometry(r, r, wide, 20).rotateZ(Math.PI / 2));
  const rg = cached('g:rimw' + r + wide, () => new THREE.CylinderGeometry(r * 0.62, r * 0.62, wide + 0.02, 14).rotateZ(Math.PI / 2));
  const ws = [];
  for (const sx of [-1, 1]) for (const z of zs) { const w = new THREE.Group(); w.position.set(sx * (W / 2 - 0.12), r, z); const t = new THREE.Mesh(tg, M.tire); t.castShadow = true; w.add(t); w.add(new THREE.Mesh(rg, M.rim)); g.add(w); ws.push(w); }
  const prev = g.userData.anim; g.userData.anim = (v, dt) => { for (const w of ws) w.rotation.x -= v * dt / r; if (prev) prev(v, dt); };
  return ws;
}
function plateMat(i) {
  return cached('m:plate' + i, () => {
    const [c, g] = makeCanvas(512, 112); g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 512, 112); g.lineWidth = 6; g.strokeStyle = '#111'; g.strokeRect(3, 3, 506, 106);
    g.fillStyle = '#1f47a8'; g.fillRect(6, 6, 58, 100); g.fillStyle = '#ffd400'; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.beginPath(); g.arc(35 + Math.cos(a) * 15, 36 + Math.sin(a) * 15, 2.6, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#fff'; g.font = '700 30px ' + FONT; g.textAlign = 'center'; g.fillText('CZ', 35, 96);
    const L = 'ABCEHJKLMPSTUZ', D = '0123456789', r = s => s[(Math.random() * s.length) | 0];
    g.fillStyle = '#111'; g.font = '700 84px ' + FONT; g.textBaseline = 'middle'; g.fillText(r(D.slice(1)) + r(L) + r(L + D) + ' ' + r(D) + r(D) + r(D) + r(D), 290, 60);
    const t = toTex(c, false); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 });
  });
}
function makeVan(color, amb) {
  const g = makeCar(color, 'van'), T = carType('van'), L2 = T.L / 2;
  // spára zadních dveří a lišta na boku
  B(g, 0.012, 1.95, 0.01, M.black, 0, 1.4, L2 + 0.005, false);
  if (amb) {
    // žluto-zelená šachovnice po bocích a vzadu, majáky na střeše i v masce
    const green = mat('ambgreen', { color: 0x1f8a3a, roughness: 0.5 });
    for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2 === 0) {
      const z = -1.25 + i * 0.44 + 0.22, y = 0.92 + j * 0.2;
      B(g, 0.02, 0.2, 0.44, green, sx * (carSideX(T, z, y) + 0.008), y, z, false);
    }
    for (let i = 0; i < 4; i++) B(g, 0.44, 0.2, 0.02, green, -0.88 + i * 0.44 + 0.22, 0.98 + (i % 2) * 0.2, L2 + 0.012, false);
    const bl1 = new THREE.MeshStandardMaterial({ color: 0x0a1a55, emissive: 0x2060ff, emissiveIntensity: 0 }), bl2 = bl1.clone();
    const ry = T.roofY + 0.09;
    B(g, 1.5, 0.06, 0.34, M.dark, 0, ry - 0.07, -0.25, false);
    RB(g, 0.6, 0.16, 0.32, 0.05, bl1, -0.38, ry + 0.02, -0.25, false); RB(g, 0.6, 0.16, 0.32, 0.05, bl2, 0.38, ry + 0.02, -0.25, false);
    RB(g, 0.22, 0.16, 0.16, 0.04, bl2, -0.75, ry + 0.02, L2 - 0.15, false); RB(g, 0.22, 0.16, 0.16, 0.04, bl1, 0.75, ry + 0.02, L2 - 0.15, false);
    const yh = T.top(-L2 + 0.17) + T.lampY;
    B(g, 0.2, 0.06, 0.04, bl1, -0.18, yh - 0.12, -L2 - 0.015, false); B(g, 0.2, 0.06, 0.04, bl2, 0.18, yh - 0.12, -L2 - 0.015, false);
    const prev = g.userData.tick;
    g.userData.tick = t => { const p = Math.floor(t * 7) % 2; bl1.emissiveIntensity = p ? 6 : 0; bl2.emissiveIntensity = p ? 0 : 6; if (prev) prev(t); };
  }
  mergeLocal(g);
  return g;
}
// pás bočních oken (tmavé sklo, sloupky, horní výklopná okénka, odraz oblohy)
function busWinMat(n = 8) {
  return cached('m:buswin' + n, () => {
    const [c, g] = makeCanvas(1024, 128); g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, 1024, 128);
    const pw = 1024 / n;
    for (let i = 0; i < n; i++) {
      const x = i * pw + 6, w = pw - 12, gr = g.createLinearGradient(0, 8, 0, 120); gr.addColorStop(0, '#4b5b69'); gr.addColorStop(0.35, '#1d2731'); gr.addColorStop(1, '#0c1117');
      g.fillStyle = gr; g.fillRect(x, 8, w, 112);
      g.fillStyle = 'rgba(200,220,235,0.10)'; g.beginPath(); g.moveTo(x + w * 0.15, 120); g.lineTo(x + w * 0.45, 8); g.lineTo(x + w * 0.62, 8); g.lineTo(x + w * 0.32, 120); g.fill();
      g.fillStyle = '#0b0c0e'; g.fillRect(x, 38, w, 4); if (i % 2) g.fillRect(x + w / 2 - 2, 8, 4, 32);
    }
    const t = toTex(c, false); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.12, metalness: 0.25 });
  });
}
function doorMat() {
  return cached('m:busdoor', () => {
    const [c, g] = makeCanvas(128, 256); g.fillStyle = '#121416'; g.fillRect(0, 0, 128, 256);
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#46566a'); gr.addColorStop(0.4, '#1b242d'); gr.addColorStop(1, '#0d1217');
    g.fillStyle = gr; g.fillRect(12, 12, 104, 110); g.fillRect(12, 134, 104, 108); g.fillStyle = '#c9cdd2'; g.fillRect(56, 120, 16, 6);
    const t = toTex(c, false); t.userData.shared = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.15, metalness: 0.2 });
  });
}
function destMat(text) {
  return cached('m:dest' + text, () => {
    const [c, g] = makeCanvas(512, 64); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 64);
    g.fillStyle = '#ffb020'; g.font = '700 46px ' + FONT; g.textBaseline = 'middle'; g.textAlign = 'left';
    const [num, ...rest] = text.split(' '); g.fillText(num, 14, 34); g.textAlign = 'center'; g.fillText(rest.join(' '), 290, 34);
    g.fillStyle = 'rgba(0,0,0,0.55)'; for (let y = 0; y < 64; y += 4) g.fillRect(0, y, 512, 1); for (let x = 0; x < 512; x += 4) g.fillRect(x, 0, 1, 64);
    const t = toTex(c, false); return new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.5, roughness: 0.4 });
  });
}
// tyč mezi dvěma body (pro zrcátka, pantograf, ...)
function rodTo(g, a, b, r, m) { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), o = new THREE.Mesh(unitBox, m); o.scale.set(r, d.length(), r); o.position.copy(A).add(Bv).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(o); return o; }
const BUS_LINES = ['5 Nádraží', '12 Náměstí', '9 Sídliště', '31 Nemocnice', '7 Hřbitov', '22 Divadlo'];
function makeBus() {
  const g = new THREE.Group(); const L = 12, W = 2.55, F = -L / 2;
  const paint = paintMat(pick([0xc8352b, 0xc8352b, 0x1f6fb8, 0xe0a81c])), white = mat('busroof', { color: 0xf1f1ee, roughness: 0.45 }), grey = mat('busac', { color: 0xc4c8cc, roughness: 0.6 });
  RB(g, W, 2.7, L, 0.2, paint, 0, 1.67, 0);
  RB(g, W + 0.012, 0.42, L - 0.06, 0.16, white, 0, 2.84, 0);
  B(g, W + 0.02, 1.16, L - 1.0, busWinMat(8), 0, 2.03, 0.35, false);
  B(g, W + 0.016, 0.05, L - 0.7, white, 0, 1.4, 0.2, false);
  B(g, W + 0.01, 0.24, L - 0.5, M.black, 0, 0.42, 0);
  // čelo: velké čelní sklo v černém rámu, LED cedule, nárazník, stěrače, „ušatá“ zrcátka
  RB(g, W - 0.04, 2.0, 0.1, 0.08, M.black, 0, 1.86, F + 0.0);
  RB(g, W - 0.2, 1.72, 0.06, 0.06, M.glass, 0, 1.82, F - 0.035);
  B(g, 1.9, 0.24, 0.03, destMat(pick(BUS_LINES)), 0, 2.56, F - 0.07, false);
  B(g, W - 0.02, 0.32, 0.14, M.black, 0, 0.5, F - 0.02);
  B(g, 0.8, 0.12, 0.02, M.dark, 0, 0.82, F - 0.06, false);
  for (const sx of [-1, 1]) {
    const w = B(g, 0.03, 0.75, 0.02, M.black, sx * 0.45, 1.28, F - 0.075, false); w.rotation.z = sx * 0.9;
    rodTo(g, [sx * (W / 2 - 0.08), 2.72, F + 0.05], [sx * (W / 2 + 0.12), 2.62, F - 0.42], 0.05, M.black);
    rodTo(g, [sx * (W / 2 + 0.12), 2.62, F - 0.42], [sx * (W / 2 + 0.12), 2.3, F - 0.48], 0.04, M.black);
    RB(g, 0.08, 0.34, 0.2, 0.03, M.black, sx * (W / 2 + 0.12), 2.12, F - 0.5, false);
  }
  // záď: zadní okno, mřížka motoru, číslo linky
  RB(g, W - 0.3, 0.85, 0.06, 0.06, M.glass, 0, 2.15, -F + 0.01);
  B(g, W - 0.5, 0.75, 0.03, M.black, 0, 1.05, -F + 0.012, false);
  for (let k = 0; k < 6; k++) B(g, W - 0.6, 0.025, 0.02, M.dark, 0, 0.76 + k * 0.11, -F + 0.03, false);
  B(g, 0.5, 0.2, 0.03, destMat('12 '), 0, 2.72, -F + 0.04, false);
  // střecha: klimatizace a poklopy
  RB(g, 1.7, 0.26, 2.8, 0.08, grey, 0, 3.12, 0.6); RB(g, 0.7, 0.08, 0.8, 0.04, grey, 0, 3.05, -3.6); RB(g, 0.7, 0.08, 0.8, 0.04, grey, 0, 3.05, 3.9);
  // levá strana: okno řidiče
  B(g, 0.02, 1.0, 1.3, M.glass, -W / 2 - 0.005, 2.0, F + 0.9, false);
  // dveře (vpravo): dvoukřídlé, při zastavení se vyklopí a odsunou
  const dm = doorMat().clone(); dm.userData.shared = false;
  const leaves = [];
  for (const [dz, dw] of [[F + 1.05, 1.2], [-0.2, 1.25], [4.3, 1.15]]) {
    for (const k of [-1, 1]) { const l = B(g, 0.04, 2.3, dw / 2 - 0.02, dm, W / 2 + 0.012, 1.58, dz + k * dw / 4, false); l.userData.door = { dz, k, dw }; leaves.push(l); }
    B(g, 0.03, 2.38, 0.05, M.black, W / 2 + 0.01, 1.6, dz - dw / 2 - 0.02, false); B(g, 0.03, 2.38, 0.05, M.black, W / 2 + 0.01, 1.6, dz + dw / 2 + 0.02, false);
  }
  g.userData.openDoors = () => leaves.forEach(l => { const d = l.userData.door; l.position.x = W / 2 + 0.13; l.position.z = d.dz + d.k * (d.dw / 2 + 0.02); });
  wheelSet(g, W + 0.02, [-3.3, 2.55], 0.5, 0.3);
  lampSet(g, W, L, 0.72, 0.9, F - 0.06, -F + 0.04);
  mergeLocal(g);
  return g;
}
function makeTram() {
  const g = new THREE.Group();
  const red = paintMat(0xc4161c), cream = mat('tramcream', { color: 0xf1ead8, roughness: 0.45 }), grey = mat('busac', { color: 0xc4c8cc, roughness: 0.6 });
  const dm = doorMat();
  for (let i = 0; i < 2; i++) {
    const zc = 7.6 + i * 15.6;
    RB(g, 2.5, 1.1, 15, 0.18, red, 0, 0.9, zc);
    RB(g, 2.5, 0.75, 15, 0.22, cream, 0, 2.8, zc);
    B(g, 2.52, 1.16, 14.4, busWinMat(9), 0, 2.02, zc, false);
    B(g, 2.51, 0.06, 14.6, cream, 0, 1.42, zc, false);
    B(g, 2.2, 0.32, 14.6, M.black, 0, 0.4, zc);
    for (const dz of [-4.4, 2.6]) { B(g, 0.03, 2.25, 1.3, dm, 1.265, 1.5, zc + dz, false); B(g, 0.03, 2.25, 1.3, dm, -1.265, 1.5, zc + dz, false); }
    RB(g, 1.6, 0.34, 3.2, 0.08, grey, 0, 3.3, zc + (i ? 3 : -3.5));
    for (const bz of [-4.6, 4.6]) { B(g, 2.0, 0.42, 2.4, M.black, 0, 0.32, zc + bz); for (const sx of [-1, 1]) for (const wz of [-0.7, 0.7]) { const w = new THREE.Mesh(cached('g:tramw', () => new THREE.CylinderGeometry(0.34, 0.34, 0.12, 16).rotateZ(Math.PI / 2)), M.dark); w.position.set(sx * 0.82, 0.34, zc + bz + wz); g.add(w); } }
  }
  // kloub (měch) mezi články
  RB(g, 2.3, 2.6, 0.7, 0.12, M.black, 0, 1.75, 15.4);
  // čelo: skloněné čelní sklo, LED cedule, světla
  const ws = RB(g, 2.3, 1.5, 0.1, 0.08, M.glass, 0, 2.05, 0.18); ws.rotation.x = -0.12;
  RB(g, 2.48, 0.5, 0.3, 0.12, red, 0, 0.62, 0.2);
  B(g, 1.7, 0.24, 0.03, destMat(pick(['3 Lesná', '9 Vozovna', '4 Hlavní nádraží', '17 Sídliště'])), 0, 2.98, -0.02, false);
  B(g, 0.03, 1.0, 0.02, M.black, 0.3, 1.6, 0.11, false).rotation.z = 0.7;
  // pantograf
  const pg = M.dark;
  B(g, 1.1, 0.12, 0.9, pg, 0, 3.52, 7.6);
  rodTo(g, [0, 3.56, 7.2], [0, 4.0, 8.4], 0.06, pg); rodTo(g, [0, 4.0, 8.4], [0, 4.5, 7.7], 0.05, pg);
  B(g, 1.4, 0.05, 0.12, pg, 0, 4.52, 7.7, false); for (const sx of [-1, 1]) B(g, 0.06, 0.12, 0.08, M.black, sx * 0.4, 3.62, 7.3, false);
  lampSet(g, 2.4, 31, 0.92, 0.95, -0.04, 30.78);
  mergeLocal(g);
  return g;
}
function makeTrain() {
  const g = new THREE.Group();
  const body = mat('trainbody', { color: 0xe8ecef, metalness: 0.2, roughness: 0.45 }), blue = paintMat(0x1d4f9c), yel = paintMat(0xf2c200);
  for (let i = 0; i < 3; i++) {
    const zc = 10 + i * 20.6;
    RB(g, 3.0, 3.1, 20, 0.3, body, 0, 2.2, zc);
    B(g, 3.04, 0.85, 18.6, M.glass, 0, 2.75, zc, false);
    B(g, 3.05, 0.5, 19.6, blue, 0, 1.35, zc, false);
    for (const bz of [-7, 7]) B(g, 2.4, 0.6, 2.6, M.black, 0, 0.42, zc + bz);
  }
  RB(g, 3.0, 1.6, 0.9, 0.2, yel, 0, 1.4, 0.45);
  B(g, 2.7, 1.0, 0.05, M.glass, 0, 2.8, -0.03, false);
  for (const sx of [-1, 1]) B(g, 0.32, 0.22, 0.05, M.head, sx * 1.0, 1.25, -0.03, false);
  mergeLocal(g);
  return g;
}
function makeTractor() {
  const g = new THREE.Group(); const green = paintMat(0x2f7d32), yel = mat('tracyel', { color: 0xe0b31a, roughness: 0.5 });
  // kapota s maskou
  RB(g, 0.95, 0.85, 2.0, 0.12, green, 0, 1.3, -0.55);
  RB(g, 0.86, 0.66, 0.06, 0.04, M.black, 0, 1.22, -1.56);
  for (let k = 0; k < 5; k++) B(g, 0.78, 0.03, 0.03, M.dark, 0, 0.98 + k * 0.11, -1.59, false);
  RB(g, 1.1, 0.3, 0.5, 0.06, M.dark, 0, 0.62, -1.55);
  rodTo(g, [0.32, 1.7, -0.2], [0.32, 2.75, -0.2], 0.07, M.black);
  // kabina: rám, sklo, střecha
  RB(g, 1.5, 0.22, 1.6, 0.06, green, 0, 1.02, 0.7);
  const cg = mat('cabglass', { color: 0xa9c0cc, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.2, depthWrite: false });
  B(g, 1.34, 1.25, 1.34, cg, 0, 2.15, 0.75, false);
  B(g, 0.5, 0.12, 0.45, M.black, 0, 1.5, 1.05, false); B(g, 0.5, 0.55, 0.1, M.black, 0, 1.8, 1.3, false);
  { const sw = new THREE.Mesh(cached('g:trac:sw', () => new THREE.TorusGeometry(0.17, 0.02, 6, 18)), M.black); sw.position.set(0, 1.95, 0.42); sw.rotation.x = -1.0; g.add(sw); rodTo(g, [0, 1.4, 0.2], [0, 1.93, 0.43], 0.05, M.black); }
  { const dr = makePerson({ pose: 'ride', coat: false, backpack: false, bag: false, legs: 'pants', senior: chance(0.4) }); seatRider(dr, { hip: [1.6, 1.0], foot: [1.15, 0.45], grip: [1.98, 0.5], lean: 0.08 }); g.add(dr); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, 0.07, 1.32, 0.07, M.black, sx * 0.68, 2.15, 0.75 + sz * 0.68, false);
  RB(g, 1.6, 0.12, 1.6, 0.05, green, 0, 2.86, 0.75);
  // kola s blatníky a žlutými disky
  const tg = cached('g:trac:big', () => new THREE.CylinderGeometry(0.78, 0.78, 0.45, 24).rotateZ(Math.PI / 2)), sg = cached('g:trac:sm', () => new THREE.CylinderGeometry(0.44, 0.44, 0.3, 18).rotateZ(Math.PI / 2));
  const hb = cached('g:trac:hub', () => new THREE.CylinderGeometry(0.42, 0.42, 0.47, 16).rotateZ(Math.PI / 2)), hs = cached('g:trac:hubs', () => new THREE.CylinderGeometry(0.24, 0.24, 0.32, 12).rotateZ(Math.PI / 2));
  const fg = cached('g:trac:fend', () => new THREE.CylinderGeometry(0.86, 0.86, 0.52, 18, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2));
  const lug = cached('g:trac:lug', () => new THREE.BoxGeometry(0.47, 0.08, 0.16));
  const ws = [];
  for (const sx of [-1, 1]) {
    const b = new THREE.Group(); b.position.set(sx * 0.95, 0.78, 0.8); g.add(b); ws.push([b, 0.78]);
    const t = new THREE.Mesh(tg, M.tire); t.castShadow = true; b.add(t); b.add(new THREE.Mesh(hb, yel));
    for (let k = 0; k < 14; k++) { const l = new THREE.Mesh(lug, M.tire); const a = k / 14 * Math.PI * 2; l.position.set(0, Math.cos(a) * 0.78, Math.sin(a) * 0.78); l.rotation.x = -a + (k % 2 ? 0.5 : -0.5); b.add(l); }
    const f = new THREE.Mesh(fg, cached('m:tracfend', () => { const m = green.clone(); m.side = THREE.DoubleSide; return m; })); f.position.set(sx * 0.95, 0.8, 0.8); g.add(f);
    const s = new THREE.Group(); s.position.set(sx * 0.75, 0.44, -1.2); g.add(s); ws.push([s, 0.44]); s.add(new THREE.Mesh(sg, M.tire)); s.add(new THREE.Mesh(hs, yel));
    mergeLocal(b);
  }
  g.userData.anim = (v, dt) => { for (const [w, r] of ws) w.rotation.x -= v * dt / r; };
  const bm = new THREE.MeshStandardMaterial({ color: 0x552200, emissive: 0xff8800, emissiveIntensity: 0 });
  B(g, 0.18, 0.16, 0.18, bm, 0.5, 3.02, 0.6, false);
  lampSet(g, 1.6, 3.2, 1.35, 1.2, -1.75, 1.55);
  const prev = g.userData.tick; g.userData.tick = t => { bm.emissiveIntensity = (t * 3) % 1 < 0.4 ? 6 : 0.2; if (prev) prev(t); };
  mergeLocal(g);
  return g;
}
function makeDeer(k = 1) {
  const g = new THREE.Group(); const fur = mat('fur', { color: 0x8a5a33, roughness: 1 }), lt = mat('furlt', { color: 0xe8dcc8, roughness: 1 });
  const body = new THREE.Group(); g.add(body);
  const bo = new THREE.Mesh(capG, fur); bo.scale.set(0.46 * k, 0.6 * k, 0.5 * k); bo.rotation.x = Math.PI / 2; bo.position.y = 1.02 * k; bo.castShadow = true; body.add(bo);
  const nk = new THREE.Mesh(capG, fur); nk.scale.set(0.18 * k, 0.32 * k, 0.2 * k); nk.position.set(0, 1.4 * k, -0.62 * k); nk.rotation.x = 0.55; body.add(nk);
  const hd = new THREE.Mesh(capG, fur); hd.scale.set(0.18 * k, 0.2 * k, 0.18 * k); hd.rotation.x = Math.PI / 2 - 0.3; hd.position.set(0, 1.66 * k, -0.82 * k); body.add(hd);
  B(body, 0.14 * k, 0.16 * k, 0.06 * k, lt, 0, 1.08 * k, 0.68 * k);
  if (k > 0.9) for (const sx of [-1, 1]) { const a = B(body, 0.04, 0.42, 0.04, mat('antler', { color: 0xcbb999 }), sx * 0.1, 1.95, -0.78); a.rotation.z = sx * 0.4; }
  const legs = [[-0.13, -0.45], [0.13, -0.45], [-0.13, 0.45], [0.13, 0.45]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x * k, 0.86 * k, z * k); const l = new THREE.Mesh(capG, fur); l.scale.set(0.08 * k, 0.42 * k, 0.08 * k); l.position.y = -0.43 * k; p.add(l); g.add(p); return p; });
  let ph = 0;
  g.userData.anim = (v, dt) => { ph += v * dt * 2.2; const a = Math.sin(ph) * Math.min(0.8, v * 0.15); legs[0].rotation.x = legs[1].rotation.x = a; legs[2].rotation.x = legs[3].rotation.x = -a; body.position.y = Math.abs(Math.sin(ph)) * Math.min(0.25, v * 0.03); };
  return g;
}
function makeBall() { const g = new THREE.Group(); const b = new THREE.Mesh(sphereG, mat('ball', { color: 0xe0262c, roughness: 0.45 })); b.scale.setScalar(0.12); b.position.y = 0.12; b.castShadow = true; g.add(b); const s = new THREE.Mesh(sphereG, mat('ballw', { color: 0xffffff })); s.scale.set(1.02, 0.33, 1.02); b.add(s); g.userData.anim = (v, dt) => { b.rotation.x -= v * dt / 0.12; }; return g; }
function makeTrafficLight(yellowPole) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(postG, yellowPole ? M.yellowM : M.dark); pole.scale.set(1.7, 3.2, 1.7); pole.position.y = 1.6; pole.castShadow = true; g.add(pole);
  RB(g, 0.38, 1.05, 0.28, 0.06, M.black, 0, 3.0, 0);
  B(g, 0.62, 1.25, 0.03, yellowPole ? M.yellowM : mat('tlback', { color: 0x1a1a1a }), 0, 3.0, -0.16);
  const mk = (c, base) => new THREE.MeshStandardMaterial({ color: base, emissive: c, emissiveIntensity: 0, roughness: 0.3 });
  const L = { red: mk(0xff2010, 0x2a0505), yellow: mk(0xffb000, 0x2a1e05), green: mk(0x20ff70, 0x052a12) };
  [['red', 3.32], ['yellow', 3.0], ['green', 2.68]].forEach(([k, y]) => { const m = new THREE.Mesh(lensG, L[k]); m.scale.setScalar(0.11); m.position.set(0, y, 0.145); g.add(m); B(g, 0.3, 0.04, 0.16, M.black, 0, y + 0.13, 0.2, false); });
  g.userData.state = 'green';
  const glow = {}; for (const [k, y, c] of [['red', 3.32, 0xff2a10], ['yellow', 3.0, 0xffb000], ['green', 2.68, 0x30ff80]]) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 })); sp.scale.setScalar(0.75); sp.position.set(0, y, 0.22); sp.visible = false; g.add(sp); glow[k] = sp; }
  g.userData.set = st => { g.userData.state = st; L.red.emissiveIntensity = st.includes('red') ? 5 : 0; L.yellow.emissiveIntensity = st.includes('yellow') ? 5 : 0; L.green.emissiveIntensity = st === 'green' ? 5 : 0; glow.red.visible = st.includes('red'); glow.yellow.visible = st.includes('yellow'); glow.green.visible = st === 'green'; };
  return g;
}
function makeRailSignal() {
  const g = new THREE.Group();
  const p = new THREE.Mesh(postG, M.pole); p.scale.set(1.8, 3.0, 1.8); p.position.y = 1.5; g.add(p);
  const cr = new THREE.Mesh(vPlane, signMat('railcross')); cr.scale.set(1.2, 1.2, 1); cr.position.set(0, 3.45, 0.07); g.add(cr);
  const crb = new THREE.Mesh(vPlane, signBack('railcross')); crb.rotation.y = Math.PI; crb.scale.set(1.2, 1.2, 1); crb.position.set(0, 3.45, 0.06); g.add(crb);
  RB(g, 1.05, 0.38, 0.14, 0.05, M.black, 0, 2.6, 0); RB(g, 0.38, 0.36, 0.14, 0.05, M.black, 0, 2.2, 0);
  const mk = (c, b) => new THREE.MeshStandardMaterial({ color: b, emissive: c, emissiveIntensity: 0, roughness: 0.3 });
  const rL = mk(0xff2010, 0x2a0505), rR = mk(0xff2010, 0x2a0505), w = mk(0xf6f6ff, 0x2a2a2a);
  const gl = [[rL, -0.3, 2.6, 0xff2a10], [rR, 0.3, 2.6, 0xff2a10], [w, 0, 2.2, 0xffffff]].map(([m, x, y, c]) => { const l = new THREE.Mesh(lensG, m); l.scale.setScalar(0.12); l.position.set(x, y, 0.075); g.add(l); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.9 })); sp.scale.setScalar(0.8); sp.position.set(x, y, 0.15); g.add(sp); return [m, sp]; });
  g.userData.mode = 'off';
  g.userData.tick = t => { const md = g.userData.mode; for (const [m, sp] of gl) sp.visible = m.emissiveIntensity > 0.5; if (md === 'red') { const a = Math.floor(t * 1.8) % 2; rL.emissiveIntensity = a ? 5 : 0; rR.emissiveIntensity = a ? 0 : 5; w.emissiveIntensity = 0; } else if (md === 'white') { rL.emissiveIntensity = rR.emissiveIntensity = 0; w.emissiveIntensity = (t % 1.25) < 0.62 ? 4 : 0; } else { rL.emissiveIntensity = rR.emissiveIntensity = w.emissiveIntensity = 0; } };
  if (BUILD) BUILD.tickers.push(g);
  return g;
}

