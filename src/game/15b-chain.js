/* ============================== souvislá jízda: víc situací v jedné trase ============================== */
// Každý úsek si nejdřív naplánuje, kde bude (křižovatka, zastávka, přechod). Pak se postaví jedna
// ulice se vším najednou a teprve potom úseky přidají značky, auta a fáze rozhodování.
// Auta a chodci pozdějších úseků se rozjedou ("prime") až ve chvíli, kdy se k nim hráč blíží,
// takže jejich načasování sedí i tehdy, když hráč předtím stál na STOPce nebo čekal u přechodu.
const CHAIN_GAP = 75, PRIME_LEAD = 50;
function primeAt(sc, s, fn) { (sc.primes = sc.primes || []).push({ s, fn }); }
function runPrimes(sc) { if (!sc.primes) return; for (const p of sc.primes) if (!p.done && P.s >= p.s) { p.done = true; p.fn(); } }
function hiddenCar(sc, pts, o) { return spawn(sc, makeCar(pick(CAR_COLORS)), pts, { ...o, delay: HIDDEN }); }
// chodec stojí na chodníku a vyrazí tak, aby do konfliktního místa došel za tA sekund
function startWalk(a, tA, vmin = 1.0, vmax = 2.2) { a.started = true; a.delay = 0; a.stopAt = null; const rem = a.conflictS - a.s; a.v = a.tv = THREE.MathUtils.clamp(rem / Math.max(0.5, tA), vmin, vmax); }
function crossPaths(X) { const zF = Z(X + 1.75), zN = Z(X - 1.75); return { LP: [[-150, zN], [420, zN]], RP: [[150, zF], [-420, zF]] }; }

