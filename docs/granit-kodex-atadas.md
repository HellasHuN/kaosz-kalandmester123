# Gránit kódex – Földmágia

## Indítás

A projekt gyökerében futtasd az `npm ci`, majd az `npm run dev` parancsot. A Gránit modul a `/granit.html` útvonalon nyílik meg. A telepítés és a build után a modul helyi statikus szerverről offline fut, saját grafikai fájlokkal, hálózati adatszolgáltatás nélkül.

`npm run build` után a belépési pont `dist/granit.html`. A buildet `npm run preview` paranccsal lehet ellenőrizni. A Chromium-ellenőrzéshez Node.js 24 és telepített Chromium szükséges.

```sh
GRANIT_URL=http://127.0.0.1:4173/granit.html node browser-tests/granit.mjs
```

Kővéső Ardan a beépített tesztkarakter. A módosítások helyben kerülnek mentésre. A KM-funkciók a varázskönyvben a helyi KM szerep kapcsolóval érhetők el. A szakrális próbákhoz válaszd a szakrális mágiaformát, erősítsd meg a kérő ima feltételeit, majd használd a kikért formulát.

## Forrás és megvalósítás

- **15 hivatalos Gránit-formula, 15 megvalósított adatlap és varázslási folyamat.** [Alapkönyv, rögzített forrásverzió](https://github.com/HellasHuN/kaosz-szabalykonyv/blob/a730b8b11a829918f4d3948c1e6b9e29dcb3f79c/kaosz_szerepjatek.pdf)
- Az Alapkönyv nyomtatott 196–198. oldalai adják a formulák költségét, hatását és feltételeit. A Smaragd Tábla és a mágiaút szabályai a 152–156. oldalról, a varázslási próba és ellenállás a 159–162. oldalról, a különleges kimenetek a 164–165. oldalról, az őselemi komponensszabály a 185. oldalról származik.
- A közös szabályfüggvények adják a karakter Ep- és pajzsértékeit, az akadémikus hozzáférést és a Smaragd Tábla célszámait. A szakrális célszám sorát az Elhivatottság adja. A szakrális lekötés a kikéréskor csökkenti a szabad keretet, a tényleges levonás a varázsláskor történik.
- A kézi d100 bevitelnél a 00 vagy a 100 fatális rontást jelöl. A 01 egyes célszámnál rendes siker. A legalább 30 ponttal elvétett próba visszahatást jelez. A rendszer a költséget egyszer könyveli. A dobás nélküli KM-ügy az elbírálásig lefoglalja az Ep-t, a döntéskor ténylegesen elszámolja.
- A Fémtaszítás ági katalógusában szereplő `5 2` és `10/m` értékeket a modul az Alapkönyv szerint 5-ös nehézséggel és 10 Ep/m² költséggel jeleníti meg. Emberméretű lényre 30 Ep, más méretre KM által megállapított Ep szükséges. A közös katalógusfájl érintetlen.
- A komponensmentesség az Alapkönyv kizárólagos őselemi specializációját követi, a próba célszáma a Smaragd Tábla alapján marad.
- A szabálykönyvtár ebben a forrásverzióban az Alapkönyvet és a tároló README-jét tartalmazta. A fejlesztéshez külön Errata nem volt olvasható.

## Fájlok és későbbi integráció

- `granit.html`, `vite.config.js` — külön böngészős belépési pont és build.
- `src/granit/formulas.js`, `rules.js` — hivatalos katalógushoz kapcsolt hatásleírások, paraméterek, tiszta állapotátmenetek. Integrációkor a beépített karakter és a helyi KM szerep helyére az alkalmazás karakter- és jogosultsági adatai illeszthetők.
- `src/granit/main.jsx`, `style.css`, `paper.svg`, `corner.svg`, `public/granit/` — önálló React-felület, stílusok, háttér és 15 saját illusztráció.
- `test/granit.test.js`, `browser-tests/granit.mjs`, `docs/screenshots/` — szabálytesztek, Chromium-ellenőrzések és képernyőképek.
- A formulatanulás eredményét a KM rögzíti. A sorozatos tanulópróbákat, a helyzeti és vallási feltételeket, a találati és ellenállásdobásokat, a túlcsordulást, a visszahatás pontos következményét és a fatális rontást követő Sorsdobást a játékasztal bírálja el. Ezekhez a felület szabályleírást vagy KM-döntésrögzítést ad.
- A karakterlap, a közös harcrendszer, a célpontok Fp-elszámolása és a tartós hatások automatikus végrehajtása későbbi integrációs feladat.

## Vizuális összevetés

Az asztali változat megtartja a bal oldali illusztrált listát, a jobb oldali pergament, a fejléc Ep-sávját, a keresőt és az önálló varázslási ablakot. A gránit és az obszidián miatt sötétebb, az aktív elemeket borostyán és bronz emeli ki. Mobilon a lista az adatlap fölé kerül, a varázslási ablak saját görgetést kap. A sikert és a kudarcot különálló, zöld és vörös panelek jelzik. A két eredmény a tényleges varázslások után látható, egymást követő állapotokban.

| Állapot | 1440 × 900 | 390 × 844 |
| --- | --- | --- |
| Teljes felület | [Asztali](screenshots/granit-asztali-01-felulet.png) | [Mobil](screenshots/granit-mobil-01-felulet.png) |
| Lista | [Asztali](screenshots/granit-asztali-02-lista.png) | [Mobil](screenshots/granit-mobil-02-lista.png) |
| Adatlap | [Asztali](screenshots/granit-asztali-03-adatlap.png) | [Mobil](screenshots/granit-mobil-03-adatlap.png) |
| Varázslási panel | [Asztali](screenshots/granit-asztali-04-varazslas.png) | [Mobil](screenshots/granit-mobil-04-varazslas.png) |
| Siker | [Asztali](screenshots/granit-asztali-05-siker.png) | [Mobil](screenshots/granit-mobil-05-siker.png) |
| Kudarc | [Asztali](screenshots/granit-asztali-06-kudarc.png) | [Mobil](screenshots/granit-mobil-06-kudarc.png) |
| Varázskönyv és KM | [Asztali](screenshots/granit-asztali-07-varazskonyv-km.png) | [Mobil](screenshots/granit-mobil-07-varazskonyv-km.png) |

## Ellenőrzés

| Ellenőrzés | Eredmény |
| --- | --- |
| `npm test` | 124 sikeres, 0 sikertelen. Ebből 19 Gránit-teszt. |
| `npm run lint` | 0 hiba, 0 figyelmeztetés. |
| `npm run build` | Sikeres. A build tartalmazza a `dist/granit.html` belépési pontot. |
| Chromium, asztali | 2 sikeres forgatókönyv, 0 sikertelen. Mind a 15 adatlap és automatikus létrehozási próba, egyedi Ep, kézi siker és kudarc, keresés, típus- és ismeretszűrés, szakrális kikérés és felhasználás, KM-döntés, újratöltés. |
| Chromium, mobil | 1 sikeres forgatókönyv, 0 sikertelen. A közös felületi folyamat és 7 állapot ellenőrzése vízszintes túlcsordulás nélkül. |
| PNG | 14 kép a production buildből, a PNG-fejléc alapján igazolt két képméretben. |

A fejlesztés közben javított regressziók közé tartozott az akadémikus próbát megszakító hibás foglaláshivatkozás, a lezárt KM-ügy ismételt Ep-foglalása és a böngészős teszt túl korai DOM-lekérdezése újratöltéskor.

[A fejlesztési ág commitjai](https://github.com/HellasHuN/kaosz-kalandmester123/commits/feature/granit-kodex/)
