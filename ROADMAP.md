# Roadmap – Zastav, nebo jeď!

Stav: **v0.7** – 45 situací (z toho 4 souvislé jízdy), 5 režimů, počasí, zrcátko,
zpětná kamera, záznam chyby, statistiky, fotografické textury silnice a chodníku,
**Grafika 2.0** (nová auta, živí lidé, oživené ulice, nová palubní deska).

## Kolo 1 – dotažení hry (probíhá)

Rozhodnutí vlastníka: nejdřív **web**, grafika co nejrealističtější, **vše zdarma**
(bezplatné CC0 modely a textury, žádné placené API), zaměření na **pravidla silničního
provozu a rychlé rozhodování na křižovatkách** (ne na reflexy typu srnka).

- [x] Fáze 0: repozitář, Vite, rozdělení kódu, automatické testy
- [ ] Fáze 1: opravy
  - [x] rozhlížení otáčí **hlavu** v kabině, ne celé auto (až 75°, pohled přes rameno)
  - [x] tlačítko **Menu / pauza** během hry (Esc/P, automaticky při přepnutí okna)
  - [x] plynulost: spojení statické geometrie (město ~1200 → ~420 vykreslení), sloučení dílů aut, předkompilace shaderů při přechodu, automatické snížení kvality
  - [x] testovací háček `window.__zastav` jen ve vývoji nebo s `?test`
  - [ ] další audit chyb podle hraní
- [x] Fáze 2 (1. část): interiér – sloupky, strop a clony, dveře s klikou a opěrkou, boční skla, boční zrcátka s obrazem, ruce na volantu, páčka blinkru, displej s navigací, řadicí páka
- [x] Fáze 2 (2. část): tvarovaná palubní deska s kapličkou budíků, průduchy a lištami; budíky s chromovými rámečky, červeným polem a digitální rychlostí (opravený směr ručiček); kožený volant se znakem; ruce s prsty na pozici 10 a 2, předloktí sledují volant; vyklenutá kapota
  - [ ] odlesk palubní desky v čelním skle, detailnější dveře
- [ ] Fáze 3: grafika z CC0 modelů (auta, chodci, stromy, budovy, textury), post-processing
  - [x] fotografické textury CC0 z Poly Haven: asfalt (barva, reliéf, drsnost), zámková dlažba, tráva (`src/assets/tex/README.md`)
  - [x] auta: zaoblený půdorys, zúžená okna a střecha, lemy blatníků, spáry dveří, kliky, prahy
  - [x] výkon: zaparkovaná auta sdílí materiály světel (parkoviště 393 → 60 vykreslení), stíny na střední kvalitě jen každý 2. snímek, lehké statické objekty se spojují do jednoho kusu na materiál (město ~950 → ~550 vykreslení na snímek), méně variant fasád
  - [x] **Grafika 2.0 – auta**: nový generátor karoserie (sedan, kombi, hatchback, SUV, malé auto, dodávka/sanitka), policie s pruhy a majákem, motorkář sedí na motorce; ~7 tis. trojúhelníků a 14 vykreslení na auto
  - [x] **Grafika 2.0 – lidé**: kostrové postavy s přirozenou chůzí (krok podle rychlosti, houpání pánve, pohyb rukou), děti, senioři s holí, maminky s kočárky, pejskaři se psy, běžci, lidé s telefonem a deštníkem, oblečení podle počasí; cestující na zastávkách přešlapují, rozhlíží se, nastupují a vystupují; cyklista šlape
  - [x] **Grafika 2.0 – ulice**: markýzy, kavárenské zahrádky se sedícími lidmi, stojany na kola, reklamní sloupy, květináče, výlohy s regály, lodžie paneláků, parapety a římsy, vchody se stříškou
  - [x] **Grafika 2.0 – vesnice a venkov**: patrové domy, dveře, satelity, zahrady (houpačky, trampolína, prádlo, psí bouda, dřevo, záhony, tuje), vjezdy s autem; balíky sena, posedy, boží muka s lipami, vzdálená vesnice s kostelem
  - [x] **Grafika 2.0 – dálnice**: most s náspy, protihlukové stěny, směrové sloupky, SOS hláska, kamiony v protisměru
  - [x] **Grafika 2.0 – MHD a stroje**: autobus s LED cedulí, ušatými zrcátky a otevíracími dveřmi, tramvaj se dvěma články a pantografem, traktor s řidičem
  - [x] výkon: množství lidí a dekorací podle kvality (nízká = 40 %), lehčí les, slučování světel aut
  - [ ] post-processing (jemné rozostření dálky, barevné ladění), atlas textur fasád (ještě méně vykreslení ve městě)