/* ---------- úseky ---------- */
function stStop(sc, T, trig) {
  const stopS = trig + decDist(sc.v, T), X = stopS + 7.2, withCar = vchance(0.6), right = vchance(0.5);
  return { label: 'Značka STOP', cat: CATS.stop, trig, cross: X, walls: true, end: X + 10, fill() {
    const G = sc.group, { LP, RP } = crossPaths(X);
    addSign(G, 'stop', 4.4, X - 5.8); line(G, 1.75, X - 5, 3.3, 0.5); addPlated(G, 'stop', 4.5, X - 85, '80 m', { size: 0.7 });
    addSign(G, 'main', -5.6, X + 5.6, { rot: -Math.PI / 2 }); addSign(G, 'main', 5.6, X - 5.7, { rot: Math.PI / 2 });
    const ph = { type: 'moving', triggerS: trig, stopS, answer: 'stop' };
    if (withCar) {
      const a = hiddenCar(sc, LP, { v: 12, conflictS: 150 + 1.75 });
      primeAt(sc, trig - PRIME_LEAD, () => a.activate(predictT(trig) + T + 0.7, 12));
      Object.assign(ph, { hazard: a, crashS: X - 4.85, ok: 'Značka STOP: vždy zastavit na čáře. Zleva navíc jelo auto po hlavní.', bad: 'Projel jsi STOP a vjel do cesty autu na hlavní silnici.' });
    } else {
      Object.assign(ph, { ok: 'U značky STOP zastavuješ vždy, i když nic nejede.', bad: 'Značka STOP znamená vždy zastavit. Projetí je přestupek, i když nic nejelo.' });
      ph.canResume = () => P.stopT > 1.2;
    }
    const ph2 = { type: 'standing' };
    if (right) {
      const b = hiddenCar(sc, RP, { v: 12, conflictS: 150 - 1.75 });
      Object.assign(ph2, { answer: 'stop', hazard: b, crashS: X - 1.35, clear: 7, ok: 'Zprava jelo auto po hlavní. Počkat bylo správně.', bad: 'Zprava jelo auto po hlavní silnici a vjel jsi mu do cesty.' });
      ph2.onPrep = () => b.activate(T + 1.6, 12);
    } else {
      const b = hiddenCar(sc, LP, { v: 12, conflictS: 150 + 1.75 });
      Object.assign(ph2, { answer: 'go', ok: 'Hlavní je volná, auto zleva je daleko. Můžeš jet.', bad: 'Hlavní byla volná. Dlouhé čekání u STOP zdržuje provoz za tebou.' });
      ph2.onPrep = () => b.activate(T + 9, 12);
    }
    return [ph, ph2];
  } };
}
function stMain(sc, T, trig) {
  const stopS = trig + decDist(sc.v, T), X = stopS + 7.2, yields = vchance(0.62);
  return { label: 'Hlavní silnice', cat: CATS.main, trig, cross: X, end: X + 10, fill() {
    const G = sc.group, { LP, RP } = crossPaths(X);
    addSign(G, 'main', 4.6, X - 30);
    addSign(G, 'yield', 7.4, X + 5.2, { rot: Math.PI / 2 }); addSign(G, 'yield', -7.4, X - 5.2, { rot: -Math.PI / 2 });
    for (let i = 0; i < 6; i++) { line(G, 4.6, X + 0.3 + i * 0.6, 0.4, 0.3); line(G, -4.6, X - 0.3 - i * 0.6, 0.4, 0.3); }
    const w = spawn(sc, makeCar(pick(CAR_COLORS)), LP, { s0: 150 - 7.2, v: 0, tv: 0, stopAt: 150 - 7.2 }); w.releaseAt = X + 4;
    const ph = { type: 'moving', triggerS: trig, stopS };
    if (yields) {
      const a = hiddenCar(sc, RP, { v: 9.5, conflictS: 150 - 7.2, stopAt: 150 - 7.2 }); a.releaseAt = X + 4;
      primeAt(sc, trig - PRIME_LEAD, () => a.activate(predictT(trig) + T * 0.6, 9.5));
      Object.assign(ph, { answer: 'go', ok: 'Jedeš po hlavní. Auta z vedlejší ti dávají přednost.', bad: 'Auta z vedlejší čekala. Na hlavní máš přednost, zbytečně jsi brzdil.' });
    } else {
      const a = hiddenCar(sc, RP, { v: 8.5, conflictS: 150 - 1.75 });
      primeAt(sc, trig - PRIME_LEAD, () => a.activate(predictT(trig) + T + 0.45, 8.5));
      Object.assign(ph, { answer: 'stop', hazard: a, crashS: X - 1.35, ok: 'Auto z vedlejší nebrzdilo. I na hlavní musíš sledovat ostatní.', bad: 'Auto z vedlejší ti nedalo přednost. Přednost neznamená, že ti nikdo nevjede do cesty.' });
    }
    return [ph];
  } };
}
function stRight(sc, T, trig) {
  const stopS = trig + decDist(sc.v, T), X = stopS + 7.2, variant = weighted({ right: 0.45, left_yields: 0.33, left_ignores: 0.22 }), extra = vchance(0.5);
  return { label: 'Pravidlo pravé ruky', cat: CATS.right, trig, cross: X, end: X + 10, fill() {
    const { LP, RP } = crossPaths(X), ph = { type: 'moving', triggerS: trig, stopS, answer: 'stop' };
    const at = (a, k) => primeAt(sc, trig - PRIME_LEAD, () => a.activate(predictT(trig) + k, a.v0));
    if (variant === 'right') {
      const a = hiddenCar(sc, RP, { v: 9.5, conflictS: 150 - 1.75 }); at(a, T + 0.5);
      Object.assign(ph, { hazard: a, crashS: X - 1.35, ok: 'Křižovatka bez značek: přednost má auto zprava.', bad: 'Zprava přijíždělo auto. Na křižovatce bez značek mělo přednost ono.' });
      if (extra) { const b = hiddenCar(sc, LP, { v: 9, conflictS: 150 - 7.2, stopAt: 150 - 7.2 }); b.releaseAt = X + 3; at(b, T * 0.5); }
    } else if (variant === 'left_yields') {
      const b = hiddenCar(sc, LP, { v: 9, conflictS: 150 - 7.2, stopAt: 150 - 7.2 }); b.releaseAt = X + 3; at(b, T * 0.55);
      Object.assign(ph, { answer: 'go', ok: 'Auto zleva ti dává přednost, ty pro něj přijíždíš zprava.', bad: 'Auto zleva čekalo na tebe. Zbytečné zastavení mate ostatní řidiče.' });
    } else {
      const a = hiddenCar(sc, LP, { v: 10.5, conflictS: 150 + 1.75 }); at(a, T + 0.45);
      Object.assign(ph, { hazard: a, crashS: X - 4.85, ok: 'Auto zleva nezpomalilo. Přednost jsi měl ty, ale nehodě musíš předejít.', bad: 'Auto zleva přednost nedalo. Platí princip omezené důvěry.' });
    }
    return [ph];
  } };
}
function stYield(sc, T, trig) {
  const stopS = trig + decDist(sc.v, T), X = stopS + 7.2, variant = weighted({ left: 0.33, right: 0.3, clear: 0.37 });
  return { label: 'Dej přednost v jízdě', cat: CATS.main, trig, cross: X, end: X + 10, fill() {
    const G = sc.group, { LP, RP } = crossPaths(X);
    addSign(G, 'yield', 4.4, X - 5.8); for (let i = 0; i < 6; i++) line(G, 0.35 + i * 0.58, X - 5, 0.34, 0.45); addPlated(G, 'yield', 4.5, X - 85, '80 m', { size: 0.7 });
    addSign(G, 'main', -5.6, X + 5.6, { rot: -Math.PI / 2 }); addSign(G, 'main', 5.6, X - 5.7, { rot: Math.PI / 2 });
    const ph = { type: 'moving', triggerS: trig, stopS };
    if (variant === 'left') {
      const a = hiddenCar(sc, LP, { v: 12, conflictS: 150 + 1.75 });
      primeAt(sc, trig - PRIME_LEAD, () => a.activate(predictT(trig) + T + 0.7, 12));
      Object.assign(ph, { answer: 'stop', hazard: a, crashS: X - 4.85, ok: 'Dej přednost v jízdě: zleva jelo auto po hlavní, musel jsi ho nechat projet.', bad: 'Zleva jelo auto po hlavní silnici. Značka Dej přednost v jízdě ti ukládá ho pustit.' });
    } else if (variant === 'right') {
      const a = hiddenCar(sc, RP, { v: 11, conflictS: 150 - 1.75 });
      primeAt(sc, trig - PRIME_LEAD, () => a.activate(predictT(trig) + T + 0.5, 11));
      Object.assign(ph, { answer: 'stop', hazard: a, crashS: X - 1.35, ok: 'Zprava jelo auto po hlavní. Dej přednost znamená počkat.', bad: 'Zprava jelo auto po hlavní silnici a ty jsi byl na vedlejší.' });
    } else {
      const a = hiddenCar(sc, RP, { v: 11, conflictS: 150 - 1.75 });
      primeAt(sc, trig - PRIME_LEAD, () => a.activate(Math.max(0.5, predictT(trig) - 0.6), 11));
      Object.assign(ph, { answer: 'slow', accept: ['go'], slowTo: 18, ok: 'Hlavní byla volná. U značky Dej přednost stačí zpomalit a rozhlédnout se, zastavit nemusíš.', bad: 'Hlavní silnice byla volná. U Dej přednost v jízdě nemusíš zastavit, když nikoho neomezíš.' });
    }
    return [ph];
  } };
}
function stLight(sc, T, trig) {
  const stopS = trig + decDist(sc.v, T), X = stopS + 7.2, variant = weighted({ green: 0.36, red: 0.36, ambulance: 0.28 });
  return { label: 'Semafor', cat: CATS.light, trig, cross: X, end: X + 12, fill() {
    const G = sc.group, { LP, RP } = crossPaths(X);
    line(G, 1.75, X - 5, 3.3, 0.45); line(G, -1.75, X + 5, 3.3, 0.45); line(G, 5.2, X + 1.75, 0.45, 3.3); line(G, -5.2, X - 1.75, 0.45, 3.3);
    const mk = (x, s, r) => { const t = makeTrafficLight(); t.position.set(x, 0, Z(s)); t.rotation.y = r; G.add(t); return t; };
    const L1 = mk(4.2, X - 5.6, 0), L2 = mk(-4.2, X + 5.6, Math.PI), C1 = mk(5.6, X + 4.4, Math.PI / 2), C2 = mk(-5.6, X - 4.4, -Math.PI / 2);
    const ours = st => { L1.userData.set(st); L2.userData.set(st); sc.ours = st; }, cross = st => { C1.userData.set(st); C2.userData.set(st); };
    ours('green'); cross('red');
    const wl = spawn(sc, makeCar(pick(CAR_COLORS)), LP, { s0: 150 - 8.2, v: 0, tv: 0, stopAt: 150 - 8.2 });
    const ph = { type: 'moving', triggerS: trig, stopS };
    if (variant === 'green') {
      const wr = spawn(sc, makeCar(pick(CAR_COLORS)), RP, { s0: 150 - 8.2, v: 0, tv: 0, stopAt: 150 - 8.2 });
      Object.assign(ph, { answer: 'go', ok: 'Zelená a křižovatka je volná. Plynule pokračuj.', bad: 'Svítila zelená a nic nehrozilo. Zastavení na zelenou může způsobit nehodu zezadu.' });
    } else if (variant === 'red') {
      const wr = spawn(sc, makeCar(pick(CAR_COLORS)), RP, { s0: 150 - 8.2, v: 0, tv: 0, stopAt: 150 - 8.2 });
      wr.conflictS = 150 - 1.75;
      Object.assign(ph, { answer: 'stop', hazard: wr, crashS: X - 1.35, ok: 'Na žlutou máš zastavit, pokud to jde bezpečně. Tady to šlo.', bad: 'Naskočila žlutá a pak červená. Vjel jsi do cesty autům, která dostala zelenou.' });
      ph.canResume = () => sc.ours === 'green';
      ph.onStart = () => {
        ours('yellow'); sc.after(1.0, () => ours('red')); sc.after(2.6, () => cross('redyellow'));
        sc.after(3.4, () => { cross('green'); if (sc.pending !== ph) wr.release(9); sc.after(0.8, () => wl.release(9)); });
        sc.after(8.6, () => cross('yellow')); sc.after(9.6, () => cross('red')); sc.after(10.4, () => ours('redyellow')); sc.after(11.4, () => ours('green'));
      };
    } else {
      const amb = spawn(sc, makeVan(0xe3e63a, true), [[-260, Z(X + 1.75)], [260, Z(X + 1.75)]], { v: 13.5, conflictS: 260 + 1.75, delay: HIDDEN });
      primeAt(sc, trig - PRIME_LEAD, () => { amb.activate(predictT(trig) + T + 0.6, 13.5); sc.siren = amb; });
      Object.assign(ph, { answer: 'stop', hazard: amb, crashS: X - 1.35, clear: 9, ok: 'Vozidlo s modrým majákem a sirénou má přednost i na zelenou.', bad: 'Zleva jela sanitka s majákem a sirénou. Té musíš dát přednost i na zelenou.' });
      ph.onResume = () => { sc.siren = null; AU.siren(0, 0); };
    }
    return [ph];
  } };
}
function stZebra(sc, T, trig, kind) {
  const stopS = trig + decDist(sc.v, T), Zs = stopS + 4.2, variant = weighted({ right_ped: 0.4, oncoming: 0.3, away: 0.3 });
  const sw = kind === 'city' ? 5.2 : 4.4;
  return { label: 'Přechod pro chodce', cat: CATS.zebra, trig, zebra: Zs, end: Zs + 8, fill() {
    const G = sc.group; zebra(G, 0, Zs, false, 7, 4);
    addSign(G, 'crosswalk', sw - 0.8 + (kind === 'city' ? 0 : 0.6), Zs - 2.6); addSign(G, 'crosswalk', -(sw - 0.8 + (kind === 'city' ? 0 : 0.6)), Zs + 2.6, { rot: Math.PI });
    const ph = { type: 'moving', triggerS: trig, stopS, kind: 'vulnerable', crashS: Zs - 2.7 };
    const walk = (a, k) => primeAt(sc, trig - PRIME_LEAD, () => startWalk(a, predictT(trig) + k));
    if (variant === 'right_ped' || variant === 'away') {
      const pts = variant === 'right_ped' ? [[sw, Z(Zs - 14)], [sw, Z(Zs)], [-sw, Z(Zs)], [-sw, Z(Zs + 30)]] : [[sw, Z(Zs - 14)], [sw, Z(Zs + 40)]];
      const p = spawn(sc, makePerson(), pts, { s0: 4, v: 0, tv: 0, conflictS: 14 + sw - 1.75 }); p.y = 0.15; walk(p, T + 0.9);
      if (variant === 'right_ped') Object.assign(ph, { answer: 'stop', hazard: p, clear: sw - 0.8, ok: 'Chodec vstoupil na přechod. Musíš mu umožnit přejít.', bad: 'Chodec vstoupil na přechod. Řidič musí chodci na přechodu umožnit bezpečné přejití.' });
      else Object.assign(ph, { answer: 'go', kind: null, ok: 'Chodec šel kolem přechodu dál po chodníku. Mohl jsi plynule pokračovat.', bad: 'Chodec přechod nepoužil, šel dál po chodníku. Zastavení nebylo potřeba.' });
    } else {
      const car = hiddenCar(sc, [[-1.75, Z(Zs + 150)], [-1.75, Z(Zs - 60)]], { v: 11, conflictS: 150 - 4.6, stopAt: 150 - 4.6 });
      const pts = [[-sw, Z(Zs + 8)], [-sw, Z(Zs)], [sw, Z(Zs)], [sw, Z(Zs - 30)]];
      const p = spawn(sc, makePerson({ shirt: 0xf1c40f }), pts, { s0: 1, v: 0, tv: 0, conflictS: 8 + sw + 1.75 }); p.y = 0.15;
      primeAt(sc, trig - PRIME_LEAD, () => { const t0 = predictT(trig); car.activate(t0 + T * 0.25, 11); startWalk(p, t0 + T + 1.3); });
      (sc.ticks = sc.ticks || []).push(() => { if (car.stopAt != null && car.started && p.s > 8 + 2 * sw - 0.8) car.release(10); });
      Object.assign(ph, { answer: 'stop', hazard: p, clear: sw - 2.6, ok: 'Protijedoucí auto zastavilo před přechodem. To je signál, že někdo přechází.', bad: 'Protijedoucí auto zastavilo kvůli chodci. Chodec pak vešel do tvého pruhu.' });
    }
    return [ph];
  } };
}
function stBus(sc, T, trig) {
  const base = trig + decDist(sc.v, T), variant = weighted({ blinker: 0.45, boarding: 0.3, runner: 0.25 });
  const Bs = variant === 'runner' ? base - 2.5 : base + 12.5;
  return { label: 'Autobus na zastávce', cat: CATS.bus, trig, bay: [Bs - 14, Bs + 10], end: Bs + 20, fill() {
    const G = sc.group;
    const sh = new THREE.Group(); RB(sh, 1.7, 0.12, 4.6, 0.04, M.dark, 0, 2.55, 0); B(sh, 0.05, 2.4, 4.2, mat('shelterglass', { color: 0x9fb8c8, transparent: true, opacity: 0.35, roughness: 0.1 }), 0.75, 1.3, 0, false); bench(sh, 0.4, 0, Math.PI / 2); sh.position.set(8.2, 0, Z(Bs)); sh.children.at(-1).position.set(0.3, 0.15, 0); G.add(sh);
    addSign(G, 'bus', 7.3, Bs + 7, { size: 0.6 });
    // cestující: při nastupování jdou ke dveřím, z autobusu vystupují lidé; u odjíždějícího autobusu čeká jen málokdo
    stopLife(sc, { s: Bs, x: [7.4, 8.6], spread: 2, rot: Math.PI / 2, wait: variant === 'blinker' ? (chance(0.5) ? 1 : 0) : rand(1, 3) | 0, board: variant === 'boarding' ? 2 + (chance(0.5) ? 1 : 0) : 0, alight: variant === 'blinker' ? 0 : 1 + (chance(0.5) ? 1 : 0), doors: [[6.45, Bs + 4.7], [6.45, Bs - 0.6]] });
    const busObj = makeBus();
    const bus = spawn(sc, busObj, [[5.15, Z(Bs)], [5.15, Z(Bs + 2)], [1.75, Z(Bs + 15)], [1.75, Z(Bs + 900)]], { v: 0, tv: 0, acc: 1.8, maxV: 16 });
    const ph = { type: 'moving', triggerS: trig };
    if (variant === 'blinker') {
      busObj.userData.setBlink('left'); bus.acc = 1.0;
      primeAt(sc, trig - sc.v, () => { bus.tv = 8; });
      (sc.ticks = sc.ticks || []).push(() => { if (bus.s > 30 && bus.tv < 14) { bus.tv = 14.5; bus.acc = 1.4; } });
      Object.assign(ph, { answer: 'stop', stopS: Bs - 12.5, hazard: bus, static: true, fallbackS: Bs + 20, ok: 'Autobus blikal. V obci mu musíš umožnit vyjet ze zastávky.', bad: 'Autobus blikal a vyjížděl. V obci musíš autobusu umožnit vyjetí ze zastávky.' });
      ph.crashCheck = () => { const p = bus.pos, sB = -p.z; return p.x < 3.5 && P.s + 2.2 >= sB - 6.2 && P.s - 2.2 <= sB + 6; };
      ph.canResume = () => bus.s > 32;
    } else {
      busObj.userData.openDoors();
      if (variant === 'boarding') Object.assign(ph, { answer: 'go', stopS: Bs - 12.5, ok: 'Autobus stál, nastupovalo se a blinkr nesvítil. Mohl jsi opatrně projet.', bad: 'Autobus nedával znamení k vyjetí. Zastavení nebylo nutné.' });
      else {
        const p = spawn(sc, makePerson({ shirt: 0x2e86c1 }), [[4.0, Z(Bs + 6.9)], [-6, Z(Bs + 7.6)]], { v: 2.8, delay: HIDDEN, conflictS: 2.25 });
        ph.onStart = () => { p.delay = sc.time + rand(0.35, 0.9); };
        Object.assign(ph, { answer: 'stop', stopS: Bs + 2.5, kind: 'vulnerable', hazard: p, crashS: Bs + 7 - 2.7, clear: 4.5, ok: 'Zpoza stojícího autobusu vyběhl chodec. U stojícího autobusu buď připraven brzdit.', bad: 'Zpoza autobusu vyběhl člověk. Lidé po vystoupení často přebíhají před autobusem.' });
      }
    }
    return [ph];
  } };
}

