/* ============================== předjíždění: cyklista, traktor/dodávka před zatáčkou ============================== */
// Silnice může zatáčet: osa je Route, z ní se odvodí pruhy (posun doprava = kladný offset).
function offsetPts(center, off, s0, s1, step = 0.8) {
  const pts = [], n = Math.max(2, Math.ceil(Math.abs(s1 - s0) / step));
  for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, p = center.at(s), o = typeof off === 'function' ? off(s) : off; pts.push([p.x - p.dz * o, p.z + p.dx * o]); }
  return pts;
}
const lanePt = (center, s, o) => { const p = center.at(s); return [p.x - p.dz * o, p.z + p.dx * o]; };
function routeFromPts(pts) { const r = new Route(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) r.push(pts[i][0], pts[i][1]); return r.done(); }
function roadRibbon(G, center, s0, s1, w, m, y = 0, tl = 12) {
  const n = Math.ceil((s1 - s0) / 1.0), pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const s = s0 + (s1 - s0) * i / n, p = center.at(s), rx = -p.dz, rz = p.dx;
    pos.push(p.x - rx * w / 2, y, p.z - rz * w / 2, p.x + rx * w / 2, y, p.z + rz * w / 2); nor.push(0, 1, 0, 0, 1, 0); uv.push(0, s / tl, 1, s / tl);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; G.add(o); return o;
}
// okreska podél osy; o.forest = les kolem, o.blind = [s0, s1] hustý les na vnitřní (levé) straně zatáčky
function buildCurvy(sc, center, o) {
  const G = sc.group, L = center.total;
  ground(G, o.forest ? 'forest' : 'grass');
  roadRibbon(G, center, 0, L, 7, roadMat('rural', 0), 0); roadRibbon(G, center, 0, L, 9.4, M.gravel, -0.01, 4);
  const posts = [], bands = [];
  for (let s = 20; s < L; s += 50) for (const sx of [-1, 1]) { const p = center.at(s), x = p.x - p.dz * sx * 4.6, z = p.z + p.dx * sx * 4.6; posts.push([x, 0.5, z]); bands.push([x, 0.82, z]); }
  instBoxes(G, posts, 0.12, 1.0, 0.12, mat('postwhite', { color: 0xf0f0ea })); instBoxes(G, bands, 0.125, 0.18, 0.125, M.black);
  const samp = []; for (let s = 0; s <= L; s += 4) { const p = center.at(s); samp.push([p.x, p.z]); }
  const nearRoad = (x, z, d) => samp.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < d * d);
  const tl = [];
  for (let s = 0; s < L + 40; s += o.forest ? 3 : 9) for (const sx of [-1, 1]) for (let k = 0; k < (o.forest ? 3 : 1); k++) {
    const dense = o.blind && sx < 0 && s > o.blind[0] && s < o.blind[1];
    if (!o.forest && !dense && chance(0.5)) continue;
    const off = sx * (dense ? rand(6.5, 30) : o.forest ? 7.5 + Math.pow(Math.random(), 1.4) * 60 : rand(7, 16));
    const p = center.at(s), x = p.x - p.dz * off, z = p.z + p.dx * off;
    if (nearRoad(x, z, 6.4)) continue;
    tl.push([x, -z, rand(0.8, 1.25)]);
  }
  if (o.blind) for (let s = o.blind[0]; s < o.blind[1]; s += 1.6) { const p = center.at(s), off = -rand(6.5, 9); const x = p.x - p.dz * off, z = p.z + p.dx * off; if (!nearRoad(x, z, 6.2)) tl.push([x, -z, rand(0.9, 1.2)]); }
  trees(G, tl, o.forest ? 'pine' : 'leaf');
  if (!o.forest) fields(G, Math.min(L, 600));
}
// předjížděcí trasa: z pruhu (1.75) na offset `to`, drží, dokud není `clear` m před vozidlem, pak zpět
function overtakeRoute(center, sStart, to, slowV, slowS, vMax, clear) {
  let sp = sStart, v = P.v, sv = slowS, t = 0; const dt = 0.05;
  while (sp - sv < clear && t < 30) { v = Math.min(vMax, v + ACC * dt); sp += v * dt; sv += slowV * dt; t += dt; }
  const a = sStart + 0.5, b = a + 20, c = Math.max(b + 2, sp), d = c + 20;
  const sm = u => u * u * (3 - 2 * u);
  const off = s => s < a || s > d ? 1.75 : s < b ? 1.75 + (to - 1.75) * sm((s - a) / 20) : s <= c ? to : to + (1.75 - to) * sm((s - c) / 20);
  return { route: routeFromPts(offsetPts(center, off, 60, center.total - 5)), mid: (b + c) / 2 - 60, end: d - 60 };
}

