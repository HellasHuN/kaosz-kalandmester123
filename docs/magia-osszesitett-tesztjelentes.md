# KÁOSZ Mágia · tesztjelentés

## Indítás

Futtasd a programtároló gyökérmappájában:

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Nyisd meg a helyi [Mágia oldalt](http://127.0.0.1:5173/?magia). A fejlesztői kiszolgáló indításához a függőségeknek telepítve kell lenniük. A futó oldal helyi képeket, adatokat és böngészőtárat használ. Arel tesztkaraktere alapból 100 aktív Ep-vel, 20-as Esszenciapajzzsal és 70 felszabadítható Ep-vel indul. A helyi tesztbeállításokban kapcsolható be a KM-szerep. Ez offline szerepszimuláció. Újrakezdéshez nyisd meg a felületet új böngészőprofilban, vagy töröld a helyi tároló `kaosz:magic-workshop:1` kulcsát.

## Adatok és szabályok

A közös katalógus 326 egyedi azonosítójú formulát tartalmaz. A kódexek sorrendje a felületen rögzített.

| Kódex | Formulák |
| --- | ---: |
| Kódexfüggetlen | 31 |
| Skarlát | 38 |
| Azúr | 34 |
| Alabástrom | 16 |
| Gránit | 15 |
| Smaragd | 63 |
| Fekete | 86 |
| Ezüst | 14 |
| Kígyókő | 19 |
| Arany | 10 |

A tíz kért kódex mindegyike rendelkezik adatmodullal. Az adatokat, az azonosítókat, az illusztrációkat és a szabályfüggvényeket az ellenőrzött fejlesztésből vettem át. Az új felület a programtároló `af9d44b` állapotáról indult. A felhasznált adat- és képforrás a `9e7e9d0` commit. A Smaragd Táblát, a próba és a rendes kudarc elszámolását az alapkönyv 152. és 160. oldalával, a szakrális kikérést a 155–156. oldallal vetettem össze. Az opcionális TESZT szakosodás a korábbi ellenőrzött implementáció szabályát használja.

A kész katalógus minden adatlapján elérhetők a strukturált paraméterek és a könyvoldal. Külön hatásjegyzet 27 formulához van. A többi hatásnál az ismert erő és a forrásoldal jelenik meg. A korábbi modulok változó, képlettel le nem írt költségeit és szituációs nehézségeit a helyi KM rögzítheti. A célpont Fp-jét és tartós hatásait a modul nem módosítja.

## Ellenőrzések

| Parancs vagy ellenőrzés | Eredmény |
| --- | --- |
| `npm test` | 64 teszt, 64 sikeres |
| `npm run lint` | Sikeres, 4 meglévő figyelmeztetés az `app biztonsági mentés.jsx` fájlban |
| `npm run build` | Sikeres |
| Chromium 156, 390 × 844 | Sikeres, mobil és érintőbemenet |
| Chromium 156, 1440 × 900 | Sikeres, asztali és egérgörgő |
| Hiányzó Arany adatmodul szimulációja Chromiumban | A csempe látszik, a hiányjelzés megjelenik, a lista üres |

A Chromium-próba ellenőrizte a görgetést és a kiválasztás megőrzését, a kódexváltást, az ékezetfüggetlen keresést, a típusszűrést, az ismert formulákat, az adatlapot és a képek betöltését. A Tűzgolyónál 31 Ep érvénytelen, 30 Ep érvényes volt. A kézi siker és az automatikus normál kudarc külön-külön 30 Ep-t számolt el. A szakrális kikérés lefoglalta az 1 Ep-t, az automatikus siker egyszer vonta le, és feloldotta a foglalást. A 100-as rontás függőben maradt a KM döntéséig. A munkamenet frissítése és az alsó navigáció megőrizte az elszámolt állapotot. A próba blokkolta a külső hálózatot és ellenőrizte a vízszintes oldal-túlcsordulást.

A böngészőpróba újrafuttatásához Python Playwright és Chromium szükséges. A produkciós build próbájához indítsd el az `npm run preview -- --host 127.0.0.1` parancsot, majd futtasd:

```sh
MAGIA_URL='http://127.0.0.1:4173/?magia' python browser-tests/magia-osszesitett.py
```

A hiányzó modul ellenőrzéséhez a fejlesztői kiszolgálón futtasd a `MAGIA_TEST_MISSING=1 python browser-tests/magia-osszesitett.py` parancsot.

## Chromium-képernyőképek

| Állapot | Mobil | Asztali |
| --- | --- | --- |
| Összesített lista | [PNG](screenshots/magia-osszesitett/mobil-osszesitett.png) | [PNG](screenshots/magia-osszesitett/asztali-osszesitett.png) |
| Kódexválasztó | [PNG](screenshots/magia-osszesitett/mobil-kodexvalaszto.png) | [PNG](screenshots/magia-osszesitett/asztali-kodexvalaszto.png) |
| Elgörgetett kódexválasztó | [PNG](screenshots/magia-osszesitett/mobil-kodexvalaszto-elgorgetve.png) | [PNG](screenshots/magia-osszesitett/asztali-kodexvalaszto-elgorgetve.png) |
| Skarlát kódex | [PNG](screenshots/magia-osszesitett/mobil-skarlat.png) | [PNG](screenshots/magia-osszesitett/asztali-skarlat.png) |
| Tűzgolyó adatlapja | [PNG](screenshots/magia-osszesitett/mobil-adatlap.png) | [PNG](screenshots/magia-osszesitett/asztali-adatlap.png) |
| Varázslási panel | [PNG](screenshots/magia-osszesitett/mobil-varazslasi-panel.png) | [PNG](screenshots/magia-osszesitett/asztali-varazslasi-panel.png) |
| Siker | [PNG](screenshots/magia-osszesitett/mobil-siker.png) | [PNG](screenshots/magia-osszesitett/asztali-siker.png) |
| Kudarc | [PNG](screenshots/magia-osszesitett/mobil-kudarc.png) | [PNG](screenshots/magia-osszesitett/asztali-kudarc.png) |