/* ---------- skládání jízdy ---------- */
function chainScene(sc, T, kind, slots) {
  const st = []; let trig = 55;
  for (const pool of slots) { let f = pool[(vrng() * pool.length) | 0]; if (st.length && pool.length > 1 && st[st.length - 1].fn === f) f = pool[(pool.indexOf(f) + 1) % pool.length]; const r = f(sc, T, trig, kind); r.fn = f; st.push(r); trig = r.end + CHAIN_GAP; }
  sc.endS = st[st.length - 1].end + 45; const len = sc.endS + 260;
  const crosses = st.filter(r => r.cross != null).map(r => r.cross);
  if (kind === 'city') { buildCity(sc, { len, crosses, panel: 0.25, noTreeAt: st.filter(r => r.zebra != null).map(r => r.zebra) }); cityPeds(sc, crosses, len); }
  else {
    const rd = st.find(r => r.round != null);
    buildVillage(sc, { len: rd ? rd.round - 34 : len, crosses, bays: st.filter(r => r.bay).map(r => r.bay), wallsAt: st.filter(r => r.walls).map(r => r.cross), name: sc.townName, churchS: st[0].end + 40, life: st.filter(r => r.zebra != null).map(r => r.zebra).concat(st.map(r => r.trig + 40)) });
    if (rd) buildRoundabout(sc, rd.round, { from: rd.round - 34 });
  }
  if (sc.zone) { addSign(sc.group, 'zone30', 4.5, 12, { size: 0.9, h: 1.5 }); }
  st.forEach((r, i) => primeAt(sc, r.trig - PRIME_LEAD - 1, () => { P.cruise = sc.v; if (S === sc && G.playing) $('placeEnv').textContent = 'Úsek ' + (i + 1) + '/' + st.length + ' · ' + r.label; }));
  sc.phases = [];
  st.forEach((r, i) => { for (const ph of r.fill()) { ph.st = i + (ph.stOff || 0); ph.label = ph.label || r.label; ph.cat = ph.cat || r.cat; sc.phases.push(ph); } });
  sc.chain = true; sc.env = (sc.zone ? 'Zóna 30' : kind === 'city' ? 'Město' : 'Obec') + ' · souvislá jízda, ' + st.length + ' úseky';
  sc.update = (dt, t) => { runPrimes(sc); if (sc.ticks) for (const f of sc.ticks) f(dt, t); };
  return sc;
}
function scChainVillage(T) {
  const name = pick(['Lipová', 'Vysoká', 'Dlouhá Ves', 'Bukovina']);
  const sc = newScene({ id: 'chainvil', title: 'Souvislá jízda obcí', place: name, env: 'Obec · 3 situace za sebou', kmh: 50, fog: 'village' }); sc.townName = name;
  return chainScene(sc, T, 'village', [[stStop, stMain, stRight], [stZebra, stYield, stRight], [stBus]]);
}
function scChainCity(T) {
  const sc = newScene({ id: 'chaincity', title: 'Souvislá jízda městem', place: pick(['Praha – Karlín', 'Brno – Královo Pole', 'Olomouc – Nová Ulice', 'Plzeň – Lochotín']), env: 'Město · 3 situace za sebou', kmh: 50, fog: 'city' });
  return chainScene(sc, T, 'city', [[stMain, stRight, stYield], [stZebra, stMain], [stLight]]);
}
function scChainZone(T) {
  const sc = newScene({ id: 'chainzone', title: 'Obytná čtvrť', place: pick(['Hradec Králové – Slezské Předměstí', 'České Budějovice – Suché Vrbné', 'Liberec – Ruprechtice']), env: 'Zóna 30 · 3 situace za sebou', kmh: 30, fog: 'city' }); sc.zone = true;
  return chainScene(sc, T, 'city', [[stRight], [stZebra, stRight], [stYield, stStop]]);
}

