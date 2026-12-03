/* ============================== souvislá jízda: obec a na konci kruhový objezd ============================== */
// Úsek s kruhovým objezdem musí být v jízdě poslední: trasa po něm zahne do jiné ulice.
// Rozhodnutí: blinkr při vjezdu (nebliká se), přednost vozidlům a cyklistům na objezdu,
// výjezd s blinkrem vpravo (dělá hra sama) a přechod hned za výjezdem.
function ringPtsR(Rs, d0, d1, rr, step = 12) { const out = [], n = Math.max(1, Math.round(Math.abs(d1 - d0) / step)); for (let i = 0; i <= n; i++) out.push(ringPt(Rs, d0 + (d1 - d0) * i / n, rr)); return out; }
function stRound(sc, T, trigIn) {
  const v = sc.v, trigQ = trigIn, trig = trigIn + 54, D = decDist(v, T), Rs = trig + D + 17, stopS = Rs - 17;
  const exit = vchance(0.5) ? 'north' : 'west', exitN = exit === 'north' ? 2 : 3;
  const ex = exit === 'north'
    ? { deg: 64, prev: -8, pts: [[2.6, -(Rs + 14.6)], [1.75, -(Rs + 19)], [1.75, -(Rs + 40)]], zeb: [1.75, -(Rs + 21)], ped: [[6.6, -(Rs + 21)], [-6.6, -(Rs + 21)]], along: [[6.6, -(Rs + 21)], [6.6, -(Rs + 50)]] }
    : { deg: 154, prev: 72, pts: [[-14.6, -(Rs + 2.4)], [-19, -(Rs + 1.75)], [-40, -(Rs + 1.75)]], zeb: [-21, -(Rs + 1.75)], ped: [[-21, -(Rs + 6.6)], [-21, -(Rs - 6.6)]], along: [[-21, -(Rs + 6.6)], [-50, -(Rs + 6.6)]] };
  const r = new Route(1.75, 0).line(stopS);
  r.curve([[2.6, -(Rs - 14.2)], ...ringPts(Rs, -62, ex.deg), ...ex.pts]).line(300).done();
  const sExit = r.sNear(...ex.pts[1]);
  r.limit(stopS - 1, sExit + 4, 5.6);
  sc.route = r;
  const cp = ringPt(Rs, -62), sEnt = r.sNear(cp[0], cp[1]), crashS = sEnt - 2.2;
  const navWin = [r.sNear(...ringPt(Rs, ex.prev)) + 1, sExit + 3];
  const zp = ex.zeb, sZ = r.sNear(zp[0], zp[1]);
  return { label: 'Kruhový objezd', cat: CATS.round, trig: trigQ, round: Rs, end: sZ + 6, fill() {
    // navigace se ukáže až před objezdem; špatně zvolený blinkr při vjezdu je vidět na palubní desce
    let wrongDir = null;
    addSign(sc.group, 'roundWarn', 4.5, trigQ + 30);
    primeAt(sc, trigQ - 40, () => { sc.nav = { text: `Kruhový objezd: ${exitN}. výjezd`, arrow: '↻' }; if (S === sc && G.playing) { $('nav').hidden = false; $('navText').textContent = sc.nav.text; $('navArrow').textContent = sc.nav.arrow; } });
    (sc.ticks = sc.ticks || []).push(() => {
      if (wrongDir && P.s < sEnt + 2) { sc.navWin = [0, sEnt + 2]; sc.navDir = wrongDir; } else { sc.navWin = navWin; sc.navDir = 'R'; }
    });
    const q = { type: 'moving', custom: true, triggerS: trigQ, q: 'Před tebou kruhový objezd. Blinkr při vjezdu?', labels: { stop: '◀ Vlevo', slow: 'Neblikat', go: 'Vpravo ▶' }, answer: 'slow', timeoutAs: 'slow',
      label: 'Blinkr na kruhovém objezdu', badTitle: 'Špatný blinkr',
      ok: 'Při vjíždění na kruhový objezd blinkr nedáváš. Vpravo zablikáš až před svým výjezdem.',
      bad: 'Při vjíždění na kruhový objezd se znamení o změně směru nedává, ani vlevo, ani vpravo. Blikat vpravo musíš až při výjezdu.' };
    q.onChoice = eff => { wrongDir = eff === 'stop' ? 'L' : eff === 'go' ? 'R' : null; };
    // vjezd: přednost mají vozidla a cyklisté na objezdu
    const variant = weighted({ bike: 0.4, circ: 0.2, exits: 0.25, fake: 0.15 });
    const ph = { type: 'moving', triggerS: trig, stopS, crashS };
    const prime = (a, k, vv) => primeAt(sc, trig - PRIME_LEAD, () => a.activate(predictT(trig) + k, vv));
    if (variant === 'exits') {
      const hp = smoothPts([[-1.75, -(Rs + 140)], [-1.75, -(Rs + 19)], [-2.6, -(Rs + 14.6)], ...ringPts(Rs, 118, 236), [-2.6, -(Rs - 14.6)], [-1.75, -(Rs - 20)], [-1.75, -(Rs - 300)]]);
      const ringS = sNearPts(hp, ...ringPt(Rs, 130));
      const a = hiddenCar(sc, hp, { v: 7, conflictS: sNearPts(hp, -2.6, -(Rs - 14.6)) });
      a.onUpdate = x => { if (x.s > ringS) x.obj.userData.setBlink('right'); };
      prime(a, T * 0.75, 7);
      Object.assign(ph, { answer: 'go', ok: 'Auto na objezdu blikalo vpravo a vyjelo do tvé ulice dřív, než jsi vjížděl. Cesta byla volná.', bad: 'Auto na objezdu vyjíždělo ven a tvou cestu nekřížilo. Zastavení nebylo nutné.' });
    } else {
      const bike = variant === 'bike', rr = bike ? 12.6 : 11, vv = bike ? 5 : 7.5;
      const hp = smoothPts([[-140, -(Rs - 1.75)], [-19, -(Rs - 1.75)], [-14.6, -(Rs - 2.6)], ...ringPtsR(Rs, 208, 334, rr), [14.6, -(Rs - 2.4)], [19, -(Rs - 1.75)], [200, -(Rs - 1.75)]]);
      const cpp = ringPt(Rs, -62, rr), ringS = sNearPts(hp, ...ringPt(Rs, 215, rr));
      const a = spawn(sc, bike ? makeCyclist({ shirt: pick([0xf1c40f, 0xe74c3c, 0xff7a1a]) }) : makeCar(pick(CAR_COLORS)), hp, { v: vv, conflictS: sNearPts(hp, cpp[0], cpp[1]), delay: HIDDEN });
      if (bike) a.y = 0.0;
      if (variant === 'fake') a.onUpdate = x => { if (x.s > ringS) x.obj.userData.setBlink('right'); };
      prime(a, T + (bike ? 0.4 : 0.6), vv);
      // cyklista jede při vnějším okraji objezdu: konfliktní místo je dřív než u auta
      if (bike) ph.crashS = r.sWhere(s => { const p = r.at(s + 2.2); return Math.hypot(p.x, -p.z - Rs) <= rr + 1.3; }, stopS - 6);
      if (bike) Object.assign(ph, { answer: 'stop', hazard: a, kind: 'vulnerable', clear: 4, missV: vv, ok: 'Po objezdu jel cyklista. Má přednost stejně jako auto, i když je pomalý a malý.', bad: 'Po kruhovém objezdu jel cyklista. Při vjezdu dáváš přednost všem na objezdu, i cyklistům.' });
      else Object.assign(ph, { answer: 'stop', hazard: a, clear: 6, ok: variant === 'fake' ? 'Auto blikalo vpravo, ale nevyjelo. Blinkru na objezdu nevěř, dokud auto opravdu nevyjíždí.' : 'Vozidla na kruhovém objezdu mají přednost. Počkej, až projedou.', bad: variant === 'fake' ? 'Auto sice blikalo vpravo, ale pokračovalo po objezdu. Na blinkr se nespoléhej.' : 'Po kruhovém objezdu jelo auto. Při vjezdu musíš dát přednost vozidlům na objezdu.' });
    }
    // přechod hned za výjezdem
    const stop2 = sZ - 4.4, trig2 = Math.max(sEnt + 2, stop2 - decDist(5.6, T));
    const ph2 = { type: 'moving', triggerS: trig2, stopS: stop2, crashS: sZ - 2.7, kind: 'vulnerable', label: 'Přechod za výjezdem', cat: CATS.zebra, stOff: 0.5 };
    if (vchance(0.55)) {
      const pd = spawn(sc, makePerson(), ex.ped, { v: 0, tv: 0, conflictS: sNearPts(ex.ped, zp[0], zp[1]) }); pd.y = 0.15;
      ph2.onStart = () => sc.after(rand(0.2, 0.5), () => { pd.v = pd.tv = 1.7; });
      Object.assign(ph2, { answer: 'stop', hazard: pd, clear: 3.2, ok: 'Hned za výjezdem vstoupil chodec na přechod. Při výjezdu z objezdu sleduj přechod, je těsně za ním.', bad: 'Za výjezdem z objezdu vstoupil chodec na přechod. Musíš mu umožnit přejít.' });
    } else {
      const pd = spawn(sc, makePerson(), ex.along, { v: 0, tv: 0 }); pd.y = 0.15;
      primeAt(sc, sEnt, () => { pd.v = pd.tv = 1.3; });
      Object.assign(ph2, { answer: 'go', kind: null, ok: 'Chodec šel po chodníku podél silnice. Přechod byl volný.', bad: 'Chodec šel po chodníku pryč od přechodu. Zastavení nebylo nutné.' });
    }
    return [q, ph, ph2];
  } };
}
function scChainRound(T) {
  const name = pick(['Hrušovany', 'Nová Ves', 'Kamenice', 'Úvaly']);
  const sc = newScene({ id: 'chainround', title: 'Jízda přes kruhový objezd', place: name, env: 'Obec · souvislá jízda s kruhovým objezdem', kmh: 50, fog: 'village' }); sc.townName = name;
  return chainScene(sc, T, 'village', [[stZebra, stMain, stRight], [stRound]]);
}
