/* ============================== cockpit, mirror, wipers ============================== */
const cockpit = new THREE.Group(); carRig.add(cockpit);
const CK = {};
const mirrorRT = new THREE.WebGLRenderTarget(384, 128);
const mirrorCam = new THREE.PerspectiveCamera(40, 3, 0.3, 260); mirrorCam.rotation.order = 'YXZ';
// profil palubní desky v rovině (u = vzdálenost dopředu, y) vytažený podél osy x
function ckExtrude(pts, x0, x1, bevel = 0.012, seg = 6) {
  const sh = new THREE.Shape();
  pts.forEach(([u, y, cu, cy], i) => { if (i === 0) sh.moveTo(u, y); else if (cu != null) sh.quadraticCurveTo(cu, cy, u, y); else sh.lineTo(u, y); });
  const g = new THREE.ExtrudeGeometry(sh, { depth: x1 - x0 - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: seg });
  g.rotateY(Math.PI / 2); g.translate(x0 + bevel, 0, 0); g.computeVertexNormals(); return g;
}
{
  const [nc, ng] = makeCanvas(128, 128); const id = ng.createImageData(128, 128);
  for (let i = 0; i < id.data.length; i += 4) { const v = 214 + Math.random() * 34; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  ng.putImageData(id, 0, 0); const grain = toTex(nc); grain.repeat.set(9, 9);
  const dash = new THREE.MeshStandardMaterial({ color: 0x34363b, roughness: 0.88, map: grain });
  const piano = new THREE.MeshStandardMaterial({ color: 0x0a0b0d, roughness: 0.22, metalness: 0.2 });
  const satin = new THREE.MeshStandardMaterial({ color: 0xa4a9ae, metalness: 0.75, roughness: 0.32 });
  const hoodM = new THREE.MeshPhysicalMaterial({ color: 0x7a1414, metalness: 0.05, roughness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.18, envMapIntensity: 0.7 });
  const pill = new THREE.MeshStandardMaterial({ color: 0x121315, roughness: 0.85 });
  const add = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; cockpit.add(o); return o; };
  // kapota: vyklenutá, ke kraji a dopředu se svažuje, uprostřed jemný prolis
  {
    const hg = new THREE.PlaneGeometry(1.84, 2.3, 16, 10); hg.rotateX(-Math.PI / 2); const hp = hg.attributes.position;
    for (let i = 0; i < hp.count; i++) {
      const x = hp.getX(i), t = (1.15 - hp.getZ(i)) / 2.3, xn = x / 0.92;
      let y = -0.4 - 0.15 * t * t - 0.05 * t - 0.075 * Math.pow(Math.abs(xn), 3.2) + 0.011 * Math.exp(-xn * xn / 0.06) * (0.4 + t);
      if (Math.abs(xn) > 0.93) y -= (Math.abs(xn) - 0.93) * 0.9;
      hp.setY(i, y); hp.setX(i, x * (1 - 0.06 * t * t));
    }
    hg.computeVertexNormals(); add(hg, hoodM, 0.38, 0, -2.33);
    B(cockpit, 1.95, 0.03, 0.16, pill, 0.38, -0.418, -1.14, false);   // plastový kryt pod sklem
  }
  // palubní deska: boky + díl řidiče s kapličkou budíků
  const top = [[1.1, -0.415], [0.8, -0.392]];
  const main = [...top, [0.655, -0.442, 0.655, -0.392], [0.672, -0.57], [0.6, -0.72, 0.68, -0.68], [0.6, -0.9], [1.1, -0.9]];
  add(ckExtrude(main, -0.66, -0.27), dash, 0, 0, 0); add(ckExtrude(main, 0.27, 1.43), dash, 0, 0, 0);
  const drv = [[1.1, -0.415], [0.88, -0.392], [0.76, -0.276, 0.84, -0.28], [0.668, -0.278], [0.656, -0.302, 0.652, -0.282], [0.712, -0.318], [0.768, -0.47], [0.69, -0.476], [0.66, -0.505, 0.66, -0.478], [0.672, -0.6], [0.6, -0.72, 0.68, -0.68], [0.6, -0.9], [1.1, -0.9]];
  add(ckExtrude(drv, -0.27, 0.27, 0.02), dash, 0, 0, 0);
  // ozdobná lišta, větrací průduchy, mřížky odmlžování a reproduktorů
  B(cockpit, 0.86, 0.012, 0.012, satin, 0.88, -0.452, -0.664, false);
  B(cockpit, 0.3, 0.012, 0.012, satin, -0.46, -0.452, -0.664, false);
  B(cockpit, 1.5, 0.004, 0.035, piano, 0.38, -0.409, -1.0, false);
  for (const [x, w] of [[-0.52, 0.15], [0.33, 0.1], [0.47, 0.1], [1.3, 0.15]]) {
    const v = new THREE.Group(); v.position.set(x, -0.43, -0.656); v.rotation.x = -0.25; cockpit.add(v);
    v.add(new THREE.Mesh(new RoundedBoxGeometry(w, 0.06, 0.02, 2, 0.008), piano));
    for (let k = -1; k <= 1; k++) B(v, w - 0.02, 0.006, 0.014, satin, 0, k * 0.016, 0.004, false);
  }
  for (const x of [-0.5, 1.26]) { const sp = add(new THREE.CircleGeometry(0.045, 20), piano, x, -0.405, -0.98, -Math.PI / 2 + 0.06); sp.position.y += 0.001; }
  // přístrojový štít (budíky) – zapuštěný v kapličce
  const W = 0.42, H = W * 384 / 1024;
  const [cc, g] = makeCanvas(1024, 384);
  { const bg = g.createLinearGradient(0, 0, 0, 384); bg.addColorStop(0, '#0e1116'); bg.addColorStop(1, '#040506'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 384); }
  const dial = (cx, cy, R, max, step, sub, label, unit, red) => {
    const A = v => (225 - v / max * 270) * DEG;
    const rg = g.createLinearGradient(cx, cy - R, cx, cy + R); rg.addColorStop(0, '#b8c0c8'); rg.addColorStop(0.5, '#3a4048'); rg.addColorStop(1, '#7d858e');
    const fg = g.createRadialGradient(cx, cy - R * 0.35, R * 0.1, cx, cy, R); fg.addColorStop(0, '#1d242c'); fg.addColorStop(1, '#06080a');
    g.fillStyle = fg; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    g.lineWidth = 8; g.strokeStyle = rg; g.stroke();
    g.lineWidth = 3; g.strokeStyle = 'rgba(90,170,255,0.55)'; g.beginPath(); g.arc(cx, cy, R - 16, -A(0), -A(max)); g.stroke();
    if (red != null) { g.lineWidth = 9; g.strokeStyle = '#d8322a'; g.beginPath(); g.arc(cx, cy, R - 20, -A(red), -A(max)); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 29px ' + FONT;
    const n = Math.round(max / sub), per = Math.round(step / sub);
    for (let i = 0; i <= n; i++) {
      const v = i * sub, a = A(v), major = i % per === 0, r0 = R - 22, r1 = major ? R - 44 : R - 34;
      g.strokeStyle = red != null && v >= red ? '#ff5a4a' : '#eef3f7'; g.lineWidth = major ? 4.5 : 2;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy - Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy - Math.sin(a) * r1); g.stroke();
      if (major) { g.fillStyle = '#eef3f7'; g.fillText(label(v), cx + Math.cos(a) * (R - 68), cy - Math.sin(a) * (R - 68)); }
    }
    g.fillStyle = '#8c96a1'; g.font = '600 22px ' + FONT; g.fillText(unit, cx, cy + R * 0.5);
  };
  const DX = [218, 806], DY = 192, DR = 158;
  dial(DX[0], DY, DR, 200, 20, 10, v => v, 'km/h');
  dial(DX[1], DY, DR, 7, 1, 0.5, v => v, '×1000 ot./min', 6);
  // střední displej: řazení, palivo, ujeté km
  g.fillStyle = '#081018'; g.strokeStyle = '#253442'; g.lineWidth = 3; g.beginPath(); g.roundRect(404, 64, 216, 270, 18); g.fill(); g.stroke();
  g.textAlign = 'center'; g.fillStyle = '#7fd0ff'; g.font = '700 34px ' + FONT; g.fillText('D', 512, 246);
  g.fillStyle = '#7f8b97'; g.font = '600 20px ' + FONT; g.fillText('48 213 km', 512, 312);
  for (let i = 0; i < 8; i++) { g.fillStyle = i < 6 ? '#e8eef3' : '#2b3540'; g.fillRect(440 + i * 19, 274, 14, 9); }
  g.fillStyle = '#7f8b97'; g.font = '600 15px ' + FONT; g.fillText('E', 430, 280); g.fillText('F', 600, 280);
  const cl = add(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: toTex(cc, false), toneMapped: false }), 0, 0, 0);
  { const a = Math.atan2(0.768 - 0.712, 0.47 - 0.318), u = (0.712 + 0.768) / 2, y = (-0.318 - 0.47) / 2; cl.rotation.x = -a; cl.position.set(0, y + Math.sin(a) * 0.006, -u + Math.cos(a) * 0.006); }
  const PX = (px, py) => [(px / 1024 - 0.5) * W, (0.5 - py / 384) * H];
  const needleM = new THREE.MeshBasicMaterial({ color: 0xff5326, toneMapped: false });
  const capM = new THREE.MeshBasicMaterial({ color: 0x23272c, toneMapped: false });
  const nl = DR / 1024 * W * 0.86, ns = new THREE.Shape(); ns.moveTo(-0.0026, -0.012); ns.lineTo(0.0026, -0.012); ns.lineTo(0.0007, nl); ns.lineTo(-0.0007, nl); ns.closePath();
  const ng2 = new THREE.ShapeGeometry(ns), capG2 = new THREE.CircleGeometry(0.0085, 18);
  const mkNeedle = px => { const p = new THREE.Group(); const [x, y] = PX(px, DY); p.position.set(x, y, 0.002); p.add(new THREE.Mesh(ng2, needleM)); const c = new THREE.Mesh(capG2, capM); c.position.z = 0.001; cl.add(c); c.position.set(x, y, 0.003); cl.add(p); return p; };
  CK.speed = mkNeedle(DX[0]); CK.rpm = mkNeedle(DX[1]);
  // digitální rychlost uprostřed (překresluje se v updateScreen)
  const [dc2, dg2] = makeCanvas(256, 128); CK.dig = { c: dc2, g: dg2, tex: toTex(dc2, false), last: -1 };
  { const dm = new THREE.Mesh(new THREE.PlaneGeometry(W * 200 / 1024, H * 100 / 384), new THREE.MeshBasicMaterial({ map: CK.dig.tex, toneMapped: false })); const [x, y] = PX(512, 150); dm.position.set(x, y, 0.002); cl.add(dm); }
  // směrovky (šipky)
  const indM = new THREE.MeshBasicMaterial({ color: 0x163a1a, toneMapped: false });
  const ash = new THREE.Shape(); ash.moveTo(0.011, 0); ash.lineTo(0, 0.009); ash.lineTo(0, 0.004); ash.lineTo(-0.009, 0.004); ash.lineTo(-0.009, -0.004); ash.lineTo(0, -0.004); ash.lineTo(0, -0.009); ash.closePath();
  const ag = new THREE.ShapeGeometry(ash);
  CK.indL = new THREE.Mesh(ag, indM.clone()); { const [x, y] = PX(462, 40); CK.indL.position.set(x, y, 0.003); } CK.indL.rotation.z = Math.PI; cl.add(CK.indL);
  CK.indR = new THREE.Mesh(ag, indM.clone()); { const [x, y] = PX(562, 40); CK.indR.position.set(x, y, 0.003); } cl.add(CK.indR);
  // volant: kožený věnec, tři ramena, střed s airbagem a znakem
  const wheel = new THREE.Group(); wheel.position.set(0, -0.42, -0.53); wheel.rotation.x = -0.33; cockpit.add(wheel);
  const rimM = new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.58, map: grain });
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 14, 64), rimM));
  wheel.add(new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.105, 0.06, 3, 0.026), rimM));
  { const em = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0035, 6, 20), satin); em.position.z = 0.031; wheel.add(em); }
  for (const a of [-0.1, Math.PI + 0.1]) {
    const sp = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.048, 0.03, 2, 0.012), rimM); sp.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.12, -0.004); sp.rotation.z = a; wheel.add(sp);
    const inl = new THREE.Mesh(unitBox, satin); inl.scale.set(0.09, 0.005, 0.004); inl.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.12 + 0.019, 0.011); inl.rotation.z = a; wheel.add(inl);
    for (const k of [-1, 1]) B(wheel, 0.016, 0.012, 0.006, piano, Math.cos(a) * 0.105, Math.sin(a) * 0.105 + k * 0.011, 0.014, false);
  }
  { const sp = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.1, 0.026, 2, 0.01), rimM); sp.position.set(0, -0.12, -0.004); wheel.add(sp); }
  CK.wheel = wheel;
  // ruce na volantu (prsty kolem věnce) + předloktí v rukávech
  const skinM = new THREE.MeshStandardMaterial({ color: 0xd9a585, roughness: 0.65 });
  const sleeve = new THREE.MeshStandardMaterial({ color: 0x23324a, roughness: 0.9 });
  const hands = new THREE.Group(); hands.position.copy(wheel.position); hands.rotation.x = wheel.rotation.x; cockpit.add(hands);
  CK.hands = hands; CK.arms = [];
  for (const sx of [-1, 1]) {
    const th = sx < 0 ? 150 * DEG : 30 * DEG, parts = [];
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const put = (geo, pos, q, sc) => { const gg = geo.clone().applyMatrix4(new THREE.Matrix4().compose(pos, q, V(...sc))); parts.push(gg.index ? gg.toNonIndexed() : gg); };
    const qE = (rx, ry, rz) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
    const qB = (ax, n0) => { const a = ax.normalize(), n = n0.clone().addScaledVector(a, -n0.dot(a)).normalize(), w = new THREE.Vector3().crossVectors(a, n); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(w, a, n)); };
    // prsty obtáčí věnec zvenku přes zadní stranu; konečky zůstávají schované za věncem
    for (let f = 0; f < 4; f++) {
      const tr = f === 3 ? 0.0084 : 0.0096, R = 0.025 + tr + 0.0008;
      put(new THREE.TorusGeometry(R, tr, 8, 16, 0.76 * Math.PI + 1.05 - f * 0.05), V(0, sx * (0.024 - f * 0.0175), 0), qE(Math.PI / 2, 0, -0.76 * Math.PI), [1, 1, 1]);
    }
    // hřbet ruky (k řidiči a ven), palec po vnitřní straně věnce
    put(new THREE.SphereGeometry(1, 16, 12), V(0.022, -sx * 0.014, 0.03), qB(V(-0.2, sx * 0.62, -0.3), V(0.5, 0, 0.86)), [0.037, 0.05, 0.017]);
    put(new THREE.SphereGeometry(1, 10, 8), V(0.038, -sx * 0.04, 0.045), qB(V(-0.2, sx * 0.62, -0.3), V(0.5, 0, 0.86)), [0.03, 0.03, 0.022]);
    put(new THREE.CapsuleGeometry(0.5, 1, 4, 10), V(-0.012, sx * 0.022, 0.03), qB(V(-0.25, sx, 0.15), V(0, 0, 1)), [0.019, 0.03, 0.019]);
    const hg2 = mergeGeometries(parts); hg2.computeVertexNormals();
    const hand = new THREE.Mesh(hg2, skinM); hand.position.set(Math.cos(th) * 0.19, Math.sin(th) * 0.19, 0); hand.rotation.z = th; hands.add(hand);
    const wrist = new THREE.Object3D(); wrist.position.set(0.046, -sx * 0.052, 0.058); hand.add(wrist);
    const arm = new THREE.Group(); cockpit.add(arm);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.025, 0.05, 12), skinM); cuff.position.y = 0.022; arm.add(cuff);
    const slv = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 1, 14), sleeve); arm.add(slv);
    CK.arms.push({ wrist, arm, slv, elbow: new THREE.Vector3(sx < 0 ? -0.34 : 0.35, -0.86, -0.1) });
  }
  // rear-view mirror (rendered from a rear camera)
  const mg = new THREE.Group(); mg.position.set(0.44, 0.255, -0.74); mg.rotation.y = -0.2; mg.scale.setScalar(0.7); cockpit.add(mg);
  mg.add(new THREE.Mesh(new RoundedBoxGeometry(0.25, 0.085, 0.03, 2, 0.02), pill));
  const mgeo = new THREE.PlaneGeometry(0.232, 0.07); const muv = mgeo.attributes.uv; for (let i = 0; i < muv.count; i++) muv.setX(i, 1 - muv.getX(i));
  const mglass = new THREE.Mesh(mgeo, new THREE.MeshBasicMaterial({ map: mirrorRT.texture })); mglass.position.z = 0.016; mg.add(mglass);
  B(mg, 0.02, 0.09, 0.02, pill, 0, 0.08, -0.01, false);
  CK.mirror = mg;
  // wipers and raindrops
  CK.wipers = [];
  for (const px of [-0.35, 0.5]) { const piv = new THREE.Group(); piv.position.set(px, -0.37, -1.02); piv.rotation.x = -0.75; const bl = new THREE.Mesh(unitBox, pill); bl.scale.set(0.009, 0.6, 0.012); bl.position.y = 0.31; piv.add(bl); const arm = new THREE.Mesh(unitBox, pill); arm.scale.set(0.022, 0.5, 0.01); arm.position.set(0.012, 0.25, -0.01); piv.add(arm); cockpit.add(piv); piv.visible = false; CK.wipers.push(piv); }
  const [dc, dg] = makeCanvas(512, 256);
  for (let i = 0; i < 260; i++) { const x = Math.random() * 512, y = Math.random() * 256, r = rand(1.2, 4.5); const gr = dg.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.6, 'rgba(190,205,220,0.25)'); gr.addColorStop(1, 'rgba(60,70,80,0.35)'); dg.fillStyle = gr; dg.beginPath(); dg.ellipse(x, y, r, r * rand(0.8, 1.3), 0, 0, Math.PI * 2); dg.fill(); }
  const drops = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: toTex(dc, false), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  drops.position.set(0.3, 0.1, -0.98); drops.renderOrder = 20; drops.visible = false; cockpit.add(drops); CK.drops = drops;
  // ---- interiér: sloupky, strop, dveře, boční zrcátka, ruce, středový panel ----
  const soft = new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.9 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x33373c, roughness: 0.7 });
  const liner = new THREE.MeshStandardMaterial({ color: 0x8d8c87, roughness: 1 });
  const fabric = new THREE.MeshStandardMaterial({ color: 0x3b3e43, roughness: 0.95 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xcfd3d6, metalness: 0.9, roughness: 0.25 });
  const glassS = new THREE.MeshPhysicalMaterial({ color: 0x9fb6c4, transparent: true, opacity: 0.08, roughness: 0.05, depthWrite: false });
  const up = new THREE.Vector3(0, 1, 0);
  const bar = (a, b, w, d, m, parent = cockpit) => { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), dir = Bv.clone().sub(A), len = dir.length(); const o = new THREE.Mesh(new RoundedBoxGeometry(w, len, d, 2, Math.min(w, d) * 0.45), m); o.position.copy(A).add(Bv).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(up, dir.normalize()); parent.add(o); return o; };
  // A-sloupky a rám čelního skla
  bar([-0.68, -0.36, -1.0], [-0.6, 0.44, -0.38], 0.06, 0.08, trim);
  bar([1.44, -0.36, -1.0], [1.36, 0.44, -0.38], 0.06, 0.08, trim);
  bar([-0.6, 0.45, -0.38], [1.36, 0.45, -0.38], 0.06, 0.1, trim);
  // strop a sluneční clony
  add(new RoundedBoxGeometry(2.0, 0.04, 1.4, 2, 0.02), liner, 0.38, 0.5, 0.33);
  for (const x of [0.0, 0.8]) { const v = add(new RoundedBoxGeometry(0.62, 0.025, 0.2, 2, 0.01), liner, x, 0.46, -0.27); v.rotation.x = 0.12; }
  // B-sloupky
  bar([-0.66, -0.2, 0.42], [-0.6, 0.48, 0.38], 0.08, 0.14, trim); bar([1.42, -0.2, 0.42], [1.36, 0.48, 0.38], 0.08, 0.14, trim);
  // dveře (výplň, parapet, loketní opěrka, klika) + boční skla
  for (const [x, sx] of [[-0.66, -1], [1.42, 1]]) {
    add(new RoundedBoxGeometry(0.06, 0.7, 1.45, 2, 0.02), fabric, x, -0.5, -0.2);
    add(new RoundedBoxGeometry(0.12, 0.05, 1.45, 2, 0.02), soft, x - sx * -0.01, -0.13, -0.2);
    add(new RoundedBoxGeometry(0.1, 0.06, 0.45, 2, 0.02), soft, x - sx * 0.05, -0.42, 0.05);
    add(new RoundedBoxGeometry(0.02, 0.03, 0.12, 2, 0.01), chrome, x - sx * 0.04, -0.3, -0.35);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.6), glassS); g.position.set(x + sx * 0.02, 0.17, -0.1); g.rotation.y = Math.PI / 2; cockpit.add(g);
  }
  // venkovní boční zrcátka (ukazují zadní pohled)
  CK.side = [];
  for (const [x, sx] of [[-1.02, -1], [1.78, 1]]) {
    const m = new THREE.Group(); m.position.set(x, -0.05, -0.74); m.rotation.y = sx * -0.35; cockpit.add(m);
    m.add(new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.15, 0.1, 2, 0.04), hoodM));
    const sg = new THREE.PlaneGeometry(0.2, 0.12); const suv = sg.attributes.uv; for (let i = 0; i < suv.count; i++) suv.setX(i, 1 - suv.getX(i));
    const gl = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: mirrorRT.texture })); gl.position.z = 0.052; m.add(gl);
    bar([x - sx * 0.08, -0.07, -0.72], [x - sx * 0.3, -0.12, -0.8], 0.04, 0.04, hoodM);
    CK.side.push(m);
  }
  // sloupek řízení, ruce na volantu, páčka blinkru
  bar([0, -0.52, -0.82], [0, -0.44, -0.6], 0.09, 0.09, soft);
  CK.stalk = bar([-0.05, -0.47, -0.62], [-0.2, -0.47, -0.6], 0.025, 0.025, trim);
  CK.stalk.userData.rest = CK.stalk.rotation.z;
  // středový panel s displejem, řadicí páka
  add(new RoundedBoxGeometry(0.3, 0.32, 0.5, 2, 0.04), soft, 0.38, -0.78, -0.55);
  const [sc2, sx2] = makeCanvas(256, 160); CK.scr = { c: sc2, g: sx2, tex: toTex(sc2, false), last: '' };
  const scr = add(new THREE.PlaneGeometry(0.26, 0.16), new THREE.MeshBasicMaterial({ map: CK.scr.tex, toneMapped: false }), 0.4, -0.29, -0.825, -0.3);
  add(new RoundedBoxGeometry(0.285, 0.185, 0.03, 2, 0.012), piano, 0.4, -0.29, -0.8435, -0.3);
  add(new RoundedBoxGeometry(0.07, 0.07, 0.04, 2, 0.012), piano, 0.4, -0.375, -0.875);
  bar([0.42, -0.72, -0.25], [0.42, -0.58, -0.3], 0.025, 0.025, chrome); const knob = new THREE.Mesh(sphereG, soft); knob.scale.setScalar(0.035); knob.position.set(0.42, -0.57, -0.3); cockpit.add(knob);
  cockpit.traverse(o => { o.castShadow = false; o.receiveShadow = false; });
}
// předloktí sledují ruce na volantu (ruce se otáčí s volantem jen do ±1 rad, pak „přehmátnou“)
const _ckV = new THREE.Vector3(), _ckUp = new THREE.Vector3(0, 1, 0);
function updateCockpit() {
  if (!CK.hands) return;
  CK.hands.rotation.z = THREE.MathUtils.clamp(CK.wheel.rotation.z, -1, 1);
  for (const a of CK.arms) {
    a.wrist.getWorldPosition(_ckV); cockpit.worldToLocal(_ckV);
    a.arm.position.copy(_ckV); _ckV.subVectors(a.elbow, _ckV); const len = _ckV.length();
    a.arm.quaternion.setFromUnitVectors(_ckUp, _ckV.normalize());
    a.slv.scale.y = len; a.slv.position.y = 0.045 + len / 2;
  }
}
function updateScreen() {
  const d = CK.dig, kmh = Math.round(P.v * 3.6);
  if (d && d.last !== kmh) { d.last = kmh; const g = d.g; g.clearRect(0, 0, 256, 128); g.fillStyle = '#081018'; g.fillRect(0, 0, 256, 128); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = '700 84px ' + FONT; g.fillText(kmh, 128, 56); g.fillStyle = '#8c96a1'; g.font = '600 22px ' + FONT; g.fillText('km/h', 128, 112); d.tex.needsUpdate = true; }
  const s = CK.scr; if (!s) return;
  const nav = S && S.nav ? S.nav.arrow + ' ' + S.nav.text : 'Jeď rovně';
  const key = nav + '|' + kmh;
  if (key === s.last) return; s.last = key; const g = s.g;
  const bg = g.createLinearGradient(0, 0, 0, 160); bg.addColorStop(0, '#111b26'); bg.addColorStop(1, '#070b10'); g.fillStyle = bg; g.fillRect(0, 0, 256, 160);
  g.strokeStyle = 'rgba(120,150,180,0.12)'; g.lineWidth = 10; g.beginPath(); g.moveTo(170, 160); g.lineTo(200, 40); g.lineTo(256, 20); g.moveTo(120, 160); g.lineTo(60, 70); g.stroke();
  g.fillStyle = '#1b2a3a'; g.fillRect(0, 0, 256, 28); g.fillStyle = '#9fb3c8'; g.font = '600 15px ' + FONT; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('NAVIGACE', 10, 20); g.textAlign = 'right'; g.fillText(kmh + ' km/h', 246, 20);
  g.fillStyle = '#2a6df4'; g.beginPath(); g.roundRect(14, 40, 76, 76, 12); g.fill();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = '700 50px ' + FONT; g.fillText(S && S.nav ? S.nav.arrow : '↑', 52, 96);
  const txt = (S && S.nav ? S.nav.text : 'Pokračuj rovně'); g.textAlign = 'left'; g.font = '600 19px ' + FONT; g.fillStyle = '#e6edf4';
  const words = txt.split(' '); let line = '', y = 62; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > 150 && line) { g.fillText(line, 100, y); line = w; y += 22; if (y > 120) break; } else line = t; } if (y <= 120) g.fillText(line, 100, y);
  g.fillStyle = '#2b3a4a'; g.fillRect(14, 134, 228, 6); g.fillStyle = '#4f8cff'; g.fillRect(14, 134, 228 * Math.min(1, ((P.s || 0) % 300) / 300), 6);
  s.tex.needsUpdate = true;
}