/* ============================== zúžená vozovka (P7 / P8) ============================== */
function stripe(G, xa, sa, xb, sb, w) { const L = Math.hypot(xb - xa, sb - sa), o = new THREE.Mesh(cached('g:stripe', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), M.white); o.scale.set(w, 1, L); o.position.set((xa + xb) / 2, 0.015, Z((sa + sb) / 2)); o.rotation.y = Math.atan2(xb - xa, sb - sa); o.receiveShadow = true; G.add(o); }
// šikmé rovnoběžné čáry (V13) před ostrůvkem: sx = strana (1 náš pruh, -1 protisměr), s0 začátek náběhu, s1 začátek ostrůvku
function taper(G, sx, s0, s1, dir) {
  const xe = 0.25 * sx, xo = 3.35 * sx, sa = dir > 0 ? s0 : s1, sb = dir > 0 ? s1 : s0;
  stripe(G, xo, sa, xe, sb, 0.15);
  const n = 5; for (let k = 1; k <= n; k++) { const u = k / (n + 1), s = sa + (sb - sa) * u, x = xo + (xe - xo) * u; stripe(G, xo, s - dir * 1.6, x, s + dir * 0.4, 0.3); }
}
function island(G, x, s0, s1, signRot) {
  const L = s1 - s0, m = (s0 + s1) / 2;
  B(G, 2.9, 0.16, L, M.curb, x, 0.08, Z(m)); B(G, 2.6, 0.2, L - 0.6, mat('islgrass', { color: 0x5f8a3a, roughness: 1 }), x, 0.12, Z(m), false);
  bushes(G, [[x - 0.6, m - L * 0.3, 0.75], [x + 0.5, m - L * 0.1, 0.8], [x - 0.4, m + L * 0.1, 0.8], [x + 0.4, m + L * 0.3, 0.75]]);
  const end = signRot ? s1 - 0.4 : s0 + 0.4;
  const bol = new THREE.Group(); B(bol, 0.22, 1.0, 0.22, mat('bollard', { color: 0xf2f2f2, roughness: 0.5 }), 0, 0.6, 0); B(bol, 0.24, 0.12, 0.24, mat('reflred', { color: 0xd42a20, emissive: 0x400000 }), 0, 0.95, 0, false);
  for (const dx of [-1.1, 1.1]) { const c = bol.clone(); c.position.set(x + dx, 0, Z(end)); G.add(c); }
  addSign(G, 'keepLeft', x, end, { size: 0.7, h: 1.25, rot: signRot || 0 });
}
function scNarrow(T) {
  const sc = newScene({ id: 'narrow', title: 'Zúžená vozovka', place: pick(['Kostelec', 'Dolní Újezd', 'Lhotka', 'Mírov']), env: 'Obec · přednost v zúžení', kmh: 40, fog: 'village' });
  const v = sc.v, trig = 60, L = 16;
  const variant = weighted({ p7_car: 0.34, p7_free: 0.2, p8_wait: 0.28, p8_ignore: 0.18 }), ours = variant.startsWith('p7');
  const stopS = trig + decDist(v, T) + (variant === 'p8_ignore' ? -2 : 0), N = stopS + (variant === 'p8_ignore' ? 16 : 14);
  const r = new Route(1.75, 0).line(N - 12);
  if (ours) r.shift(3.5, 12).line(L).shift(-3.5, 12).line(500); else r.line(500 + 24 + L);
  sc.route = r.done(); sc.endS = N + L + 50;
  buildVillage(sc, { len: N + 320, name: sc.place, churchS: N + 140, life: [N, N + 16] });
  const G = sc.group;
  if (ours) { island(G, 1.85, N, N + L, 0); taper(G, 1, N - 20, N, 1); addSign(G, 'p7', 4.4, N - 28, { size: 0.95 }); addSign(G, 'p8', -4.4, N + L + 28, { rot: Math.PI, size: 0.95 }); }
  else { island(G, -1.85, N, N + L, Math.PI); taper(G, -1, N + L, N + L + 20, -1); addSign(G, 'p8', 4.4, N - 28, { size: 0.95 }); addSign(G, 'p7', -4.4, N + L + 28, { rot: Math.PI, size: 0.95 }); }
  const tT = trig / v, ph = { type: 'moving', triggerS: trig, stopS };
  const far = N + 320;
  if (ours) {
    const OC = [[-1.75, Z(far)], [-1.75, Z(-200)]], cS = far - (N + 2.2);
    if (variant === 'p7_car') {
      const a = spawn(sc, makeCar(pick(CAR_COLORS)), OC, { v: 11, conflictS: cS, tA: tT + T + 0.9 });
      Object.assign(ph, { answer: 'stop', hazard: a, crashS: N - 2, clear: 23, ok: 'Značka P7: přednost mají protijedoucí. Počkal jsi, až zúžením projedou.', bad: 'Značka P7 (červená šipka je tvoje) ti ukládá dát přednost protijedoucím. Do zúžení jsi vjel proti autu.' });
    } else {
      spawn(sc, makeCar(pick(CAR_COLORS)), OC, { v: 11, conflictS: cS, tA: Math.max(1, tT - 0.5) });
      Object.assign(ph, { answer: 'go', ok: 'Protijedoucí auto už zúžením projelo a další nejede. Přednost dáváš jen tomu, kdo opravdu přijíždí.', bad: 'Protijedoucí auto už zúžení opustilo a protisměr byl volný. Mohl jsi plynule projet.' });
    }
  } else {
    const rr = new Route(-1.75, Z(far)); rr.dx = 0; rr.dz = 1; rr.line(far - (N + L + 12)).shift(3.5, 12).line(L).shift(-3.5, 12).line(N + 200);
    const pts = rr.pts;
    if (variant === 'p8_wait') {
      const sStop = sNearPts(pts, -1.75, Z(N + L + 16));
      const a = spawn(sc, makeCar(pick(CAR_COLORS)), pts, { v: 10, conflictS: sStop, stopAt: sStop, tA: tT + T * 0.6 }); a.releaseAt = N + L + 4;
      Object.assign(ph, { answer: 'go', ok: 'Značka P8: máš přednost před protijedoucími. Auto před zúžením správně čekalo.', bad: 'Měl jsi přednost (P8, bílá šipka je tvoje). Protijedoucí auto čekalo, zbytečně jsi zastavil.' });
    } else {
      const cS = sNearPts(pts, 1.75, Z(N + L / 2));
      const a = spawn(sc, makeCar(pick(CAR_COLORS)), pts, { v: 10, conflictS: cS, tA: tT + T + 0.6 });
      const sPass = sNearPts(pts, -1.75, Z(N - 24));
      Object.assign(ph, { answer: 'stop', hazard: a, crashS: N + L / 2 - 4.6, ok: 'Přednost jsi měl ty (P8), ale protijedoucí ji nedal. Princip omezené důvěry: nehodě musíš zabránit.', bad: 'Protijedoucí auto ti přednost nedalo a vjelo do zúžení. I s přednostní značkou musíš předejít nehodě.' });
      ph.canResume = () => a.s > sPass;
    }
  }
  sc.phases = [ph]; return sc;
}

