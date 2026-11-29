# Kígyókő kódex – ellenőrzési és integrációs jelentés

## Indítás

A modul belépési pontja a `kigyoko.html`. A `npm ci` telepítést követően a `npm run dev` szerveren a `/kigyoko.html` címen nyitható meg. A `npm run build` után a `dist/kigyoko.html` bármely helyi statikus HTTP-szerverről kiszolgálható. A felület, a képek, a szabályszámítások és a helyi mentés működéséhez nem szükséges internetkapcsolat. A beépített tesztkarakter értékei az erőforrássávban jelennek meg. A KM-panel helyi kapcsolója egyjátékos tesztmód.

A `Mentés` külön pillanatképet rögzít, a `Visszatöltés` azt állítja helyre. Emellett az aktuális állapot újratöltéskor automatikusan megmarad az adott böngészőn és originen. A tesztkarakter Ep-je a KM-panelen állítható vissza.

## Szabályforrás

A megadott privát archívum Cherubion-féle második elektronikus kiadása, Git blob `2fa71d8e63175164d019ce0589610e1c1d8296e4`. A dokumentum 357 PDF-oldalas. Az oldalszámok a könyv nyomtatott számozását követik. A varázslatadatok ellenőrzése a 231–235. oldal, a paraméterezési jelöléseké a 178–179. oldal alapján történt. A kapcsolódó próbák, akadémikus elsajátítás, papi ima, kiáramlás, túlcsordulás, pajzs és tükröződés szabályai a 135–137. és a 150–166. oldalról származnak. A Hevítő vér a Berserker düh előnyre hivatkozik (59. o.). Az elérhető szabálykönyvtárban külön Errata nem szerepelt. A program saját megfogalmazású leírásokat tartalmaz. Az eredeti PDF a fejlesztési ágon nem szerepel. [Jóváhagyott szabálykönyv](https://github.com/HellasHuN/kaosz-szabalykonyv/blob/main/kaosz_szerepjatek.pdf)

## Formulánkénti ellenőrzés

A katalógus 19 hivatalos formulát tartalmaz. A fordított Ellenség Érzékelése ugyanannak a hivatalos tételnek két alkalmazása. A táblázat alap Ep-jét, adatlapját, szakrális kérelmét, létrehozási munkafolyamatát, egyszeri levonását és naplóbejegyzését Chromiumban minden sorra ellenőriztem. A változó paraméterek határhelyzeteit az automatizált egységtesztek is fedik.

| Formula | Oldal | Alap Ep | Paraméter és ellenőrzött szabály |
| --- | ---: | ---: | --- |
| Hevítő vér | 231 | 10 | Hatóidő 15 szegmens szintenként, Berserker düh |
| Ellenség Érzékelése/Érzékelhetetlen Ellenség | 231 | 25 | 20 szegmenses egységek, fordított mód |
| Körkörös Látás | 231 | 30 | Önmagára, 10 méter, 10 perc |
| Közös tudat | 232 | 20 | 20 Ep résztvevőnként |
| Tündesikoly | 232 | 35 | Már félő ellenség, a következmény súlyossága KM-döntés |
| Parancsvarázs | 232 | 15 | 2 szó, 30 Ep-vel 24 Erő és 4-es nehézség |
| Félelem | 232 | 15 | 1–5 célpont, egy személyre 24 vagy 36 Erő |
| Félelemtől védő varázs | 232 | 15 | 1–5 célpont, egy személyre 30 Erő |
| Álom | 233 | 20 | 1–3 célpont, külön szorozható hatótáv és Erő |
| Iszonyataura | 233 | 50 | Aura, külön Lelkierő-próba és KM-értelmezés |
| Tudatfürkészés | 233 | 15 | Látható, értelmes célpont és aktív gondolat |
| Álmot hozó köd | 233 | 10 | Köbméterenkénti Ep, 3 óra |
| Alyak rózsaszirom pecsétje | 234 | 25 | Pecsét és dobott szirom eltérő hatóidővel |
| Hamis emlék | 234 | 30 | Egy téma és teknősbéka-agy, maradandó |
| Parancsoló szem | 234 | 30 | 6 szó, kétfázisú idő és 1d6 perc |
| Áloműzés | 234 | 5 | Közönséges álom vagy a kiváltó hatás adatai, sztázisnál 1 alany |
| Bájoló szem | 234 | 20 | 15 alap Ep + 5 Ep percenként, kétfázisú idő |
| Mindent látó szem | 235 | 15 | 10 alap Ep + 5 Ep méterenként, az időadatok az Ep-hez kötődnek |
| Örök feledés | 235 | 3 | 1–30 szegmens, 3 Ep/szegmens, kristálytű |

## Ellenőrzések és eltérések

- `npm test`: 112 sikeres, 0 sikertelen, ebből 7 Kígyókő-szabályteszt. A lint és a build 0 kilépési kóddal zárult.
- `KIGYOKO_URL=http://127.0.0.1:4174/kigyoko.html python browser-tests/kigyoko.py`. Python Playwright és Chromium szükséges. A Chromium 156.0.8078.79 futtatásában 22 forgatókönyv szerepel (2 nézet, 19 alapformula, 1 további állapotátmenet-sorozat). A teszt blokkolja a böngésző külső hálózati kéréseit. A képernyőképek a kész Vite buildből készülnek.
- A böngészős ellenőrzés során javítottam a görgetéskor felcsúszó asztali párbeszédablakot, a külön visszatölthető mentést és a valódi 00-s fizikai dobás bevitelét.
- A vizuális referencia szerinti illusztrált bal oldali listát, pergamenadatlapot, varázslási párbeszédet és zöld/vörös eredményeket az ametiszt–jáde–antik arany arculatra alkalmaztam. Telefonon a lista az adatlap fölé kerül. A modul saját navigációt kapott a varázslatokhoz, varázskönyvhöz és a KM-panelhez.
- A Bájoló szem adatsora fél zónát, leírása zónát ad meg. A számított nézet az adatsori fél zónát használja, a leírás jelzi az eltérést. A Félelemtől védő varázs 30 szegmensnyi adatsori hatóideje és egyórás megelőző védelme egyaránt megjelenik. Az Örök feledés kristálytűje és a Bájoló szem aranypora a leírásból került az adatlapra.
- A célpontok fogékonyságát, a helyzetfüggő komponensek meglétét, a mentődobás pontos értelmezését, a szakrális papság feltételeit, a visszahatást és a rendi kedvezményt a KM rögzíti. A példa szerinti részleges pajzsvédelemnél megjelenik a maradó Erő. A KM-panel naplóbejegyzéshez rögzíti a felülbírálás okát. A helyi KM-mód nem hitelesített többszereplős jogosultság.
- A kétfázisú formuláknál az előkészítési és aktiválási idők láthatók. A modul a játékidő menetét és a lejáratot nem automatikusan futtatja. A tartós hatások alkalmazása, célponti Fp, karakterlap és közös harcrendszer a későbbi integráció része.

## Fájlok

- `kigyoko.html`, `vite.config.js` – önálló Vite-belépési pont és build
- `src/magic/kigyoko/formulas.js`, `rules.js` – hivatalos katalógusra épülő leírások és külön állapotátmenetek
- `src/magic/kigyoko/main.jsx`, `style.css`, `art/*.webp`, `vault.webp`, `parchment.webp` – új felület és saját vizuális elemek
- `test/kigyoko.test.js`, `browser-tests/kigyoko.py` – szabálytesztek és Chromium-ellenőrzés
- `docs/screenshots/` – 16 PNG az asztali 1440 × 900 és mobilos 390 × 844 felületről

| Nézet | Asztali | Mobil |
| --- | --- | --- |
| Teljes felület | [PNG](screenshots/desktop-01-full.png) | [PNG](screenshots/mobile-01-full.png) |
| Lista | [PNG](screenshots/desktop-02-list.png) | [PNG](screenshots/mobile-02-list.png) |
| Adatlap | [PNG](screenshots/desktop-03-detail.png) | [PNG](screenshots/mobile-03-detail.png) |
| Varázslás | [PNG](screenshots/desktop-04-casting.png) | [PNG](screenshots/mobile-04-casting.png) |
| Siker | [PNG](screenshots/desktop-05-success.png) | [PNG](screenshots/mobile-05-success.png) |
| Kudarc | [PNG](screenshots/desktop-06-failure.png) | [PNG](screenshots/mobile-06-failure.png) |
| Varázskönyv | [PNG](screenshots/desktop-07-grimoire.png) | [PNG](screenshots/mobile-07-grimoire.png) |
| KM-panel | [PNG](screenshots/desktop-08-km.png) | [PNG](screenshots/mobile-08-km.png) |
