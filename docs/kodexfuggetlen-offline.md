# Kódexfüggetlen mágia · offline átadás

## Indítás

Futtasd az `npm ci`, majd az `npm run dev:independent -- --port 4261` parancsot. A modul a `http://localhost:4261/` címen nyílik meg. Az `npm run build:independent` az `independent/dist` könyvtárba épít. Az `npm run preview:independent` helyben kiszolgálja a buildet. Telepített függőségekkel a futás és a képi elemek betöltése offline működik.

A tesztprofil 200 aktív Ep-vel indul, az akadémikus mágiahasználat 10-es, a szakrális teszt Elhivatottsága 8-as szintű. A két út ugyanazon helyi tesztállapotból dolgozik. A Varázskönyvben a helyi KM szerepkörrel rögzíthető az elsajátítás, a papi jogosultság és a folyamatban lévő elbírálás. Az állapot automatikusan a böngészőben tárolódik, és JSON-fájlként exportálható.

## Forrás és megvalósítás

- **31 hivatalos formula, 31 adatlap és varázslási folyamat.** A katalógus az alapkönyv 180–185. oldalán felsorolt tételeket használja. A leírások magyar összefoglalók. A közös katalógus és a szabálykód módosítás nélkül szolgáltatja az alapadatokat, az erőforráskorlátokat és a Smaragd Tábla célszámait. [Szabálykönyv, ellenőrzött Git-verzió](https://github.com/HellasHuN/kaosz-szabalykonyv/blob/a730b8b11a829918f4d3948c1e6b9e29dcb3f79c/kaosz_szerepjatek.pdf)
- A 152–156. oldal adja az akadémikus és papi próba, tanulás, elhivatottság, papi kikérés és ima alapját. A kódexfüggetlen formulákat az akadémikus specializáció nem zárja ki. A papi engedélyt a próbakörnyezetben formulánként a KM rögzíti.
- A 159–167. oldal alapján a létrehozás és a célpont mágikus ellenállása külön esemény. A közönséges rontás elveszíti a befektetett Ep-t. A legalább 30-as célszámeltérés, a fatális 00 és a különleges 01 KM-esetet nyit. A napló megőrzi az eredeti értékeket, a KM az ilyen eset tényleges levonását egyszer véglegesítheti.
- A keresés ékezetfüggetlen. A listát típus és ismertség szerint lehet szűrni. A varázslási ablak a választott formulához illő mezőket, célszámot, költségbontást és időtartamot jelenít meg. Automatikus és kézi D100, valamint KM-mel jóváhagyott dobás nélküli feloldás érhető el.
- A Sebgyógyítás fejlécének 10 Ep/k6 értéke eltér a leírás 6 Ep/k6 értékétől. A modul KM-választást kér, és az öt kockás felső korlátot a fejléc 50 Ep-os maximumából vezeti le. Az Emlékezeterősítéshez a forrás 25–50% tartományt ad, az Ep-esély megfeleltetést a KM végzi. A forrástárban az ellenőrzött verzió csak az alapkönyvet tartalmazta.
- A helyzeti adatok ellenőrzése a KM és a játékos feladata. Ide tartozik az átruházott formula előzetes próbája, a varázstárgy-kötés egyedi feltétele, a papi áldozat, a célpont mágikus ellenállása és a Sorsdobás következménye. Az elsajátítás eredményét a KM rögzíti. A tanulási kísérletsorozat, a túlcsordulás és a Vérégetés utáni Fp-alapú további varázslás külön automatizálást igényel.

## Módosított fájlok és integráció

- `independent/index.html` és `independent/vite.config.js` a külön belépési pont és build.
- `independent/main.jsx` és `independent/style.css` a katalógus, adatlap, varázslás, eredmény, varázskönyv és KM-napló.
- `independent/rules.js` és `independent/effects.js` a formulánkénti paraméterek, leírások, állapotátmenetek és mentési séma.
- `independent/art/` az új háttér és a 31 formulakép.
- `package.json` külön futtatási parancsokkal bővült. `test/offline-codex.test.js` és `browser-tests/offline-codex.cjs` ellenőrzi az önálló modult.
- Az integráció belépési pontja a `rules.js` állapotkezelése és a katalógus `official:` azonosítója. A helyi szerepkörkapcsolót integrációkor a tényleges jogosultságkezeléshez kell kötni. A karakterlap erőforrásai, a célpont Fp-je, a tartós hatások és a harcrendszer későbbi integrációra várnak.

## Vizuális összehasonlítás

A referencia bal oldali illusztrált listáját és jobb oldali pergamen adatlapját, a középen megjelenő varázslási ablakot, a zöld-arany és vörös eredménykártyákat az elrendezés követi. Az akadémikus megjelenés lila fényeket, arany kereteket és éjkék csillagászati boltozatot használ. Az offline modulban a karakterlap fülsora helyett két kódexnézet és egy mágiaút-választó található. Mobilon a lista és adatlap egymás alatt jelenik meg, a kiválasztás az adatlapra görget. A böngészőképeket a lenti táblázat nyitja meg.

| Nézet | 1440 × 900 | 390 × 844 |
|---|---|---|
| Teljes felület | [Asztali](screenshots/asztali-01-kodex.png) | [Mobil](screenshots/mobil-01-kodex.png) |
| Lista | [Asztali](screenshots/asztali-02-lista.png) | [Mobil](screenshots/mobil-02-lista.png) |
| Adatlap | [Asztali](screenshots/asztali-03-adatlap.png) | [Mobil](screenshots/mobil-03-adatlap.png) |
| Varázslás | [Asztali](screenshots/asztali-04-varazslas.png) | [Mobil](screenshots/mobil-04-varazslas.png) |
| Siker | [Asztali](screenshots/asztali-05-siker.png) | [Mobil](screenshots/mobil-05-siker.png) |
| Sikertelenség | [Asztali](screenshots/asztali-06-sikertelenseg.png) | [Mobil](screenshots/mobil-06-sikertelenseg.png) |
| Varázskönyv és KM | [Asztali](screenshots/asztali-07-varazskonyv-km.png) | [Mobil](screenshots/mobil-07-varazskonyv-km.png) |

## Ellenőrzések

| Ellenőrzés | Sikeres | Sikertelen |
|---|---:|---:|
| `npm test`, beleértve a meglévő regressziós csomagot | 110 | 0 |
| Chromium 156, formulánkénti adatlap, paraméter, Ep és sikeres kézi próba | 31 | 0 |
| Chromium, elégtelen Ep és szakrális próba KM-döntéssel | 1 | 0 |
| Chromium, mobilos és asztali megjelenítés, kritikus rontás, KM, helyi mentés, JSON export/import | 2 | 0 |

Az `npm run lint`, az `npm run build` és az `npm run build:independent` sikeresen lefutott. Mind a 14 PNG mérete ellenőrizve. A böngészőszkript futtatásához Playwright és Chromium szükséges. Indítsd az offline dev szervert, majd futtasd a `node browser-tests/offline-codex.cjs` parancsot. Egyedi útvonalhoz a `CHROMIUM_PATH`, `PLAYWRIGHT_MODULE` és `CODEX_URL` használható.

A kezdeti tesztadatban a kiválasztott ismert formula és célszám nem adott megfelelő rontási példát, ezért a próba egy igazolt 97-es célszámú formulára került. A Chromium-teszt feltárta a választómező pontatlan akadálymentes címkéjét. A címke pontosítása után a teszt azonosítani tudta az Esszencia mozgatásának irányát. A Mágiadetekció próbája névegyezéssel választja ki az alapformulát, így a hosszabb nevű fejlesztett változat nem téríti el a tesztet.

## Commit

[Az átadást tartalmazó commit azonosítója a fájl GitHub-előzményében](https://github.com/HellasHuN/kaosz-kalandmester123/commits/feature/kodexfuggetlen-magia/docs/kodexfuggetlen-offline.md)
