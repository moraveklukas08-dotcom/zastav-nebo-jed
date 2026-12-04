/* ============================== křižovatky 2: lomená hlavní, pořadí aut, vlevo na zelenou ============================== */
// značky a čáry pro ramena křižovatky v X; main = ramena hlavní silnice (světové strany, S = odkud jede hráč)
function junctionSigns(G, X, main, mine) {
  const bent = !/^(NS|SN|EW|WE)$/.test(main);
  const put = (type, x, s, from, o = {}) => bent ? addShaped(G, type, x, s, armsFor(main, from), o) : addSign(G, type, x, s, o);
  const arms = { N: [-5.2, X + 7.4, Math.PI], E: [7.4, X + 5.2, Math.PI / 2], W: [-7.4, X - 5.2, -Math.PI / 2] };
  for (const a of 'NEW') {
    const [x, s, rot] = arms[a];
    if (main.includes(a)) { if (bent) put('main', x, s, a, { rot, size: 0.7 }); continue; }
    put('yield', x, s, a, { rot, size: 0.7 });
    for (let i = 0; i < 6; i++) {
      if (a === 'N') line(G, -0.3 - i * 0.6, X + 4.6, 0.3, 0.4);
      else if (a === 'E') line(G, 4.6, X + 0.3 + i * 0.6, 0.4, 0.3);
      else line(G, -4.6, X - 0.3 - i * 0.6, 0.4, 0.3);
    }
  }
  if (mine === 'main') put('main', 4.6, X - 30, 'S');
  else if (mine === 'yield') { put('yield', 4.4, X - 5.8, 'S'); for (let i = 0; i < 6; i++) line(G, 0.35 + i * 0.58, X - 5, 0.34, 0.45); }
}
// trasa auta (bodů) postavená z úseků; start + směr
function pathFrom(x, z, dx, dz, build) { const r = new Route(x, z); r.dx = dx; r.dz = dz; build(r); return r.pts; }
const distTo = a => { const p = S.route.at(P.s), q = a.pos; return Math.hypot(p.x - q.x, p.z - q.z); };
function townScene(o, city) {
  return newScene({ ...o, place: city ? pick(['Praha – Strašnice', 'Brno – Husovice', 'Plzeň – Doubravka', 'Ostrava – Poruba', 'Olomouc – Hodolany']) : pick(['Bystřice', 'Nové Město', 'Kamenice', 'Lhota', 'Sedlec']), env: (city ? 'Město' : 'Obec') + ' · ' + o.env, fog: city ? 'city' : 'village' });
}
function buildTown(sc, city, X, len) { if (city) { buildCity(sc, { len, crossS: X, panel: 0.25 }); cityPeds(sc, X, len); } else buildVillage(sc, { len, crossS: X, name: sc.place, churchS: X + 120, life: [] }); }

