/* ============================== obytná zóna (IP26a / IP26b) ============================== */
// V zóně max. 20 km/h, chodci smějí po celé šířce, děti si smějí hrát na ulici.
// Kdo z obytné zóny vyjíždí, dává přednost všem (§ 23 zákona 361/2000 Sb.).
const zonePavingMat = () => cached('m:zonepav', () => { const m = pavingMat().clone(); m.color = new THREE.Color(0xf2c7b0); return m; });
function planter(G, x, s) { B(G, 1.0, 0.5, 2.2, mat('planter', { color: 0x8a8580, roughness: 0.9 }), x, 0.25, Z(s)); bushes(G, [[x, s - 0.5, 0.45], [x, s + 0.5, 0.5]]); }
function scLivingZone(T) {
  const sc = newScene({ id: 'zone', title: 'Obytná zóna', place: pick(['Lesná', 'Nová Ves', 'Zahrádky', 'Podlesí']), env: 'Obytná zóna · max. 20 km/h', kmh: 20, fog: 'village' });
  const v = sc.v, trig1 = 40, B1 = trig1 + decDist(v, T) + 6.5, trig2 = B1 + 32, stop2 = trig2 + decDist(v, T), X2 = stop2 + 8;
  sc.endS = X2 + 45; sc.nav = { text: 'Rovně', arrow: '↑' };
  buildVillage(sc, { len: X2 + 260, crossS: X2, name: sc.place, churchS: X2 + 110 });
  const G = sc.group;
  FL(G, 7, X2 - 3.6 - 22, zonePavingMat(), 0, 0.01, Z((22 + X2 - 3.6) / 2), 1.5, 1.5);
  addSign(G, 'livingZone', 4.4, 22, { size: 1.0 }); addSign(G, 'livingZoneEnd', -4.4, 22, { size: 1.0, rot: Math.PI });
  addSign(G, 'livingZoneEnd', 4.4, X2 - 7.5, { size: 0.9 }); addSign(G, 'livingZone', -4.4, X2 - 7.5, { size: 0.9, rot: Math.PI });
  for (const s of [31, B1 + 16, X2 - 22]) planter(G, s % 2 ? 2.9 : -2.9, s);
  for (let s = 28; s < X2 - 14; s += 6.5) { if (Math.abs(s - B1) < 2.5) continue; line(G, -3.0, s - 3, 1.0, 0.1); if (vchance(0.75) && Math.abs(s - 31) > 4) { const c = makeCar(pick(CAR_COLORS), null, true); c.position.set(-2.6, 0, Z(s)); c.rotation.y = Math.PI; G.add(c); } }
  const ph1 = { type: 'moving', triggerS: trig1, stopS: B1 - 5, label: 'Děti v zóně' };
  const variant = weighted({ ball: 0.45, edge: 0.3, walkers: 0.25 });
  if (variant === 'ball') {
    const ball = spawn(sc, makeBall(), [[-4.6, Z(B1 + 0.6)], [9, Z(B1 - 0.4)]], { v: 0, tv: 0, conflictS: 6.35 });
    const kid = spawn(sc, makePerson({ child: true, shirt: 0xe67e22 }), [[-5.2, Z(B1 + 1)], [5.5, Z(B1)], [8, Z(B1 + 5)]], { v: 0, tv: 0, conflictS: 6.95, maxV: 3.4 });
    ph1.onStart = () => { const t = predictT(B1 - 2.7 - 4); startWalk(ball, t - 0.9, 2.5, 5); sc.after(0.5, () => startWalk(kid, Math.max(0.6, t - 0.5) + 0.3, 1.6, 3.2)); };
    Object.assign(ph1, { answer: 'stop', kind: 'vulnerable', hazard: kid, crashS: B1 - 2.7, clear: 4, ok: 'Za míčem vyběhlo dítě. V obytné zóně si děti smějí hrát na ulici, musíš být připraven zastavit.', bad: 'V obytné zóně si děti smějí hrát i na vozovce. Za míčem vyběhlo dítě.' });
  } else if (variant === 'edge') {
    for (let i = 0; i < 3; i++) { const k = makePerson({ child: true }); k.position.set(3.9 + (i % 2) * 0.6, 0.15, Z(B1 + i * 1.3)); k.rotation.y = Math.PI / 2 + i; G.add(k); }
    const b = makeBall(); b.position.set(4.1, 0.15, Z(B1 + 3)); G.add(b);
    Object.assign(ph1, { answer: 'slow', accept: ['stop'], slowTo: 10, goWarn: 'Děti si hrály kousek od tebe. V obytné zóně jeď tak, abys mohl kdykoli zastavit, a kolem dětí zpomal.', ok: 'Děti si hrály u kraje ulice. Zpomalit a být připraven zastavit je přesně to, co obytná zóna vyžaduje.', bad: 'Kolem dětí v obytné zóně jeď velmi pomalu a buď připraven zastavit.' });
  } else {
    const W = [[-0.9, Z(trig1 + 31)], [-0.9, Z(-40)]];
    for (const dx of [0, 0.6]) { const p = spawn(sc, makePerson(), W.map(([x, z]) => [x - dx, z]), { v: 1.25, s0: dx * 1.5 }); p.y = 0.01; }
    Object.assign(ph1, { answer: 'slow', accept: ['stop'], slowTo: 10, goWarn: 'Chodci smějí v obytné zóně chodit po celé šířce ulice. Kolem nich jeď pomalu, nesmíš je ohrozit.', ok: 'V obytné zóně smějí chodci jít po celé ulici. Zpomalit a objet je s odstupem je správně.', bad: 'Chodci v obytné zóně smějí jít prostředkem ulice. Kolem nich musíš zpomalit.' });
  }
  // výjezd ze zóny na silnici bez značek
  const { LP, RP } = crossPaths(X2), v2 = weighted({ left: 0.42, right: 0.2, ped: 0.18, clear: 0.2 });
  const ph2 = { type: 'moving', triggerS: trig2, stopS: X2 - 8, label: 'Výjezd ze zóny' };
  if (v2 === 'left' || v2 === 'right') {
    const L = v2 === 'left', a = hiddenCar(sc, L ? LP : RP, { v: 10, conflictS: 150 + (L ? 1.75 : -1.75) });
    primeAt(sc, trig2 - 22, () => a.activate(predictT(trig2) + T + 0.7, 10));
    Object.assign(ph2, { answer: 'stop', hazard: a, crashS: L ? X2 - 4.85 : X2 - 1.35, ok: L ? 'Vyjíždíš z obytné zóny, takže dáváš přednost všem, i autu zleva. Pravidlo pravé ruky tu neplatí.' : 'Při výjezdu z obytné zóny dáváš přednost všem, kdo jedou po silnici.', bad: L ? 'Auto zleva mělo přednost. Kdo vyjíždí z obytné zóny, dává přednost všem, pravidlo pravé ruky tu neplatí.' : 'Při výjezdu z obytné zóny dáváš přednost všem vozidlům na silnici.' });
  } else if (v2 === 'ped') {
    const p = spawn(sc, makePerson({ shirt: 0x2e86c1 }), [[11, Z(X2 - 4.4)], [-14, Z(X2 - 4.4)]], { v: 0, tv: 0, conflictS: 9.25, maxV: 2.6 }); p.y = 0.15;
    primeAt(sc, trig2 - 4, () => startWalk(p, predictT(X2 - 6.9 - 4) + 0.6, 1.1, 2.0));
    Object.assign(ph2, { answer: 'stop', kind: 'vulnerable', hazard: p, crashS: X2 - 6.9, clear: 2.5, ok: 'Po chodníku šel chodec. Při výjezdu z obytné zóny dáváš přednost i chodcům.', bad: 'Přes výjezd ze zóny šel po chodníku chodec. Musel jsi ho nechat projít.' });
  } else {
    const a = hiddenCar(sc, RP, { v: 10, conflictS: 150 - 1.75 });
    primeAt(sc, trig2 - 22, () => a.activate(Math.max(0.5, predictT(trig2) - 1.5), 10));
    Object.assign(ph2, { answer: 'slow', accept: ['stop'], slowTo: 8, goWarn: 'Tentokrát nikdo nejel, ale z obytné zóny se vyjíždí opatrně: přednost mají všichni na silnici.', ok: 'Silnice byla volná. Z obytné zóny vyjíždíš pomalu a s rozhlédnutím, přednost mají všichni.', bad: 'Z obytné zóny vyjíždíš pomalu a s rozhlédnutím. Dáváš přednost všem na silnici.' });
  }
  sc.phases = [ph1, ph2];
  sc.update = () => runPrimes(sc);
  return sc;
}