/* ---------- 6) předjíždění cyklisty mimo obec (boční odstup 1,5 m) ---------- */
function scOvertakeBike(T) {
  const variant = weighted({ clear: 0.42, oncoming: 0.58 });
  const sc = newScene({ id: 'otbike', title: 'Předjíždění cyklisty', place: pick(['Silnice II/112 u Benešova', 'Silnice III/3321 u Kolína', 'Silnice II/150 u Přelouče']), env: 'Mimo obec · před tebou cyklista', kmh: 21, fog: 'fields' });
  sc.q = 'Předjedeš cyklistu?';
  const vb = sc.v, center = new Route(0, Z(-60)).line(900).done();
  sc.route = routeFromPts(offsetPts(center, 1.75, 60, 890)); sc.endS = 1e9;
  buildCurvy(sc, center, {});
  const bikePts = offsetPts(center, 2.75, 60 + 16, 890);
  const bike = spawn(sc, makeCyclist(), bikePts, { v: vb }); bike.y = 0.0;
  const onPts = offsetPts(center, -1.75, 890, 0), trig = 18, labels = { stop: 'Zůstat za ním', go: 'Předjet' };
  const ot = { route: null };
  const doOvertake = () => { const o = overtakeRoute(center, P.s + 60, -0.15, vb, bike.s + 76, 70 / 3.6, 9); sc.route = S.route = o.route; P.cruise = 70 / 3.6; sc.endS = o.end + 35; ot.mid = o.mid; };
  const ph = { type: 'moving', custom: true, triggerS: trig, labels, timeoutAs: 'stop', label: 'Předjíždění' };
  if (variant === 'clear') {
    spawn(sc, makeCar(pick(CAR_COLORS)), onPts, { v: 20, s0: 785 });
    Object.assign(ph, { answer: 'go', softWrong: ['stop'], softTitle: 'Zbytečně', ok: 'Protisměr byl volný a čára přerušovaná. Cyklistu předjíždíš s bočním odstupem aspoň 1,5 m (v obci s max. 30 km/h aspoň 1 m).', bad: 'Protisměr byl volný a čára přerušovaná. Cyklistu jsi mohl bezpečně předjet s odstupem 1,5 m.' });
    ph.onChoice = eff => { if (eff === 'go') doOvertake(); else sc.endS = P.s + 30; };
    sc.phases = [ph]; return sc;
  }
  // protijedoucí auto: kdyby hráč hned předjížděl, potká ho vedle cyklisty
  // auto je vidět od začátku: v dálce jede proti, u cyklisty by ses s ním potkal
  const tTrig = trig / vb, oc = spawn(sc, makeCar(pick(CAR_COLORS)), onPts, { v: 20, conflictS: 0, delay: HIDDEN, maxV: 40 });
  oc.conflictS = sNearPts(onPts, ...lanePt(center, 76 + vb * tTrig + 20, -1.75)); oc.activate(tTrig + T + 3.2, 20);
  Object.assign(ph, { answer: 'stop', hazard: oc, riskWrong: ['go'], ok: 'Proti jelo auto. S odstupem 1,5 m by ses vedle cyklisty nevešel, počkat za ním bylo správně.', bad: 'Proti jelo auto. Cyklistu musíš předjet s odstupem aspoň 1,5 m, a na to nebylo místo.' });
  ph.onChoice = eff => { if (eff === 'go') { doOvertake(); ph.crashS = ot.mid; ph.fallbackS = ot.mid + 30; } };
  ph.crashCheck = () => { const p = oc.pos, q = S.route.at(P.s), dx = p.x - q.x, dz = p.z - q.z; return Math.abs(dx * -q.dz + dz * q.dx) < 1.8 && Math.abs(dx * q.dx + dz * q.dz) < 4.4; };
  const ph2 = { type: 'moving', custom: true, labels, q: 'Protisměr je volný. Předjedeš?', answer: 'go', softWrong: ['stop'], timeoutAs: 'stop', label: 'Předjíždění', ok: 'Auto projelo a protisměr je volný. Cyklistu předjíždíš s odstupem aspoň 1,5 m.', bad: 'Protisměr byl volný, mohl jsi cyklistu s odstupem 1,5 m předjet.' };
  ph2.triggerFn = () => oc.started && -oc.pos.z < P.s - 6 && P.s > trig;
  ph2.onChoice = eff => { if (eff === 'go') doOvertake(); else sc.endS = P.s + 25; };
  sc.phases = [ph, ph2];
  return sc;
}

