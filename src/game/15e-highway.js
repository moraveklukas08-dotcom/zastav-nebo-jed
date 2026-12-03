/* ============================== dálnice 2: záchranářská ulička, vjezd z připojovacího pruhu ============================== */
// nová trasa hráče od aktuálního místa: posun do strany (lat > 0 = vlevo) a případné zastavení
function laneRoute(x0, lat, sFrom, stopAt) {
  const r = new Route(x0, 0).line(Math.max(0.5, sFrom));
  if (Math.abs(lat) > 0.01) r.shift(lat, 16);
  r.line(3000); if (stopAt != null) r.limit(stopAt, 1e9, 0);
  return r.done();
}

/* ---------- 13) záchranářská ulička (§ 41 odst. 8) ---------- */
function scRescue(T) {
  const left = vchance(0.5), hint = vchance(0.5);
  const sc = newScene({ id: 'rescue', title: 'Záchranářská ulička', place: pick(['Dálnice D1 – km 34', 'Dálnice D5 – km 61', 'Dálnice D11 – km 22', 'Dálnice D2 – km 15']), env: 'Dálnice · tvoří se kolona', kmh: 50, fog: 'hwy' });
  const v = sc.v, x0 = left ? -1.75 : 1.75, trig = 70, J = trig + v * T + v * v / 6.8 + 22;
  sc.endS = 1e9; sc.route = laneRoute(x0, 0, 1, null);
  buildHighway(sc, { len: J + 500, gantryS: trig - 30, gantryText: 'Brno|' + rand(40, 120).toFixed(0) + ';Jihlava|' + rand(5, 30).toFixed(0) });
  const G = sc.group, jam = [];
  // kolona: auta stojí s výstražnými světly; buď už uhýbají (nápověda), nebo uhnou až na sirénu
  for (let i = 1; i < 9; i++) for (const lx of [-1, 1]) {
    const c = makeCar(pick(CAR_COLORS)); const s = J + i * 7.6 + (lx > 0 ? 2.5 : 0), off = hint || i > 5 ? 0.85 : 0;
    c.position.set(lx * (1.75 + off), 0, Z(s)); c.userData.setBlink('hazard'); c.userData.setBrake(true); G.add(c); jam.push(c);
  }
  // soused v druhém pruhu dojíždí do kolony vedle tebe
  const xn = -x0, nPts = hint ? [[xn, Z(-10)], [xn, Z(J - 30)], [xn + Math.sign(xn) * 0.85, Z(J - 18)], [xn + Math.sign(xn) * 0.85, Z(J + 200)]] : [[xn, Z(-10)], [xn, Z(J + 200)]];
  const nb = spawn(sc, makeCar(pick(CAR_COLORS)), nPts, { s0: 22, v, stopAt: sNearPts(nPts, xn, Z(J - 6.5)) });
  nb.onUpdate = a => { if (a.v < 0.2) a.obj.userData.setBlink('hazard'); };
  // auto před tebou začne brzdit do kolony (při nápovědě pak uhne ke kraji)
  const sg = left ? -1 : 1, lPts = hint ? [[x0, Z(30)], [x0, Z(J - 22)], [x0 + sg * 0.85, Z(J - 8)], [x0 + sg * 0.85, Z(J + 200)]] : [[x0, Z(30)], [x0, Z(J + 200)]];
  const lead = spawn(sc, makeCar(pick(CAR_COLORS)), lPts, { v, stopAt: sNearPts(lPts, x0, Z(J)) });
  lead.onUpdate = a => { if (a.v < 0.2) a.obj.userData.setBlink('hazard'); };
  // sanitka zezadu uličkou
  const amb = spawn(sc, makeVan(0xe3e63a, true), [[0, Z(-150)], [0, Z(J + 600)]], { v: 15, delay: HIDDEN, maxV: 30 });
  let ambOn = false, endT = null, blocked = false;
  const ph = { type: 'moving', custom: true, triggerS: trig, q: 'Tvoří se kolona. Kam uhneš?', labels: { stop: '◀ Vlevo', slow: 'Zůstat', go: 'Vpravo ▶' }, answer: left ? 'stop' : 'go', timeoutAs: 'slow', badTitle: 'Ulička zablokovaná',
    ok: left ? 'Správně. V levém pruhu uhýbáš vlevo, v ostatních pruzích vpravo. Ulička vznikne mezi levým a vedlejším pruhem.' : 'Správně. V pravém pruhu uhýbáš vpravo (klidně i na odstavný pruh). Ulička vznikne mezi levým pruhem a ostatními.',
    bad: 'Uličku tvoř hned, jak se tvoří kolona: řidiči v levém pruhu uhýbají vlevo, ve všech ostatních pruzích vpravo. Sanitka teď nemůže projet.' };
  ph.onStart = () => { lead.braking = true; };
  ph.onChoice = eff => {
    const lat = eff === 'stop' ? 0.85 : eff === 'go' ? -0.85 : 0, nx = x0 - lat;
    blocked = Math.abs(nx) < 2.0;
    sc.route = S.route = laneRoute(x0, lat, P.s + 0.5, J - 5);
  };
  sc.phases = [ph];
  sc.update = (dt, t) => {
    if (!ambOn && S.pi >= 1 && P.v < 4) {
      ambOn = true; amb.conflictS = 150 + P.s; amb.activate(5.5, 15); sc.siren = amb;
      if (blocked) amb.stopAt = 150 + P.s - 8;
    }
    if (ambOn) {
      for (const c of jam) { const tx = Math.sign(c.position.x) * 2.6; c.position.x += (tx - c.position.x) * Math.min(1, dt * 1.5); }
      if (!hint) lead.xOff = (lead.xOff || 0) + (sg * 0.85 - (lead.xOff || 0)) * Math.min(1, dt * 1.5);
      if (!hint) nb.xOff = (nb.xOff || 0) + (Math.sign(xn) * 0.85 - (nb.xOff || 0)) * Math.min(1, dt * 1.5);
      if (endT == null && ((blocked && amb.v < 0.1 && amb.s > 100) || (!blocked && amb.s > 150 + P.s + 30))) endT = t + (blocked ? 2.5 : 1.2);
      if (endT != null && t > endT) { sc.siren = null; AU.siren(0, 0); endScene(); }
    }
  };
  return sc;
}