/* ============================== kde smím zastavit (§ 27) ============================== */
// Hledáš místo k zastavení. U každého vyznačeného místa rozhodneš: zastavit, nebo jet dál.
function spotMarker(G, s) {
  const m = mat('spotmark', { color: 0xffd400, emissive: 0x403400, transparent: true, opacity: 0.4, depthWrite: false, roughness: 1 });
  FL(G, 2.3, 5.5, m, 2.45, 0.03, Z(s), 1, 1);
  const e = mat('spotedge', { color: 0xffd400, emissive: 0x6a5600, roughness: 0.8 });
  for (const sd of [-1, 1]) { FL(G, 0.12, 5.5, e, 2.45 + sd * 1.1, 0.035, Z(s), 1, 1); FL(G, 2.3, 0.12, e, 2.45, 0.035, Z(s + sd * 2.75), 1, 1); }
  // plovoucí značka „P?“ nad místem, ať je vidět i z dálky
  const pin = cached('m:spotpin', () => { const [c, g] = makeCanvas(128, 160); g.fillStyle = '#ffd400'; g.beginPath(); g.arc(64, 60, 56, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(26, 98); g.lineTo(64, 156); g.lineTo(102, 98); g.fill(); g.fillStyle = '#1a1a1a'; g.font = '800 58px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P?', 64, 62); const tx = toTex(c, false); return new THREE.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, fog: false }); });
  const o = new THREE.Mesh(vPlane, pin); o.scale.set(1.3, 1.625, 1); o.position.set(2.45, 1.35, Z(s)); G.add(o);
}
function scStopWhere(T) {
  const sc = newScene({ id: 'park', title: 'Kde smím zastavit?', place: pick(['Praha – Nusle', 'Brno – Černá Pole', 'Pardubice – centrum', 'Jihlava – Horní Kosov']), env: 'Město · hledáš místo k zastavení', kmh: 30, fog: 'city' });
  sc.q = 'Smíš zastavit tady?'; sc.nav = { text: 'Zastav a vysaď spolujezdce', arrow: 'P' };
  const v = sc.v, D = decDist(v, T), labels = { stop: 'Zastavit', go: 'Jet dál' };
  const pool = ['zebra', 'cross', 'bus', 'nostop']; for (let i = pool.length - 1; i > 0; i--) { const j = (vrng() * (i + 1)) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const spots = []; let s = 45 + D;
  for (const k of pool.slice(0, vchance(0.5) ? 3 : 2)) { spots.push({ k, s }); s += 60; }
  spots.push({ k: 'ok', s }); sc.endS = s + 40;
  const cr = spots.find(p => p.k === 'cross'), X = cr ? cr.s - 7.25 : null, zb = spots.find(p => p.k === 'zebra');
  buildCity(sc, { len: s + 300, crosses: X != null ? [X] : [], panel: 0.25, noTreeAt: zb ? [zb.s + 7.25] : [] }); cityPeds(sc, X, s + 300);
  const G = sc.group;
  if (X != null) { addSign(G, 'main', 4.6, X - 30); addSign(G, 'yield', 7.4, X + 5.2, { rot: Math.PI / 2 }); addSign(G, 'yield', -7.4, X - 5.2, { rot: -Math.PI / 2 }); }
  const TXT = {
    zebra: ['Správně. Na přechodu a méně než 5 m před ním se nesmí zastavit, auto by zakrylo chodce.', 'Místo bylo méně než 5 m před přechodem. Tam je zastavení zakázané, stojící auto zakrývá chodce.'],
    cross: ['Správně. Na křižovatce a méně než 5 m před ní i za ní se nesmí zastavit.', 'Místo bylo méně než 5 m za křižovatkou. Tam je zastavení zakázané.'],
    bus: ['Správně. Méně než 30 m před označníkem zastávky a 5 m za ním se nesmí zastavit (pokud zastávka nemá vyznačený prostor).', 'Bylo to méně než 30 m před zastávkou autobusu. Tam zastavit nesmíš.'],
    nostop: ['Správně. Stála tam značka Zákaz zastavení.', 'Před místem stála značka Zákaz zastavení (modrý kruh s červeným křížem).']
  };
  const parked = s0 => { const c = makeCar(pick(CAR_COLORS), null, true); c.position.set(4.25, 0.15, Z(s0)); G.add(c); };
  sc.phases = spots.map(({ k, s: st }) => {
    spotMarker(G, st);
    const ph = { type: 'moving', triggerS: st - D, stopS: st, labels, label: k === 'ok' ? 'Volné místo' : 'Hledání místa' };
    if (k === 'zebra') { const Zs = st + 7.25; zebra(G, 0, Zs, false, 7, 4); addSign(G, 'crosswalk', 4.4, Zs - 2.6); addSign(G, 'crosswalk', -4.4, Zs + 2.6, { rot: Math.PI }); }
    else if (k === 'bus') { const Bs = st + 8.5; addSign(G, 'bus', 4.9, Bs, { size: 0.6 }); for (let i = 0; i < 2; i++) { const p = makePerson(); p.position.set(5.4 + i * 0.6, 0.15, Z(Bs + 1 + i)); p.rotation.y = -Math.PI / 2; G.add(p); } bench(G, 6.0, Bs + 3, -Math.PI / 2); }
    else if (k === 'nostop') { addSign(G, 'noStop', 4.6, st - 6.5, { size: 0.7 }); parked(st - 14); }
    if (k === 'ok') {
      parked(st - 7.5); parked(st + 7.5);
      return Object.assign(ph, { answer: 'stop', endAfterStop: true, goTitle: 'Projel jsi volné místo', goWarn: 'Tady zastavit smíš: žádná značka, přechod ani křižovatka v blízkosti.', ok: 'Volné místo u kraje, žádná značka, přechod ani křižovatka. Tady zastavit smíš.', bad: 'Tady zastavit smíš: žádná značka, přechod ani křižovatka v blízkosti.' });
    }
    return Object.assign(ph, { answer: 'go', stopTitle: 'Tady nesmíš zastavit', stopLife: true, ok: TXT[k][0], bad: TXT[k][1] });
  });
  return sc;
}
