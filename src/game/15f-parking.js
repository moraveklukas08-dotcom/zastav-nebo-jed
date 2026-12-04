/* ============================== couvání z parkovacího místa (§ 24) ============================== */
// Couváš kolmo z místa na parkovišti, vidíš jen couvací kameru. Couvat smíš, jen když nikoho neohrozíš.
function scReverse(T) {
  const variant = weighted({ ped: 0.32, car: 0.28, child: 0.2, clear: 0.2 });
  const sc = newScene({ id: 'reverse', title: 'Couvání z parkoviště', place: pick(['Parkoviště u supermarketu', 'Parkoviště u nemocnice', 'Parkoviště u nádraží']), env: 'Parkoviště · couváš z místa', kmh: 7, fog: 'city', noWx: true });
  sc.rearCam = true; sc.startStanding = true; sc.q = 'Můžeš couvat?';
  const r = new Route(0, Z(-0.4)).line(3.2); r.arc(3.5, -Math.PI / 2).line(8); sc.route = r.done(); sc.endS = 3.2 + 5.5 + 2;
  const G = sc.group;
  ground(G, 'city'); FL(G, 70, 44, roadMat('plain', 1), 0, 0.002, Z(3.5), 7, 12);
  for (let k = -9; k <= 9; k++) { line(G, 1.3 + k * 2.6, -2.7, 0.12, 5); line(G, 1.3 + k * 2.6, 9.7, 0.12, 5); }
  line(G, 0, -5.3, 50, 0.12); line(G, 0, 12.3, 50, 0.12);
  for (let k = -9; k <= 9; k++) {
    if (k !== 0 && (Math.abs(k) === 1 || vchance(0.7))) { const c = makeCar(pick(CAR_COLORS), null, true); c.position.set(k * 2.6, 0, Z(-2.7)); c.rotation.y = Math.PI; G.add(c); }
    if ((k < 0 || k > 3) && vchance(0.65)) { const c = makeCar(pick(CAR_COLORS), null, true); c.position.set(k * 2.6, 0, Z(9.7)); G.add(c); }
  }
  building(G, 0, 22, 56, 10, 7.2, 'z+', 'classic'); building(G, 0, -18, 56, 10, 7.2, 'z-', 'plain');
  for (const x of [-24, -8, 8, 24]) streetLamp(G, x, 13.5, 1);
  trees(G, [[-30, 6, 1], [31, 2, 1.1], [-33, -3, 0.9]], 'leaf');
  const labels = { stop: 'Počkat', go: 'Couvat' };
  const ph = { type: 'standing', labels };
  if (variant === 'ped') {
    const p = spawn(sc, makePerson({ shirt: 0x8e44ad }), [[5.4, Z(2.2)], [-30, Z(2.2)]], { v: 0, tv: 0, conflictS: 5.4, maxV: 2.5 }); p.y = 0.01;
    ph.onStart = () => startWalk(p, T + 1.2, 0.9, 1.6);
    Object.assign(ph, { answer: 'stop', kind: 'vulnerable', hazard: p, crashS: 6.6, missD: 1, fallbackS: 9, clear: 2.2, ok: 'Za autem šel chodec. Při couvání nesmíš nikoho ohrozit, počkat bylo správně.', bad: 'Za autem procházel chodec. Couvat smíš, jen když jsi si jistý, že nikoho neohrozíš.' });
    ph.crashCheck = () => distTo(p) < 1.6;
  } else if (variant === 'car') {
    const c = spawn(sc, makeCar(pick(CAR_COLORS)), [[-9.5, Z(4.4)], [60, Z(4.4)]], { v: 0, tv: 0, conflictS: 9.5, maxV: 8 });
    ph.onStart = () => { c.v = c.tv = 9.5 / (T + 1.0); };
    Object.assign(ph, { answer: 'stop', hazard: c, crashS: 3, fallbackS: 9, clear: 7, ok: 'Uličkou parkoviště projíždělo auto. Couvající řidič dává přednost, počkat bylo správně.', bad: 'Uličkou projíždělo auto. Kdo couvá, nesmí ohrozit ostatní, musel jsi ho nechat projet.' });
    ph.crashCheck = () => distTo(c) < 2.6;
  } else if (variant === 'child') {
    const k = spawn(sc, makePerson({ child: true, shirt: 0xf1c40f }), [[0.45, Z(2.0)], [0.46, Z(2.02)], [-1.5, Z(2.6)], [-9, Z(2.4)]], { v: 0, tv: 0, s0: 0.01 }); k.y = 0.01;
    Object.assign(ph, { answer: 'stop', kind: 'vulnerable', hazard: k, crashS: 1.6, missD: 1, fallbackS: 9, ok: 'Za autem stálo malé dítě. Z místa řidiče ho nevidíš, proto se před couváním vždy podívej (kamera, zrcátka, otočit se).', bad: 'Těsně za autem stálo malé dítě. Z místa řidiče není vidět, před couváním se vždy přesvědč, že je za autem volno.' });
    ph.crashCheck = () => distTo(k) < 1.6;
    ph.canResume = () => k.pos.x < -2.2;
    sc.update = () => { if (P.mode === 'stopped' && P.stopT > 1.2 && k.v === 0 && k.s < 1) { k.v = k.tv = 1.3; } };
  } else {
    spawn(sc, makePerson(), [[-12, Z(14)], [30, Z(14)]], { v: 1.2 }).y = 0.01;
    Object.assign(ph, { answer: 'go', ok: 'Za autem bylo volno. Couvej pomalu a dál sleduj okolí.', bad: 'Za autem bylo volno, mohl jsi pomalu couvat.' });
    sc.phases = [ph]; return sc;
  }
  const ph2 = { type: 'standing', labels, answer: 'go', ok: 'Za autem je volno, můžeš pomalu vycouvat.', bad: 'Za autem už bylo volno. Pomalu vycouvej, ať neblokuješ ostatní.' };
  sc.phases = [ph, ph2]; return sc;
}