/* ---------- 8) vjezd na dálnici z připojovacího pruhu ---------- */
function scOnRamp(T) {
  const variant = weighted({ beside: 0.45, gap: 0.33, behind_fast: 0.22 });
  const sc = newScene({ id: 'onramp', title: 'Vjezd na dálnici', place: pick(['Dálnice D1 – nájezd Jihlava', 'Dálnice D8 – nájezd Lovosice', 'Dálnice D35 – nájezd Olomouc']), env: 'Dálnice · jedeš po připojovacím pruhu', kmh: 80, fog: 'hwy' });
  sc.q = 'Zařadíš se teď?'; sc.nav = { text: 'Zařaď se do pravého pruhu', arrow: '←' };
  const v = sc.v, trig = 60, stopS = trig + decDist(v, T), M = stopS + 6, tT = trig / v;
  const r = new Route(5.25, 0).line(M); const sM = r.len; r.shift(3.5, 42).line(3000); sc.route = r.done(); sc.navWin = [trig - 10, M + 40]; sc.navDir = 'L';
  sc.endS = M + 110;
  buildHighway(sc, { len: M + 700, ramp: [-60, M + 90], gantryS: M + 160, gantryText: 'Praha|' + rand(60, 140).toFixed(0) + ';Brno|' + rand(40, 90).toFixed(0) });
  const labels = { stop: 'Zastavit', slow: 'Pustit ho', go: 'Zařadit se' };
  const crashS = r.sWhere(s => r.at(s).x <= 1.75 + 1.9, sM);
  for (let i = 0; i < 3; i++) spawn(sc, makeCar(pick(CAR_COLORS)), [[-1.75, Z(-200 - i * 120)], [-1.75, Z(5000)]], { v: 31 + i });
  const ph = { type: 'moving', triggerS: trig, stopS, labels };
  if (variant === 'gap') {
    labels.slow = 'Zpomalit';
    spawn(sc, makeCar(pick(CAR_COLORS)), [[1.75, Z(M + 60)], [1.75, Z(6000)]], { v: 24 });
    Object.assign(ph, { answer: 'go', slowTo: 55, ok: 'Pravý pruh byl volný. Na připojovacím pruhu zrychli na rychlost provozu a plynule se zařaď.', bad: 'Pravý pruh byl volný. Zastavovat na připojovacím pruhu bez důvodu je nebezpečné, auta za tebou to nečekají.' });
  } else {
    const fast = variant === 'behind_fast', TP = [[1.75, Z(-400)], [1.75, Z(6000)]];
    const tr = spawn(sc, fast ? makeCar(pick(CAR_COLORS)) : makeVan(pick([0xf2f2f2, 0x2a4f8c, 0xc23b22])), TP, { v: fast ? 33 : 24, conflictS: 400 + crashS, tA: crashS / v + 0.2, maxV: 40 });
    Object.assign(ph, { answer: 'slow', accept: ['stop'], slowTo: 50, hazard: tr, static: false, clear: 9, fallbackS: M + 60,
      ok: fast ? 'Pravým pruhem se rychle blížilo auto. Nechat ho projet a zařadit se za něj je správné, řidiče v průběžném pruhu nesmíš ohrozit.' : 'Vedle tebe jela dodávka. Zpomalit, nechat ji projet a zařadit se za ni je správné. Zipování tu neplatí, přednost má provoz na dálnici.',
      bad: fast ? 'Pravým pruhem se rychle blížilo auto. Kdo se připojuje, nesmí ohrozit řidiče v průběžném pruhu, podívej se do zrcátka.' : 'Vedle tebe jela dodávka. Při připojování nesmíš ohrozit řidiče v průběžném pruhu, zipování tu neplatí.' });
    ph.crashCheck = () => { const p = tr.pos, q = S.route.at(P.s); const ds = -p.z + q.z; return Math.abs(p.x - q.x) < 1.75 && ds > -3.8 && ds < 4.4; };
    ph.canResume = () => tr.s > tr.conflictS + 9;
  }
  sc.phases = [ph]; return sc;
}