- [ ] Fáze 4: situace 2.0 – každá situace 4–6 vývojů, značky a **dodatkové tabulky**, nové křižovatkové situace, odkazy na paragrafy
  - [x] **souvislá jízda**: 3 úseky za sebou v jedné trase (obec, město, zóna 30) – STOP, hlavní silnice, pravidlo pravé ruky, Dej přednost, semafor (i sanitka), přechod, autobus vyjíždějící ze zastávky; úseky se losují, po chybě se ukáže záznam a jede se dál
  - [x] zúžení vozovky – značky P7 / P8 (přednost protijedoucích / před protijedoucími)
  - [x] výjezd z parkoviště (§ 23 – dát přednost všem na silnici)
  - [x] předběžná značka STOP s dodatkovou tabulkou „80 m“, Dej přednost s tabulkou
  - [ ] ověřit znění vysvětlení s textem zákona 361/2000 Sb. (online kontrola zatím nebyla možná – stránka se zákonem je pro prostředí zablokovaná) a nechat zkontrolovat instruktorem
  - [x] **souvislá jízda s kruhovým objezdem**: obec → blinkr při vjezdu (nebliká se) → přednost autům i cyklistovi na objezdu → výjezd s blinkrem vpravo → přechod hned za výjezdem; u samostatného kruhového objezdu už hra nebliká při vjezdu, ale až před výjezdem
  - [x] lomená hlavní silnice s dodatkovou tabulkou (jedeš po hlavní / z vedlejší)
  - [x] pořadí aut na křižovatce (kdo jede první, druhý, třetí)
  - [x] odbočení vlevo na plnou zelenou: protijedoucí auta a chodci v ulici, kam odbočuješ
  - [x] předjíždění cyklisty mimo obec (odstup 1,5 m, protijedoucí auto)
  - [x] předjíždění pomalého vozidla: před nepřehlednou zatáčkou, se značkou Zákaz předjíždění, nebo volně
  - [x] vjezd na dálnici z připojovacího pruhu (zipování tu neplatí)
  - [x] couvání z parkovacího místa se zpětnou kamerou (chodec, auto za tebou)
  - [x] obytná zóna (20 km/h, děti a míč, výjezd ze zóny = přednost všem)
  - [x] záchranářská ulička v koloně na dálnici (levý pruh vlevo, ostatní vpravo)
  - [x] kde smím zastavit (přechod, křižovatka, zastávka, zákaz zastavení)
  - [ ] další souvislé jízdy: odbočení vlevo na semaforu s protijedoucími, tramvaj
  - [ ] odbočení vpravo a cyklista v cyklopruhu v mrtvém úhlu (nápad č. 3)
  - [ ] stojící autobus MHD – chodec zpoza autobusu jako samostatná situace (nápad č. 11)
  - [ ] policie s majákem za tebou – znamení k zastavení (nápad č. 12)
- [ ] **Zkouška nanečisto**: jedna dlouhá jízda s 15–20 situacemi, na konci „prošel / neprošel“ (nápad č. 15, odloženo)
- [ ] **Hlas instruktora** po chybě přes hlas v prohlížeči (nápad č. 16, odloženo)
- [ ] Hlasová navigace („za 50 metrů odbočte vpravo“) přes Web Speech API (zdarma, čeština) (nápad č. 17, odloženo)
- [ ] Kvíz značek mezi jízdami (nápad č. 18, odloženo)
- [ ] Úvodní výuka (tutoriál) (nápad č. 19, odloženo)
- [ ] Režim Autoškola: výklad pravidel + kvíz značek (podle 361/2000 Sb. a 294/2015 Sb.)
- [~] Souvislá trasa A → B se situacemi po cestě (první verze: souvislé jízdy se 3 úseky)
- [ ] Živý provoz: auta s vlastní logikou na celých světelných křižovatkách (bez placené AI)
- [ ] Certifikát o absolvování (tisk/PDF) (nápad č. 20, odloženo)
- [ ] Sdílení záznamu chyby jako videa
- [ ] Překlady: slovenština, angličtina
- [ ] Mobilní ovládání přes prohlížeč (iPhone)

## Kolo 2 – zpeněžení a online (až bude hra hotová)

- Přihlašování, paywall na webu, **předplatné** (základ zdarma s denním limitem, víc za předplatné)
- Ověřování plateb na serveru, ochrana proti obejití paywallu, bezpečnost
- Žebříčky (vyžadují server; bezplatný tarif např. Supabase)
- GDPR, zásady ochrany osobních údajů, obchodní podmínky
- Prodej jako fyzická osoba s IČO

## Později

- **Verze pro autoškoly (B2B)** – jednorázový nákup licence autoškolou pro její žáky,
  instruktor zadává trénink a vidí výsledky. *Důležité, nezapomenout.*
- iOS / Android (nejdřív přes web, pak Capacitor), Steam
- Duel dvou hráčů
- Kontrola vysvětlení pravidel instruktorem autoškoly před prodejem

## Vědomě vynecháno

Kariéra, další vozidla, mapa ČR s odemykáním, garáž, přístupnost (zatím),
volant/gamepad, adaptivní obtížnost.
