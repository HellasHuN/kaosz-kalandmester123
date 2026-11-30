# KÁOSZ TESZT 1.3 · egységes kódexek

A kiindulópont a TESZT 1.2 `264f8801f804a8df0b4375a4fb883584060720ba` commitja. A biztonsági címke `backup/kaosz-teszt-1-2-before-1-3-20261130`, a célág `feature/kaosz-teszt-1-0`.

Az egyedi kódexek az elfogadott Alabástrom komponenst használják. A fejléc, az Ep-mérők, a nézetváltó, a mágiaforma, a szűrők, a katalógus, az adatlap és a varázslási műveletek ugyanabban a sorrendben érhetők el. Kódexenként eltér a kísérő illusztráció, az ikon és a színvilág. Az Alabástrom elrendezése és az Összesített kódex felülete megmaradt. A kódexválasztó és a karakterlap alsó navigációja továbbra is elérhető.

## Átvett működés

| Kódex | Eredeti fejlesztés | TESZT 1.3 |
| --- | --- | --- |
| Kódexfüggetlen | `5272a92` | Az új elrendezés a meglévő jogosultsággal, közös varázskönyvvel és kézi Sebokozás-sebzésdobással működik. |
| Skarlát | `8e1692c` | Hatásméret, idő, célpont, változat, Ep és a létrejött hatás számítása. |
| Azúr | `eb654fa` | Örvény mérete és ideje, fagyasztott tömeg, oltalom, Jéghíd, Vízgát és Varázskulacs paraméterei. |
| Alabástrom | `ce57500` | Az elfogadott elrendezés és a meglévő egyedi költségszámítás megmaradt. |
| Gránit | `e0cc289` | Idő, mennyiség, célpontméret, terep, fordított hatás és az ezekből adódó költség. |
| Smaragd | `d3a6b03` | Időtartam, változatok, méret, erő, helyzeti druidaerdő-kedvezmény és Ep-hozzájárulás. |
| Fekete | `82826e4` | Rituálé és zavarás, a Rontó szem külön k100 próbája, számszerű saját vagy külső Fp és jóváhagyott túlcsordulás. |
| Ezüst | `4f192de` | Többmezős formulaparaméterek, méret- és célpontfüggő költségek, Késleltetés láncolt formulával. |
| Kígyókő | `c73d33b` | Hatótáv- és erősítésváltozatok, Áloműzés forrásértékei, egy célpont esszenciapajzsának elbírálása. |
| Arany | `5109bad` | Hatásterület, célpont, időtartam, rúnaméret és érzékelési változatok. |

A Fekete kódex túlcsordulását a KM külön jóváhagyja. A helyi karakter mentése ugyanabban a műveletben rögzíti a kétszeres Fp-veszteséget és a varázslás naplóbejegyzését. A szabad Ep-keret továbbra is kötelező. Normál és fatális kudarc esetén Ep csak a KM külön elbírálásakor vonódik le. A közös Smaragd Tábla és a 100%-os felső határ megmaradt.

## Átadás és nyitott pontok

- [Windows 11 x64 offline csomag](../release/KAOSZ-TESZT-1.3-Windows.zip)
- [Mobil képernyőképek](teszt-1-3-kodexkepernyok/390x844) · [Asztali képernyőképek](teszt-1-3-kodexkepernyok/1440x900)
- A szkriptből ellenőrzött Windows-indító x64 PE-fájl. Az offline böngészőpróba a kibontott csomagból, azonos Go-forrásból készült Linux-indítón futott, külső hálózat nélkül. Natív Windows 11 és Safari teszt nincs.
- A teljes önálló működésből továbbra is hiányzik többek között a Skarlát eredeti tanulási sorozata, a kódexágak egyes utólagos naplóműveletei, a Fekete maradandó Fp- és karakterállapot-következményeinek automatizálása, valamint a Kígyókő több célpontos ellenállási panelje. A külső Fp forrását a napló rögzíti, a külső célpont karakterlapján a KM számolja el.

## Tesztelés

| Ellenőrzés | Sikeres | Sikertelen |
| --- | ---: | ---: |
| `npm test` | 129 | 0 |
| Egyedi kódexek új offline Chromium-próbája, két képernyőméret | 20 | 0 |
| Egyesített offline Chromium-folyamat, két képernyőméret | 2 | 0 |
| Régebbi teljes böngészőszkriptkészlet a kiadási alkalmazáson | 4 | 14 |

Az új kódexpróba kódexenként ellenőrzi a fejlécet, a mérők sorrendjét, a varázskönyvet, a keresést, a szűrést, az illusztrációt, a sikeres dobást és az Ep-levonást. A kiadás egységes folyamata a rendes felhasználói navigációt, a mágiaelőzményeket és a KM-elbírálást is használja. A 14 sikertelen örökölt szkript egy része korábbi navigációt és önálló tesztfelületeket vár, ezért ezek teljes átvezetése továbbra is nyitott. Az `npm run lint` és a produkciós build sikeres. A Vite 500 kB feletti csomagra figyelmeztet.