/* ---------- 1) lomená hlavní silnice ---------- */
function scBent(T) {
  const city = chance(0.5), variant = weighted({ leftMain: 0.28, rightSide: 0.24, sideOncoming: 0.26, mainLeave: 0.22 });
  const sc = townScene({ id: 'bent', title: 'Lomená hlavní silnice', env: 'hlavní silnice zatáčí', kmh: 40 }, city);
  const v = sc.v, trig = 55, X = trig + decDist(v, T) + 7.2, tT = trig / v; sc.endS = X + 50;
  buildTown(sc, city, X, X + 260);
  const G = sc.group, zF = Z(X + 1.75), zN = Z(X - 1.75);
  let ph;
  if (variant === 'leftMain') {
    // jedu po hlavní, která zatáčí doleva; proti mně čeká auto z vedlejší
    const r = new Route(1.75, 0).line(X - 5); const sArc = r.len; r.arc(6.75, Math.PI / 2).line(220).done(); r.limit(sArc - 2, sArc + 11, 4.2);
    sc.route = r; sc.navS = sArc; sc.endS = sArc + 11 + 45; sc.nav = { text: 'Po hlavní vlevo', arrow: '←' };
    junctionSigns(G, X, 'SW', 'main');
    const OP = [[-1.75, Z(X + 160)], [-1.75, Z(-200)]];
    const w = spawn(sc, makeCar(pick(CAR_COLORS)), OP, { v: 9, conflictS: 160 - 7.4, stopAt: 160 - 7.4, tA: tT + T * 0.45 }); w.releaseAt = sArc + 12;
    ph = { type: 'moving', triggerS: trig, stopS: X - 5, answer: 'go', ok: 'Hlavní silnice zatáčí doleva a ty po ní jedeš. Auto proti tobě je na vedlejší, takže čeká na tebe, i když odbočuješ vlevo.', bad: 'Jel jsi po hlavní silnici, která zatáčí vlevo (ukazuje to tabulka pod značkou). Auto proti tobě stálo u značky Dej přednost v jízdě.' };
  } else if (variant === 'rightSide') {
    // jedu po hlavní (zatáčí doleva), ale rovně; zprava z vedlejší čeká auto
    sc.nav = { text: 'Rovně (hlavní zatáčí vlevo)', arrow: '↑' };
    junctionSigns(G, X, 'SW', 'main');
    const RP = [[150, zF], [-420, zF]];
    const a = spawn(sc, makeCar(pick(CAR_COLORS)), RP, { v: 9, conflictS: 150 - 7.2, stopAt: 150 - 7.2, tA: tT + T * 0.5 }); a.releaseAt = X + 4;
    ph = { type: 'moving', triggerS: trig, stopS: X - 7.2, answer: 'go', ok: 'Přijíždíš po hlavní silnici, takže máš přednost, i když z ní pokračuješ rovně. Auto zprava je na vedlejší a musí počkat.', bad: 'Přijížděl jsi po hlavní silnici. Auto zprava stálo u značky Dej přednost v jízdě, pravidlo pravé ruky tu neplatí.' };
  } else if (variant === 'sideOncoming') {
    // jsem na vedlejší; hlavní vede od protijedoucích doprava, protijedoucí po ní odbočuje vlevo přede mnou
    sc.nav = { text: 'Rovně', arrow: '↑' };
    junctionSigns(G, X, 'NE', 'yield');
    const pts = pathFrom(-1.75, Z(X + 160), 0, 1, r => r.line(156.5).arc(5.25, Math.PI / 2).line(200));
    const cS = sNearPts(pts, 1.75, Z(X - 1.45));
    const car = makeCar(pick(CAR_COLORS)); car.userData.setBlink('left');
    const a = spawn(sc, car, pts, { v: 9, conflictS: cS, tA: tT + T + 0.6 });
    ph = { type: 'moving', triggerS: trig, stopS: X - 7.2, answer: 'stop', hazard: a, crashS: X - 4.55, clear: 6, ok: 'Jsi na vedlejší silnici. Protijedoucí auto jede po hlavní, která tu zatáčí, a má přednost, i když odbočuje vlevo.', bad: 'Hlavní silnice tu zatáčí (podívej se na tabulku pod značkou). Protijedoucí auto po ní jelo a mělo přednost, přestože odbočovalo vlevo.' };
    const ph2 = { type: 'standing', crashS: X - 4.55 };
    if (vchance(0.5)) {
      const c2 = makeCar(pick(CAR_COLORS)); c2.userData.setBlink('left');
      const b = spawn(sc, c2, pts, { v: 9, conflictS: cS, delay: HIDDEN });
      Object.assign(ph2, { answer: 'stop', hazard: b, clear: 6, ok: 'Po hlavní jelo další auto. Počkat bylo správně.', bad: 'Po hlavní silnici jelo další auto a ty jsi mu vjel do cesty.' });
      ph2.onPrep = () => b.activate(T + 1.5, 9);
    } else Object.assign(ph2, { answer: 'go', ok: 'Hlavní silnice je volná, můžeš jet.', bad: 'Hlavní silnice byla volná. Zbytečné čekání zdržuje ostatní.' });
    sc.phases = [ph, ph2]; return sc;
  } else {
    // jedu po hlavní, která zatáčí doprava, ale já rovně (z hlavní odbočuji); auto zprava po hlavní pokračuje
    sc.nav = { text: 'Rovně (hlavní zatáčí vpravo)', arrow: '↑' };
    junctionSigns(G, X, 'SE', 'main');
    const pts = pathFrom(150, zF, -1, 0, r => r.line(146.5).arc(5.25, Math.PI / 2).line(200));
    const cS = sNearPts(pts, 1.75, Z(X + 1.45));
    const car = makeCar(pick(CAR_COLORS)); car.userData.setBlink('left');
    const a = spawn(sc, car, pts, { v: 9, conflictS: cS, tA: tT + T + 0.55 });
    ph = { type: 'moving', triggerS: trig, stopS: X - 7.2, answer: 'stop', hazard: a, crashS: X - 1.65, clear: 6, ok: 'Oba jedete po hlavní. Ty z ní ale odbočuješ (jedeš rovně, hlavní zatáčí vpravo), proto dáváš přednost autu, které po hlavní pokračuje.', bad: 'Hlavní silnice zatáčela doprava a ty jsi z ní jel rovně. Auto zprava po hlavní pokračovalo a mělo přednost.' };
    const ph2 = { type: 'standing', answer: 'go', ok: 'Auto po hlavní projelo, cesta je volná.', bad: 'Cesta byla volná. Zbytečné čekání zdržuje ostatní.' };
    sc.phases = [ph, ph2]; return sc;
  }
  sc.phases = [ph]; return sc;
}