/* ============================== výjezd z parkoviště (§ 23) ============================== */
function scExit(T) {
  const sc = newScene({ id: 'exit', title: 'Výjezd z parkoviště', place: pick(['Kolín – nákupní centrum', 'Jihlava – Masarykovo nám.', 'Zlín – poliklinika']), env: 'Město · vjíždíš na silnici', kmh: 50, fog: 'city', noWx: false });
  const vIn = 3.4; sc.v = vIn;
  const E = 70, x0 = 46, stopX = 9.2, R = 5;
  const r = new Route(x0, Z(E)); r.dx = -1; r.dz = 0; r.line(x0 - (1.75 + R)); const sArc = r.len; r.arc(R, -Math.PI / 2).line(400); sc.route = r.done();
  const stopS = x0 - stopX, trig = Math.max(8, stopS - decDist(vIn, T));
  const sJoin = sArc + R * Math.PI / 2; sc.endS = sJoin + 45;
  buildCity(sc, { len: E + 300, lot: [E - 16, E + 16], panel: 0.25 }); cityPeds(sc, null, E - 25);
  const G = sc.group;
  FL(G, x0 + 4 - 6.5, 32, roadMat('plain', 1), (6.5 + x0 + 4) / 2, 0.003, Z(E), 7, 12);
  for (let x = 10; x < x0 - 2; x += 2.6) for (const sd of [-1, 1]) { line(G, x, E + sd * 5, 0.12, 5); if (vchance(0.72) && x > 17) { const c = makeCar(pick(CAR_COLORS), null, true); c.position.set(x + 1.3, 0, Z(E + sd * 5.2)); c.rotation.y = sd > 0 ? 0 : Math.PI; G.add(c); } }
  addSign(G, 'parking', 7.0, E - 6.5, { rot: Math.PI / 2, size: 0.6 });
  sc.update = () => { const k = P.s < sArc + 2 ? 0.95 : 0; sc.look = (sc.look || 0) + (k - (sc.look || 0)) * 0.08; if (P.s > sArc + 3 && P.mode === 'cruise' && P.cruise < 10) P.cruise = 50 / 3.6; };
  const tT = trig / vIn;
  const NL = [[1.75, Z(E - 160)], [1.75, Z(E + 400)]], conf = 160 + 0.3;
  const crashS = r.sWhere(s => r.at(s + 2.2).x <= 3.3, sArc);
  spawn(sc, makeCar(pick(CAR_COLORS)), [[-1.75, Z(E + 260)], [-1.75, Z(E - 300)]], { s0: rand(0, 120), v: 11 });
  const variant = weighted({ ped: 0.38, car: 0.37, clear: 0.25 });
  const ph = { type: 'moving', triggerS: trig, stopS };
  if (variant === 'ped') {
    const PP = [[5.0, Z(E - 30)], [5.0, Z(E + 40)]];
    const p = spawn(sc, makePerson({ shirt: 0x8e44ad }), PP, { v: 1.4, conflictS: 30, tA: tT + T + 0.6 }); p.y = 0.15;
    Object.assign(ph, { answer: 'stop', kind: 'vulnerable', hazard: p, crashS: x0 - 7.5, clear: 1.6, ok: 'Při výjezdu z parkoviště dáváš přednost i chodcům na chodníku.', bad: 'Po chodníku šel chodec. Při vjíždění na silnici z parkoviště musíš dát přednost i chodcům.' });
  } else if (variant === 'car') {
    const a = spawn(sc, makeCar(pick(CAR_COLORS)), NL, { v: 11, conflictS: conf, tA: tT + T + 1.2 });
    Object.assign(ph, { answer: 'stop', hazard: a, crashS, ok: 'Z parkoviště vjíždíš na silnici: přednost mají všichni, kdo po ní jedou.', bad: 'Zleva jelo auto. Při výjezdu z parkoviště musíš dát přednost všem vozidlům na silnici.' });
  } else {
    Object.assign(ph, { answer: 'slow', accept: ['stop'], slowTo: 5, goWarn: 'Tentokrát nikdo nešel ani nejel, ale z parkoviště se vyjíždí pomalu a s rozhlédnutím. Přednost mají chodci i auta na silnici.', ok: 'Chodník i silnice byly volné. Pomalu a s rozhlédnutím je to správně.', bad: 'Výjezd z parkoviště vždy pomalu a s rozhlédnutím: přednost mají chodci i auta na silnici.' });
  }
  const ph2 = { type: 'standing' };
  if (variant !== 'clear' && vchance(0.5)) {
    const b = spawn(sc, makeCar(pick(CAR_COLORS)), NL, { v: 11, conflictS: conf, delay: HIDDEN });
    Object.assign(ph2, { answer: 'stop', hazard: b, crashS, clear: 6, ok: 'Zleva jelo další auto. Počkat bylo správně.', bad: 'Zleva jelo auto a ty jsi mu vjel do cesty. Z parkoviště dáváš přednost všem.' });
    ph2.onPrep = () => b.activate(T + 1.5, 11);
  } else {
    const b = spawn(sc, makeCar(pick(CAR_COLORS)), NL, { v: 11, conflictS: conf, delay: HIDDEN });
    Object.assign(ph2, { answer: 'go', ok: 'Silnice je volná, auto zleva je daleko. Můžeš vyjet.', bad: 'Silnice byla volná. Přílišné váhání zdržuje ty, kdo stojí za tebou.' });
    ph2.onPrep = () => b.activate(T + 9, 11);
  }
  sc.nav = { text: 'Vyjeď vpravo', arrow: '→' }; sc.navS = sArc;
  sc.phases = variant === 'clear' ? [ph] : [ph, ph2]; return sc;
}
