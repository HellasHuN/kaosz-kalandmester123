# Fekete kódex

## Helyi futtatás

Node.js 24 alatt:

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 4175
```

Nyisd meg a `http://127.0.0.1:4175/fekete-kodex.html` címet. A csomagok telepítése után a modul hálózat nélkül fut. A kész buildhez futtasd az `npm run build` parancsot, majd a `dist/` mappát szolgáld ki helyi statikus szerverrel, például az `npm run preview -- --host 127.0.0.1 --port 4175` paranccsal.

A tesztkarakter akadémikus mágusként indul. A **Szabályok** nézetben váltható Yvorl szakrális útjára, szerkeszthető a varázslatismeret és bekapcsolható a helyi KM szerepkör. A KM szerepkör a helyi tesztkörnyezet kezelője számára elérhető. Egy későbbi többfelhasználós változatnál a jogosultságot hitelesített szerepkörhöz kell kötni. A tesztkarakter beállítása, a kért formulák és a napló a böngészőben tárolódnak. A JSON-mentés átvihető másik böngészőbe.

## Forrás és szabályok

- Cherubion, *Káosz Szerepjáték*, második, elektronikus kiadás (2001–2004). A nyomtatott 213–228. oldal a PDF 214–229. oldalának felel meg. [Forrásfájl](https://github.com/HellasHuN/kaosz-szabalykonyv/blob/a730b8b11a829918f4d3948c1e6b9e29dcb3f79c/kaosz_szerepjatek.pdf)
- A Fekete kódex 86 formulája a PDF sorrendjében következik. Az általános bevezető négy nagy csoportot nevez meg. A 220–221. oldalon további nyolc formula típusmezője méregmágia, ezért a modul ehhez is ad szűrőt, az alapkönyvi megnevezéssel.
- A próba alapja a Smaragd Tábla (152. o.). Az akadémikus mágiahasználat és a szakrális elhivatottság külön szintet használ. Az esszencia-felszabadítás a Főérték szintenkénti 10%-a, a szakrális kérések összesített Ep-igénye az aktuális Varázserőhöz kötött (114., 153–157. o.). A rituálé módosítója a 159. oldalról származik.
- A varázslás, megszakítás, ellenállás, kritikus dobás, túlcsordulás és visszahatás forrása a 159–165. oldal. A varázslat létrehozása és a célpont ellenállása egymást követő esemény. A modul rögzíti a létrehozást és jelzi a vonatkozó ellenállást a formula leírásában. A karakteren kívüli hatást a KM vezeti.
- A saját, külső, célponti és maradandó Fp-forrás kezelése a 213. oldal és az adott formula szabálya alapján működik. A felhasználó igazolja a szerepjátékbeli és komponensfeltételeket. A Fekete kódex szerinti más forrásból már felszabadított Fp-t meg lehet adni a varázsláskor.
- A Diabolika feltételei a 116–117. oldalon, a tesztprofilhoz használt Yvorl-papság kódexhozzáférése a rendek fejezetében, a Sorsdobás zónái a 130. oldalon szerepelnek. A sorskövetkezményt a KM rögzíti.
- Az első nyomtatott kiadáshoz készült Errata külön dokumentum. A fejlesztés forrása a megadott második elektronikus kiadás. Az alkalmazott könyvváltozat mellett a forrástároló nem tartalmazott külön Erratát.

## Megvalósítás és határok

- `fekete-kodex.html` és `vite.config.js` — külön Vite belépési pont.
- `src/fekete-kodex/` — katalógus, a PDF-ből feldolgozott leírások, szabálylogika, komponensek, 86 külön illusztráció, saját háttér és helyi mentés.
- `test/fekete-kodex.test.js` és `browser-tests/black-codex.cjs` — szabály-, funkcionális és képernyőméret-ellenőrzések.
- `docs/screenshots/` — tényleges Chromium PNG-k, 1440 × 900 és 390 × 844 méretben.
- A kódex többi modultól független belépési pont. A meglévő hivatalos katalógust és a közös dobási segédfüggvényeket használja.
- A referencia bal oldali illusztrált listáját, pergamen adatlapját, külön varázslóablakát, világító aktív keretét és zöld, illetve vörös eredménypaneljét követi. A mobilnézetben a lista és az adatlap egymást váltja. A karakterlapot nyitó alsó navigáció helyén az önálló modul saját nézetei érhetők el.
- Az akadémikus varázslatok ismerete rögzíthető. A tanulási folyamat sorozatpróbáit, a kódexspecializáció rendfüggő kivételeit és a zavarás alapjául szolgáló jártasságpróbákat a KM kezeli. A költség véletlen Fp-dobással járó eseteiben a modul a lehetséges felső érték fedezetét ellenőrzi. Ez a konzervatív ellenőrzés alacsony Fp mellett kizárhat olyan próbálkozást, amelynek a végső dobása beleférne.
- A gonoszság meghívásának elmondási ideje a forrásban „10 óra szegmens”. Az adatlap megtartja ezt a forrásszöveget, és a KM tisztázhatja az időegységet.
- Későbbi integrációs pontok a közös karakterlap, a többfelhasználós KM-jogosultság, az ellenfelek és a tartós hatások automatizálása, valamint a közös harcrendszer. A helyi KM-felülbírálás naplózza az eredeti kimenetet és a döntést. A már rögzített erőforráskönyvelés változását a KM az indoklásban jelölheti.

## Tesztek

```sh
npm test
npm run lint
npm run build
npm run test:fekete:browser
```

A Chromium-teszthez fusson a modul a 4175-ös porton. Eltérő címhez használható a `CODEX_PREVIEW_URL`, saját Chromiumhoz a `CHROMIUM_PATH`. Linuxon a teszt alapértelmezésben megpróbálja a `/usr/bin/chromium` binárist. Ha ez hiányzik, az `npx playwright install chromium` paranccsal telepíthető a Playwright böngészője.

A 86 adatlap egyenként jelenik meg a Chromium-tesztben. Az induló Ep/Fp kijelzést és paraméteres formulánként az első módosítás újraszámítását a felületen is ellenőrzi a teszt. A formula szerinti alapköltséget, a paramétertartományok változtatását, a varázslási elszámolást és a dupla levonás kizárását minden formulánál a Node-tesztek futtatják. Külön esetek fedik le a kötés hatóidőtábláját, az Fp-forrásokat, az elégtelen erőforrást, a szakrális kérést, a kézi dobást és a KM-jogosultságot. A böngészőtesztben a két nézetméreten tényleges mentésletöltés, visszatöltés, elbírálás és megszakítás történik.

### Végső eredmények

| Ellenőrzés | Eredmény |
| --- | --- |
| Hivatalos és megvalósított formulák | 86 / 86 |
| Különálló, egyedi WEBP-illusztrációk | 86 / 86 |
| `npm test` | 204 sikeres, 0 sikertelen, 0 kihagyott. Ebből 105 meglévő regressziós teszt és 99 új kódexteszt. |
| `npm run lint` | Sikeres |
| `npm run build` | Sikeres |
| Chromium 156 a végleges builden | 128 sikeres ellenőrzés, 0 hiba. Külső hálózati kérések letiltva. |
| Chromium PNG-k visszaolvasása | 8 × 1440 × 900 és 8 × 390 × 844, mind a 16 fájl sértetlen. |
| Vízszintes túlcsordulás | Egyik mentett állapotban sem jelentkezett. |

A tesztelés során a képletválasztók akadálymentes címkéit javítottuk, az Ep/Fp-előnézetet pedig kiegészítettük az ismert saját és felszabadított Fp bontásával. Az illusztrációnkénti ellenőrzés igazolja, hogy mind a 86 fájl különböző. Az asztali és mobil állapotokat a fenti méretben Chromium rögzítette.

### Képernyőképek

| Állapot | 1440 × 900 | 390 × 844 |
| --- | --- | --- |
| Teljes nézet | [Asztali](screenshots/asztali-01-teljes-kodex.png) | [Mobil](screenshots/mobil-01-teljes-kodex.png) |
| Varázslatlista | [Asztali](screenshots/asztali-02-varazslatlista.png) | [Mobil](screenshots/mobil-02-varazslatlista.png) |
| Adatlap | [Asztali](screenshots/asztali-03-adatlap.png) | [Mobil](screenshots/mobil-03-adatlap.png) |
| Varázslás | [Asztali](screenshots/asztali-04-varazslasi-panel.png) | [Mobil](screenshots/mobil-04-varazslasi-panel.png) |
| Siker | [Asztali](screenshots/asztali-05-sikeres-varazslas.png) | [Mobil](screenshots/mobil-05-sikeres-varazslas.png) |
| Kudarc | [Asztali](screenshots/asztali-06-sikertelen-varazslas.png) | [Mobil](screenshots/mobil-06-sikertelen-varazslas.png) |
| Varázskönyv | [Asztali](screenshots/asztali-07-varazskonyv.png) | [Mobil](screenshots/mobil-07-varazskonyv.png) |
| KM-panel | [Asztali](screenshots/asztali-08-km-panel.png) | [Mobil](screenshots/mobil-08-km-panel.png) |

### Formulánkénti ellenőrzés

Az Ep és Fp oszlop az induló kezelőszerv-értékeket mutatja. A kockával meghatározott Fp-igény képletként szerepel. A Végső búcsú Fp-értéke a tesztkarakter aktuális értéke.

| Formula | Oldal | Ep | Fp | Választható paraméterek | Ellenőrzés |
| --- | ---: | ---: | ---: | --- | --- |
| Lélek elhívása | 213 | 10 | 10 | — | Sikeres |
| Lélek megkötése | 213 | 10 | 10 | A kötés hatóideje | Sikeres |
| Lélek megvédése | 214 | 40 | 150 | — | Sikeres |
| Beszéd lélekkel | 214 | 5 | 5 | Hatóidő | Sikeres |
| Lélekparancs | 214 | 20 | 10 | — | Sikeres |
| Lélek permanens uralása | 214 | 50 | 60 | — | Sikeres |
| Lélek megszabadítása | 215 | 50 | 0 | — | Sikeres |
| Lélek elűzése | 215 | 30 | 10 | — | Sikeres |
| Test konzerválása | 215 | 50 | 20 | — | Sikeres |
| Csontfűzés | 215 | 70 | 30 | — | Sikeres |
| Test mozgatása | 215 | 1 | 0 | Fenntartás (szegmens) | Sikeres |
| Halott hívása | 215 | 40 | 20 | — | Sikeres |
| Újraélesztés | 216 | 50 | 51 | — | Sikeres |
| Permanens újraélesztés | 216 | 100 | 1 | — | Sikeres |
| Gyors búcsú | 216 | 35 | 5 | — | Sikeres |
| Démonoktól védő burok | 216 | 10 | 10 | — | Sikeres |
| Démonidézés | 216 | 80 | 100 | — | Sikeres |
| Parancs démonnak | 216 | 50 | 25 | — | Sikeres |
| Permanens démonhűség | 217 | 100 | 200 | — | Sikeres |
| Fájdalomokozás démonnak | 217 | 30 | 60 | — | Sikeres |
| Démon fürkészése | 217 | 1 | 1 | Fenntartás (szegmens) | Sikeres |
| Démon elbocsátása | 217 | 80 | 100 | — | Sikeres |
| Démonkapu | 217 | 50 | 100 | — | Sikeres |
| Lélekáldozás | 217 | 15 | 10 | — | Sikeres |
| Könyörgés gonosz istenekhez | 218 | 0 | 10 | — | Sikeres |
| Gonoszság ereje | 218 | 66 | 5 | — | Sikeres |
| Gonoszság védőszárnya | 218 | 66 | 5 | — | Sikeres |
| Gonoszság meghívása | 218 | 99 | 0 | — | Sikeres |
| Vérvizsgálat | 218 | 5 | 5 | — | Sikeres |
| Vérkapcsolat | 218 | 10 | 50 | — | Sikeres |
| Alvadásgátlás | 219 | 1 | 10 | Hatóidő (nap) | Sikeres |
| Vérgyűjtés | 219 | 6 | 12 | — | Sikeres |
| Vérfakasztás | 219 | 3 | 1 | Sebző kockák (d6) | Sikeres |
| Vérláz | 219 | 30 | 30 | Kezdő betegségszint | Sikeres |
| Vérkötés | 219 | 70 | 140 | — | Sikeres |
| Vérfertezés | 219 | 35 | 15 | Kezdő betegségszint | Sikeres |
| Vérszikkasztás | 220 | 10 | 10 | — | Sikeres |
| Vértisztítás | 220 | 45 | 20 | — | Sikeres |
| Vérszívás | 220 | 10 | 1d6 | Friss vér (dl) | Sikeres |
| Véradás | 220 | 15 | 1d10 | Saját friss vér (dl) | Sikeres |
| Méregfelhő | 220 | 8 | 1 | — | Sikeres |
| Mérgező érintés | 220 | 5 | 15 | Hatóidő (50 szegmens) | Sikeres |
| A rothadás párája | 221 | 6 | 2 | — | Sikeres |
| Méregimmunitás | 221 | 20 | 5 | További percek | Sikeres |
| Méregizzadás | 221 | 15 | 10 | — | Sikeres |
| Mérgező lehelet | 221 | 16 | 1 | Méregszint | Sikeres |
| Méreggé alakítás | 221 | 5 | 10 | Méreg hatása, Méregszint, Hatóidő | Sikeres |
| Savlövedék | 221 | 75 | 5 | — | Sikeres |
| Arcidézés | 221 | 6 | 1 | — | Sikeres |
| Élőholtak érzékelése | 222 | 5 | 1 | — | Sikeres |
| Csontok meséje | 222 | 15 | 8 | — | Sikeres |
| Tulajdonságorzás | 222 | 35 | 25 | — | Sikeres |
| Emlékorzás | 222 | 45 | 35 | — | Sikeres |
| Holtlátás | 222 | 20 | 8 | — | Sikeres |
| Életerő-tolvajlás | 222 | 10 | 2 | További 2 Fp elszívása | Sikeres |
| Életerő csatorna | 223 | 20 | 10 | További 10 szegmensek | Sikeres |
| Életerőkohó | 223 | 2 | 15 | — | Sikeres |
| Holtak nyelve | 223 | 15 | 10 | — | Sikeres |
| A védelem bélyege | 223 | 35 | 30 | — | Sikeres |
| Parancs bélyege | 223 | 45 | 25 | — | Sikeres |
| Testmeleg | 223 | 25 | 14 | További napok | Sikeres |
| Rothasztás | 224 | 22 | 10 | — | Sikeres |
| Rettenetes végzet | 224 | 28 | 30 | — | Sikeres |
| Túlvilági förgeteg | 224 | 60 | 30 | További 10 szegmensek | Sikeres |
| Lélekcsere | 224 | 130 | 50 | — | Sikeres |
| Csontpajzs | 225 | 20 | 8 | További 20 szegmensek, Csontok száma | Sikeres |
| Vérforralás | 225 | 60 | 30 | További 10 szegmensek | Sikeres |
| Véreső | 225 | 21 | 5 | — | Sikeres |
| Savas vér | 225 | 1 | 30 | Hatóidő (10 szegmens) | Sikeres |
| Véramőba teremtése | 225 | 20 | 7 | — | Sikeres |
| Áruló vér | 226 | 25 | 4 | — | Sikeres |
| Rossz ómen (Balszerencse) | 226 | 18 | 2 | — | Sikeres |
| Rossz ómen (Ügyetlenség) | 226 | 20 | 2 | — | Sikeres |
| Rossz ómen (Bűz) | 226 | 15 | 2 | — | Sikeres |
| Rossz ómen (Préda) | 226 | 30 | 4 | — | Sikeres |
| Rossz ómen (Riasztó szag) | 226 | 10 | 2 | — | Sikeres |
| Idegrángás | 227 | 14 | 3 | — | Sikeres |
| Csontolvadás | 227 | 90 | 18 | — | Sikeres |
| A szenvedés hangjai | 227 | 35 | 6 | — | Sikeres |
| Hajlam (Paranoia) | 227 | 21 | 4 | — | Sikeres |
| Hajlam (Igazmondás/Hazudozás) | 227 | 28 | 1 | — | Sikeres |
| Hajlam (Vámpírizmus) | 227 | 12 | 5 | — | Sikeres |
| Végső búcsú | 227 | 2 | 220 | — | Sikeres |
| Zhar Dakk csontvázai | 228 | 15 | 1 | Csontvázak száma | Sikeres |
| Beszéd a halott növényekkel | 228 | 20 | 36 | Kérdések száma | Sikeres |
| Rontó szem | 228 | 65 | 20 | Beépített rontás | Sikeres |