/* ---------- 2) kdo jede první: pořadí tří aut ---------- */
function scOrder(T) {
  const city = chance(0.6), variant = weighted({ equal: 0.36, signs: 0.32, side: 0.32 });
  const sc = townScene({ id: 'order', title: 'Kdo jede první?', env: 'tři auta na křižovatce', kmh: 40 }, city);
  sc.q = 'Můžeš už jet?';
  const v = sc.v, trig = 55, X = trig + decDist(v, T) + 7.2, tT = trig / v; sc.endS = X + 50;
  buildTown(sc, city, X, X + 260);
  const G = sc.group, zF = Z(X + 1.75), zN = Z(X - 1.75);
  const OP = [[-1.75, Z(X + 160)], [-1.75, Z(-200)]], RP = [[150, zF], [-420, zF]], LP = [[-150, zN], [420, zN]];
  if (variant === 'side') {
    // vedlejší silnice, jedu rovně: nejdřív auto zleva, pak zprava, až potom já
    sc.nav = { text: 'Rovně', arrow: '↑' };
    junctionSigns(G, X, 'EW', 'yield');
    const L = spawn(sc, makeCar(pick(CAR_COLORS)), LP, { v: 11, conflictS: 150 + 1.75, tA: tT + T + 0.7 });
    const R = spawn(sc, makeCar(pick(CAR_COLORS)), RP, { v: 11, conflictS: 150 - 1.75, tA: tT + 2.5 * T + 7 });
    const ph = { type: 'moving', triggerS: trig, stopS: X - 7.2, answer: 'stop', hazard: L, crashS: X - 4.85, ok: 'Jsi na vedlejší: pouštíš auto zleva i zprava. Teď jede auto zleva.', bad: 'Ze strany přijíždělo auto po hlavní silnici. Z vedlejší jedeš až poslední.' };
    const ph2 = { type: 'standing', answer: 'stop', hazard: R, crashS: X - 1.35, clear: 7, ok: 'Po autě zleva jede ještě auto zprava. Ty jsi až třetí.', bad: 'Zprava jelo auto po hlavní silnici. Z vedlejší jsi na řadě až po něm.' };
    ph2.onPrep = () => { if (!R.meet(T + 1.6)) R.activate(T + 1.6, 11); };
    const ph3 = { type: 'standing', answer: 'go', ok: 'Obě auta z hlavní projela. Teď jsi na řadě ty.', bad: 'Hlavní silnice byla volná a byl jsi na řadě. Zbytečné čekání zdržuje.' };
    sc.phases = [ph, ph2, ph3]; return sc;
  }
  // odbočuji vlevo; protijedoucí jede rovně, zprava čeká další auto
  const r = new Route(1.75, 0).line(X - 5); const sArc = r.len; r.arc(6.75, Math.PI / 2).line(220).done(); r.limit(sArc - 2, sArc + 11, 4.2);
  sc.route = r; sc.navS = sArc; sc.endS = sArc + 11 + 45; sc.nav = { text: 'Odbočíš vlevo', arrow: '←' };
  const crashS = r.sWhere(s => r.at(s + 2.2).x <= -0.85, sArc - 3), fp = r.at(crashS + 2.2), cS = sNearPts(OP, -1.75, fp.z);
  const O = spawn(sc, makeCar(pick(CAR_COLORS)), OP, { v: 10, conflictS: cS, tA: tT + T + 0.7 });
  const R = spawn(sc, makeCar(pick(CAR_COLORS)), RP, { v: 9, conflictS: 150 - 7.2, stopAt: 150 - 7.2, tA: tT + T * 0.35 });
  const ph = { type: 'moving', triggerS: trig, stopS: X - 5, answer: 'stop', hazard: O, crashS, clear: 7 };
  if (variant === 'equal') {
    // rovnocenná křižovatka: 1. protijedoucí (nikdo zprava), 2. auto zprava, 3. já
    Object.assign(ph, { ok: 'Odbočuješ vlevo, takže pouštíš protijedoucího i auto zprava. První jede protijedoucí, ten nemá nikoho zprava.', bad: 'Protijedoucí auto jelo rovně. Při odbočení vlevo mu musíš dát přednost.' });
    const mx = -3.25, sM = r.sNear(mx, zF);
    const ph2 = { type: 'standing', answer: 'stop', hazard: R, crashS: sM - 1.5, clear: 7, fallbackS: sM + 14, ok: 'Po protijedoucím jede auto zprava. To má přednost před tebou.', bad: 'Auto zprava mělo přednost před tebou a jelo do stejné ulice jako ty.' };
    ph2.crashCheck = () => distTo(R) < 3.2;
    ph2.onPrep = () => { R.release(13); R.conflictS = 150 + mx; };
    const ph3 = { type: 'standing', answer: 'go', ok: 'Protijedoucí i auto zprava projeli. Teď jsi na řadě ty.', bad: 'Křižovatka byla volná a byl jsi na řadě. Zbytečné čekání zdržuje.' };
    sc.phases = [ph, ph2, ph3]; return sc;
  }
  // hlavní silnice rovně: 1. protijedoucí po hlavní, 2. já (také po hlavní), 3. auto zprava z vedlejší
  junctionSigns(G, X, 'SN', 'main');
  R.releaseAt = sArc + 12;
  Object.assign(ph, { ok: 'Oba jedete po hlavní, ale ty odbočuješ vlevo. Protijedoucí jede první.', bad: 'Protijedoucí auto jelo po hlavní rovně. Při odbočení vlevo mu musíš dát přednost.' });
  const ph2 = { type: 'standing', answer: 'go', ok: 'Auto zprava je na vedlejší a čeká, dokud neodbočíš. Teď jsi na řadě ty.', bad: 'Auto zprava stálo u značky Dej přednost v jízdě. Po protijedoucím jsi byl na řadě ty.' };
  sc.phases = [ph, ph2]; return sc;
}

