# Azúr kódex · önálló modul

## Helyi futtatás

- `npm ci`
- `npm run dev:azure` megnyitja az `/azure.html` oldalt.
- `npm run build:azure` létrehozza a `dist-azure/` könyvtárat. A kimenet helyi HTTP-kiszolgálóról hálózati kapcsolat nélkül használható, például a `python3 -m http.server 4177 --directory dist-azure` paranccsal.
- A helyi tesztkarakterhez külön böngészős mentés tartozik. Az Ep, a formulák, a kikért varázslatok és a napló visszatöltődnek.
- A KM és napló fülön bekapcsolható a teszt-KM szerep. Innen elérhető a várakozó kísérlet elbírálása. A teszt-KM a varázslat adatlapján rögzítheti az elsajátítást és a Varázskulacs paneljén kiválaszthatja a konkrét nehézséget.

## Források és lefedettség

A forrás a megadott KÁOSZ alapkönyv (`kaosz_szerepjatek.pdf`, Git blob `2fa71d8e63175164d019ce0589610e1c1d8296e4`). A könyv és a szabálykönyvtár külön maradt az alkalmazástól.

- 34 hivatalos Azúr-varázslat a 191–196. oldalról, 34 adatlap, teljes leírás, elkülönített illusztráció és varázslási belépési pont. A nehézség, típus, erő, hatótáv, elmondási idő és hatóidő egyezik a nyomtatott varázslatblokkokkal, a tesztek a 34 alap Ep-értéket is ellenőrzik.
- A mágiautak és a Smaragd Tábla a 152–156. oldalon, a létrehozás és a mágikus ellenállás a 160–161. oldalon, a visszahatások a 163–165. oldalon, az őselemi komponensek a 185. oldalon követhetők.
- Az alkalmazás az Örvény két fejlesztési irányát, a Fagyasztás tömeglépcsőit, az Oltalom tízperces felső határát, a Vízgát erejét, a fagyasztás vagy olvasztás sugarát és a Jéghíd három méretét kezeli. A Varázskulacs két nyomtatott nehézsége közül a KM választ.
- A célpontot, környezetet és anyagi komponenseket a játékos a hivatalos leírás alapján erősíti meg. A mágikus ellenállás és a célponton bekövetkező hatás a leírás és a KM megállapítása alapján játszható ki.
- A teszt-KM helyi kapcsoló. A dobás nélküli mód elbírálásig lefoglalja az Ep-t, ami a helyi tesztfolyamat viselkedése. A szerep kapcsolója nem többfelhasználós jogosultsági rendszer. Az alapkönyv a tényleges létrehozásnál százalékos dobást ír le.

## Fennmaradó munka

A karakterlap, a harcrendszer, a célpont Fp-elszámolása és a tartós hatások végrehajtása későbbi integráció. A próbaalkalmazás jelenleg egy böngészőprofilra és egy aktív munkamenetre készült. Az iskolánkénti kódexspecializáció, egyházi és iskolai jogosultságok, a túlcsordulás, a mágikus ellenállás külön dobásmenete és a fatális rontás Sorsdobása nem automatizált. A környezeti és célpontfeltételeket még nem ellenőrzik varázslatonként külön mezők. A KM rögzítheti a következményt. A hivatalos Errata külön példánya hiányzott a megadott szabálykönyvtárból, az összes erratahatás nincs ellenőrizve.

## Vizuális összevetés

A referencia bal oldali illusztrált listáját, jobb oldali pergamenlapját, világító kijelölését, külön varázslási paneljét, valamint zöld-arany és vörös eredménypaneljét követi. Az Azúr saját víz alatti romhátteret, türkiz fényeket és vízmágikus képeket kapott. Mobilon a lista a pergamen fölé kerül. A referencia ötvösdíszeinél egyszerűbbek a keretek, és az önálló modul fejlécéből érhetők el a modul saját nézetei.

## Tesztek

A Chromium-ellenőrzéshez a helyi kiszolgáló mellett futtatható a `node browser-tests/azure-standalone.cjs` parancs. A szkript a Playwright helyét `PLAYWRIGHT_PATH`, a böngésző helyét `CHROMIUM_PATH`, az alkalmazás URL-jét `AZURE_URL` változóból is elfogadja.

A képek a [docs/screenshots](screenshots/) mappában találhatók. A `desktop` változat 1440 × 900, a `mobile` 390 × 844 képpontos.

| Ellenőrzés | Sikeres | Sikertelen |
| --- | ---: | ---: |
| `npm test`, az új forrás- és költségtesztekkel | 111 | 0 |
| `npm run lint` | 1 | 0 |
| `npm run build` és `npm run build:azure` | 2 | 0 |
| Chromium a lefordított modulon, asztali és mobil nézet | 2 | 0 |

Mindkét böngészőfutás végigment 34 adatlapon és 34 akadémikus varázslási próbán. A szkript ellenőrzi a keresést, a típusszűrést, a fizikai és automatikus dobást, a fatális rontást, az ima Ep-foglalását, az elégtelen Ep-t, a dobás nélküli elbírálást, az egyszeri levonást és az oldal-újratöltés utáni állapotot. A böngészőben az oldal szélessége a vizsgált nézetekben belefért a nézetablakba. A 34 illusztráció a kijelölt ágon lévő varázslatképeket használja. A háttér új, az önálló felület saját CSS-t kapott.

| Nézet | Asztali | Mobil |
| --- | --- | --- |
| Kódex | [PNG](screenshots/azur-desktop-01-kodex.png) | [PNG](screenshots/azur-mobile-01-kodex.png) |
| Szűrt lista | [PNG](screenshots/azur-desktop-02-lista.png) | [PNG](screenshots/azur-mobile-02-lista.png) |
| Adatlap | [PNG](screenshots/azur-desktop-03-adatlap.png) | [PNG](screenshots/azur-mobile-03-adatlap.png) |
| Varázslás | [PNG](screenshots/azur-desktop-04-varazslas.png) | [PNG](screenshots/azur-mobile-04-varazslas.png) |
| Siker | [PNG](screenshots/azur-desktop-05-siker.png) | [PNG](screenshots/azur-mobile-05-siker.png) |
| Kudarc | [PNG](screenshots/azur-desktop-06-kudarc.png) | [PNG](screenshots/azur-mobile-06-kudarc.png) |
| KM és napló | [PNG](screenshots/azur-desktop-07-km-varazskonyv.png) | [PNG](screenshots/azur-mobile-07-km-varazskonyv.png) |
| Varázskönyv | [PNG](screenshots/azur-desktop-08-varazskonyv.png) | [PNG](screenshots/azur-mobile-08-varazskonyv.png) |
