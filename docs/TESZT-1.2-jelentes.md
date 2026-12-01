# KÁOSZ TESZT 1.2 · Javítási és tesztelési jelentés

A fejlesztés a `feature/kaosz-teszt-1-0` ág `6dd765a830cb0cf41876fb0012f43aa85339f137` állapotából indult. Erről ellenőrzött forrás-ZIP készült. [TESZT 1.1 forrásmentés](https://github.com/HellasHuN/kaosz-kalandmester123/archive/6dd765a830cb0cf41876fb0012f43aa85339f137.zip)

## Javítások

- A főértékek kért sorrendben jelennek meg. A vizuális sorrend és a mentett adatok indexelése külön maradt. A két részérték közös keretben van, a meglévő plusz–mínusz vezérlőkkel.
- A négy fül a képernyő alján rögzített. A Szerkesztés, Véglegesítés és Mégse a karakterlap tartalma után jelenik meg. A karakteralkotás meglévő közvetlen szerkesztése megmaradt.
- A személyes adatokat a szerkesztő és a megtekintő ugyanazokból a mezőkből olvassa. A hivatás a régebbi mezőkből is betöltődik. A magasság és a testsúly megfelelő mértékegységgel jelenik meg mentés után.
- A jártasság keresési találata és elsajátított sora helyben nyitja meg a képzési panelt. A felső összesítő megmutatja a Jp-egyenleget, a folyamatban lévő képzéseket és a jóváhagyási műveleteket.
- A Felszerelés mobilon függőlegesen mutatja a mérőszámokat. A testábra kikerült a felületről, a szöveges testzónák és a védelmi számítások megmaradtak.
- Az Alabástrom és a Kódexfüggetlen nézet a külön fejlesztési ágak képernyőszerkezetére épül, ahol a varázslás a közös karakteradatokat és naplót használja. Az Alabástrom több formulájához az eredeti paraméterek alapján számítja a költséget. A Mágia menüben a második ismétlődő fejlécillusztráció kikerült. [Alabástrom forráság](https://github.com/HellasHuN/kaosz-kalandmester123/tree/ce575006ee9c3fd01a5f1a8b1655a5ee46760aee) · [Kódexfüggetlen forráság](https://github.com/HellasHuN/kaosz-kalandmester123/tree/5272a92b5abbb9af600ed9cca1941ca6f77ccb90)

## Kiadási ellenőrzés

| Ellenőrzés | Eredmény |
| --- | --- |
| `npm test` | 124 sikeres, 0 sikertelen |
| `npm run lint` | Sikeres |
| `npm run build` | Sikeres, a Vite egy 500 kB feletti csomagra figyelmeztet |
| Windows x64 ZIP | Sértetlen ZIP, ellenőrzött x64 PE-indító |
| Kiadási offline Chromium | 390 × 844 és 1440 × 900, a ZIP kibontott példányából, a külső hálózati forgalom tiltásával |
| Meglévő sikeres böngészőszkriptek | `character-interfaces.cjs`, `character-overrides.cjs`, `application-chrome.cjs` |

A kiadási teszt ellenőrzi a főértékek sorrendjét és átcsoportosítását, a rögzített navigációt, az ötödikről hatodik szintre indított képzést, a Jp-foglalást, a KM-jóváhagyást, a profiladatok újratöltését, a mobil felszerelési listát, mind a tíz kódex megnyitását, valamint a sikeres és sikertelen varázslások Ep-elszámolását.

- [Windows 11 x64 offline ZIP](../release/KAOSZ-TESZT-1.2-Windows.zip)
- [Mobil képernyőképek, 390 × 844](teszt-1-2-kepernyok/390x844)
- [Asztali képernyőképek, 1440 × 900](teszt-1-2-kepernyok/1440x900)
- [Frissített házi szabályok](TESZT-1.2-hazi-szabalyok.md)

## Fennmaradó munka

- Az Arany, Azúr, Ezüst, Fekete, Gránit, Kígyókő, Skarlát és Smaragd eredeti önálló felületének és speciális működésének átvitele hiányzik. Ezek a TESZT korábbi integrált nézeteiben érhetők el.
- Az Alabástrom és a Kódexfüggetlen önálló rituáléi, saját naplóműveletei és teljes eredeti varázslási folyamatai további átültetést igényelnek. A közös Ep-elszámolást és KM-elbírálást használják.
- A még régi felületet célzó böngészőszkriptek teljes migrációja nyitott. Köztük vannak a kódexenkénti, a karakteralkotási jártasság- és felszerelési, valamint a korábbi főmenü-, navigáció- és karakterlaptesztek.
- A mobil ellenőrzés Chromium eszközemulációval futott. A Windows-indítót keresztre fordítottam. Natív Windows 11, fizikai telefon és Safari futás nincs a tesztmátrixban.