/* ---------- 4) vlevo na plnou zelenou: protijedoucí a chodci v ulici, kam odbočuji ---------- */
function scGreenLeft(T) {
  const variant = weighted({ both: 0.4, peds: 0.32, car: 0.28 });
  const sc = newScene({ id: 'gleft', title: 'Vlevo na zelenou', place: pick(['Praha – Vinohrady', 'Brno – Královo Pole', 'Ostrava – Zábřeh', 'Plzeň – Bory', 'Liberec – centrum']), env: 'Město · plná zelená, odbočuješ vlevo', kmh: 40, fog: 'city' });
  sc.nav = { text: 'Odbočíš vlevo', arrow: '←' };
  const v = sc.v, trig = 55, X = trig + decDist(v, T) + 5, tT = trig / v;
  const r = new Route(1.75, 0).line(X - 5); const sArc = r.len; r.arc(6.75, Math.PI / 2).line(220).done(); r.limit(sArc - 2, sArc + 11, 4.2);
  sc.route = r; sc.navS = sArc; sc.endS = sArc + 11 + 45;
  const G = sc.group, zF = Z(X + 1.75), zN = Z(X - 1.75), ZX = -10;
  buildCity(sc, { len: X + 260, crossS: X, panel: 0.3 }); cityPeds(sc, X, X + 260);
  line(G, 1.75, X - 5, 3.3, 0.45); line(G, -1.75, X + 5, 3.3, 0.45); line(G, 12.2, X + 1.75, 0.45, 3.3); line(G, -12.2, X - 1.75, 0.45, 3.3);
  zebra(G, ZX, X, true, 7, 3); zebra(G, -ZX, X, true, 7, 3);
  const mk = (x, s, rot, st) => { const t = makeTrafficLight(); t.position.set(x, 0, Z(s)); t.rotation.y = rot; G.add(t); t.userData.set(st); return t; };
  mk(4.2, X - 5.6, 0, 'green'); mk(-4.2, X + 5.6, Math.PI, 'green'); mk(12.8, X + 4.6, Math.PI / 2, 'red'); mk(-12.8, X - 4.6, -Math.PI / 2, 'red');
  // auta z boku stojí na červenou
  spawn(sc, makeCar(pick(CAR_COLORS)), [[150, zF], [-420, zF]], { s0: 150 - 14.6, v: 0, tv: 0, stopAt: 150 - 14.6 });
  spawn(sc, makeCar(pick(CAR_COLORS)), [[-150, zN], [420, zN]], { s0: 150 - 14.6, v: 0, tv: 0, stopAt: 150 - 14.6 });
  // protijedoucí
  const OP = [[-1.75, Z(X + 160)], [-1.75, Z(-200)]];
  const carCrash = r.sWhere(s => r.at(s + 2.2).x <= -0.85, sArc - 3), cS = sNearPts(OP, -1.75, r.at(carCrash + 2.2).z);
  // chodci přes ulici, do které odbočuji (mají také zelenou)
  const pedCrash = r.sWhere(s => r.at(s + 2.2).x <= ZX + 1.7, sArc);
  const PP = dx => [[ZX + dx, Z(X - 5.2)], [ZX + dx, Z(X + 5)], [ZX + dx - 30, Z(X + 5)]];
  const walkers = variant === 'car' ? null : [0.45, -0.45].map((dx, k) => { const p = spawn(sc, makePerson(), PP(dx), { v: 0, tv: 0, s0: k ? 0 : 1.1, conflictS: 6.95 + (k ? 0 : 1.1), maxV: 3 }); p.y = 0.15; return p; });
  const ped = walkers && walkers[1];
  const go = (t) => walkers.forEach(p => startWalk(p, t, 0.9, 2.0));
  const pedOk = 'Chodci přecházeli ulici, do které odbočuješ. Při odbočování je musíš nechat přejít, i když máš zelenou.';
  const pedBad = 'Přes ulici, do které jsi odbočoval, přecházeli chodci. Na zelenou jdou i oni a musíš je nechat přejít.';
  if (variant === 'peds') {
    spawn(sc, makeCar(pick(CAR_COLORS)), OP, { v: 12, conflictS: cS, tA: tT + T + 16 });
    const ph = { type: 'moving', triggerS: trig, stopS: pedCrash - 1.2, answer: 'stop', hazard: ped, crashS: pedCrash, kind: 'vulnerable', clear: 2.5, ok: pedOk, bad: pedBad };
    ph.onStart = () => go(predictT(pedCrash - 4) + 0.4);
    sc.phases = [ph]; return sc;
  }
  const O = spawn(sc, makeCar(pick(CAR_COLORS)), OP, { v: 12, conflictS: cS, tA: tT + T + 0.7 });
  // čekám uprostřed křižovatky a dívám se doleva do ulice, kam odbočuji
  sc.update = () => { const k = P.s > sArc - 6 && P.s < sArc + 6 && P.mode !== 'cruise' ? 0.55 : 0; sc.look = (sc.look || 0) + (k - (sc.look || 0)) * 0.06; };
  const ph = { type: 'moving', triggerS: trig, stopS: sArc + 1.2, answer: 'stop', hazard: O, crashS: carCrash, clear: 7, ok: 'Plná zelená neznamená přednost. Při odbočení vlevo pouštíš protijedoucí auta.', bad: 'Měl jsi plnou zelenou, ale protijedoucí auto jelo rovně a mělo přednost.' };
  if (variant === 'car') {
    const ph2 = { type: 'standing', answer: 'go', ok: 'Protisměr je volný a v ulici nikdo nepřechází. Můžeš odbočit.', bad: 'Bylo volno. Zbytečné čekání uprostřed křižovatky zdržuje ostatní.' };
    sc.phases = [ph, ph2]; return sc;
  }
  const ph2 = { type: 'standing', answer: 'stop', hazard: ped, crashS: pedCrash, kind: 'vulnerable', clear: 2.5, ok: 'Auto projelo, ale v ulici, kam odbočuješ, přecházejí chodci. ' + pedOk.split('. ')[1], bad: pedBad };
  ph2.onPrep = () => go(predictT(pedCrash - 4) + 1.8);
  const ph3 = { type: 'standing', answer: 'go', ok: 'Chodci přešli, teď můžeš odbočit.', bad: 'Chodci už byli na chodníku. Zbytečné čekání zdržuje.' };
  sc.phases = [ph, ph2, ph3]; return sc;
}