/* ---------- 7) předjíždění pomalého vozidla: před zatáčkou, se zákazem, nebo volně ---------- */
function scOvertakeCar(T) {
  const variant = weighted({ curve: 0.45, sign: 0.25, clear: 0.3 });
  const slow = variant === 'sign' ? 13.0 : 8.0, vMax = variant === 'sign' ? 25 : 22;
  const sc = newScene({ id: 'otcar', title: variant === 'sign' ? 'Zákaz předjíždění' : 'Předjíždění traktoru', place: pick(['Silnice II/602 u Velkého Meziříčí', 'Silnice I/34 u Pelhřimova', 'Silnice II/128 u Humpolce']), env: 'Mimo obec · pomalé vozidlo před tebou', kmh: slow * 3.6, fog: 'fields' });
  sc.q = variant === 'sign' ? 'Předjedeš dodávku?' : 'Předjedeš traktor?';
  const A = variant === 'curve' ? 56 : 900, R = 45, ang = Math.PI / 2;
  const center = new Route(0, Z(-60)).line(60 + A); if (variant === 'curve') center.arc(R, ang).line(500); center.done();
  sc.route = routeFromPts(offsetPts(center, 1.75, 60, center.total - 5)); sc.endS = 1e9;
  buildCurvy(sc, center, { forest: variant === 'curve', blind: variant === 'curve' ? [60 + A - 40, 60 + A + R * ang] : null });
  const G = sc.group;
  if (variant === 'curve') { const [x, z] = lanePt(center, 60 + A - 28, 4.4); addSign(G, 'curveLeft', x, -z); }
  if (variant === 'sign') { addSign(G, 'noOvertake', 4.4, 7); addSign(G, 'noOvertake', -4.4, 7); }
  const sPts = offsetPts(center, 1.75, 60 + 15, center.total - 5);
  const veh = spawn(sc, variant === 'sign' ? makeVan(pick([0xf2f2f2, 0xc23b22, 0x2a4f8c])) : makeTractor(), sPts, { v: slow });
  const onPts = offsetPts(center, -1.75, center.total - 5, 0), labels = { stop: 'Zůstat za ním', go: 'Předjet' }, trig = 14, ot = {};
  const doOvertake = () => { const o = overtakeRoute(center, P.s + 60, -1.75, slow, veh.s + 75, vMax, 10); sc.route = S.route = o.route; P.cruise = vMax; sc.endS = o.end + 35; ot.mid = o.mid; };
  const ph = { type: 'moving', custom: true, triggerS: trig, labels, timeoutAs: 'stop', label: 'Předjíždění' };
  if (variant === 'clear') {
    spawn(sc, makeCar(pick(CAR_COLORS)), onPts, { v: 22, s0: center.total - 65 - 40 });
    Object.assign(ph, { answer: 'go', softWrong: ['stop'], ok: 'Úsek je přehledný, čára přerušovaná a protisměr volný. Traktor můžeš předjet, do pruhu se vrať až s dostatečným odstupem.', bad: 'Úsek byl přehledný a protisměr volný. Za pomalým traktorem se nemusíš zbytečně vléct.' });
  } else if (variant === 'sign') {
    Object.assign(ph, { answer: 'stop', badTitle: 'Zákaz předjíždění', ok: 'Značka Zákaz předjíždění: motorové vozidlo tu předjíždět nesmíš, ani když je protisměr volný.', bad: 'Stála tu značka Zákaz předjíždění (červené a černé auto v kruhu). Dodávku jsi předjet nesměl.' });
  } else {
    // protijedoucí auto čeká skryté hned za zatáčkou (za stromy ho není vidět)
    const ocPts = offsetPts(center, -1.75, 60 + A + R * ang + 25, 0);
    const oc = spawn(sc, makeCar(pick(CAR_COLORS)), ocPts, { v: 20, delay: HIDDEN, maxV: 45 });
    ph.onStart = () => { oc.conflictS = sNearPts(ocPts, ...lanePt(center, veh.s + 75 + 22, -1.75)); oc.activate(T + 3.4, 20); };
    Object.assign(ph, { answer: 'stop', hazard: oc, riskWrong: ['go'], ok: 'Před nepřehlednou zatáčkou se nepředjíždí: nevidíš, jestli něco nejede proti. A jelo.', bad: 'Před nepřehlednou zatáčkou se nepředjíždí. Z protisměru vyjelo auto.' });
    ph.crashCheck = () => { const p = oc.pos, q = S.route.at(P.s), dx = p.x - q.x, dz = p.z - q.z; return Math.abs(dx * -q.dz + dz * q.dx) < 1.8 && Math.abs(dx * q.dx + dz * q.dz) < 4.4; };
  }
  ph.onChoice = eff => { if (eff === 'go') { doOvertake(); ph.crashS = ot.mid; ph.fallbackS = ot.mid + 30; } else sc.endS = P.s + (variant === 'curve' ? 60 : 40); };
  sc.phases = [ph]; return sc;
}
