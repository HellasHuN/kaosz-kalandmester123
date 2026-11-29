# Ezüst kódex – átadási és tesztjelentés

## Indítás

`npm ci`, majd `npm run dev:ezust`. A belépőpont az `/ezust.html`. A `npm run build:ezust` a `dist-ezust` mappába épít, amely bármely helyi statikus HTTP-kiszolgálóról hálózat nélkül futtatható. A modul saját React-belépőpontot és stíluslapot használ. A tesztkarakter, a lefoglalt imák és a napló helyben tárolódnak. Az offline KM-szerep kapcsoló, asztali közös játékban hitelesített jogosultságra kell kötni.

## Források és döntések

- KÁOSZ alapkönyv, 228–231. o., Ezüst kódex. A varázslatok leírásai magyar összefoglalók. A modul az ág meglévő hivatalos katalógusából veszi az alapadatokat, és saját formulánkénti paraméterekkel egészíti ki. A kiadói PDF és a közös szabálymodul forrása változatlan. [Privát forrás, ellenőrzött kiadás](https://github.com/HellasHuN/kaosz-szabalykonyv/blob/a730b8b11a829918f4d3948c1e6b9e29dcb3f79c/kaosz_szerepjatek.pdf)
- Általános szabályok, 152–165. o. Akadémikus Smaragd Tábla a Mágiahasználat alapján, szakrális próba az Elhivatottság alapján. Az ima kikérése Ep-t foglal, a próba felhasználja. A dobásérték és a célszám a naplóban marad. A 01 abszolút sikere, a 00 fatális rontása és a legalább 30 pontos eltéréshez tartozó visszahatás KM-esetet nyit. A normál rontásnál a kiáramló Ep a formula költsége.
- A Zhar Dakk-féle formula komponenssora és a leírás eltér. Az adatlap a részletes leírásban megnevezett arany háromszöget is felsorolja. Az Üvegfal hatóideje „speciális”, így nincs önkényesen megadott lejárata. Hivatalos errata a megadott forrástárolóban nem szerepelt.
- Az akadémikus elsajátítási próbák sorát a helyi KM igazolja. A kódexszakosodás választható és a közös interfész meglévő TESZT 1.0 háziszabályaként jelenik meg feliratozva.
- A Késleltetés a helyi modulban engedélyezett saját Ezüst-formulával próbálható ki. Az események sorrendjét és az aktiválás idejét rögzíti. Más kódexek saját varázslatainak hozzáadása a közös karakteradat-integrációhoz tartozik.
- Az aktuális szerepjátékhelyzetet, a tényleges komponenskészletet, az ellenállás és a Sors részletes következményét, illetve a környezeti feltételeket a KM bírálja el. A felülbírálás megőrzi az eredeti dobást és a korábban elszámolt Ep-t. A megjelenített hatások nem indulnak el automatikusan a harcrendszeren. A túlcsordulás külön szabály szerinti végrehajtása, az időalapú Ep-visszatöltés és a tartós hatások automatikus lejárata nincs implementálva. A tesztben az Ep helyben állítható.

## Varázslatonkénti ellenőrzés

A Chromium-teszt minden sorban ellenőrzi az adatlap megnyitását, a megadott beállítás alapárát és a kézi 02-es dobással végrehajtott sikeres akadémikus próbát. A Node-teszt minden sornál ellenőrzi az egyszeri levonást és az azonos műveletazonosító ismétlését.

| Formula | Alapkönyv | Ellenőrzött beállítás | Ep |
| --- | ---: | --- | ---: |
| A messzeség kapui | 230 | 1 km, 1 × 0,5 m | 55 |
| Állat teremtése | 229–230 | Közönséges állat | 30 |
| Étel-ital teremtése | 229 | Egy adag | 20 |
| Fürkészés | 230 | Egy perc | 20 |
| Fürkészés érzékelése | 230 | Egy perc | 2 |
| Késleltetés | 231 | Levitálás, 50 szegmens | 1 |
| Kicsinyítés | 228 | Tárgy, 10% | 10 |
| Kotta nélkül | 230 | Egy hangszer | 15 |
| Levitálás | 231 | 100 szegmens | 15 |
| Menedék | 231 | 24 óra | 30 |
| Nagyítás | 228–229 | Tárgy, 10% | 10 |
| Tükörgömb | 229 | Önmagára | 100 |
| Üvegfal | 229 | 1 m², 5 cm | 1 |
| Zhar Dakk kapunyitó varázslata | 229 | 10 perc, 1 m vastag tárgy | 35 |

## Tesztelés és vizuális összevetés

A `browser-tests/ezust.py` Chromium és Playwright segítségével készíti a PNG-ket. A referencia tűzpalettáját hideg ezüst, éjkék és ibolya váltja. A kétoszlopos asztali elrendezés és a pergamen adatlap a mintát követi. Mobilon az áttekintés, teljes lista és adatlap nézet váltható. A minta egyszerre látható két eredménykártyája helyett az aktuális eredmény jelenik meg, a korábbiak a naplóban olvashatók.

| Böngészőállapot | 1440 × 900 | 390 × 844 |
| --- | --- | --- |
| Kódex | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-1440-01-kodex.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-390-01-kodex.png) |
| Lista | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-1440-02-lista.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-390-02-lista.png) |
| Adatlap | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-1440-03-adatlap.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-390-03-adatlap.png) |
| Varázslás | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-1440-04-varazslas.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-390-04-varazslas.png) |
| Siker | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-1440-05-siker.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-390-05-siker.png) |
| Kudarc | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-1440-06-kudarc.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-390-06-kudarc.png) |
| Varázskönyv | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-1440-07-varazskonyv.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-390-07-varazskonyv.png) |
| KM-panel | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-1440-08-km.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/ezust-kodex/docs/screenshots/ezust-390-08-km.png) |

### Automatizált ellenőrzések

- Az `npm test` eredménye 123 sikeres és 0 sikertelen teszt. Ebből 18 az Ezüst kódex saját tesztje, 105 a meglévő regressziós csomagé.
- Az `npm run lint`, az `npm run build` és az `npm run build:ezust` sikeresen lefutott.
- A kész csomagon a Chromium 18 forgatókönyvet futtatott, 18 sikerrel és 0 hibával. Az offline KM-döntés és az automatikus d100-próba hálózati hozzáférés nélkül is működött a betöltés után.
- A böngészős ellenőrzés foglalkozik a helyi mentés visszaolvasásával, a sikertelen és fatális próbával, a KM-rögzítéssel, a szakrális Ep-foglalással és a kikért formula elfogyásával. Az egységtesztek a méret- és adagszámhatárokat, az elégtelen Ep-t, a duplán beküldött műveletet és a Késleltetés folytatását is ellenőrzik.
- Az ellenőrzések során a KM-választó egyértelmű hozzáférhető nevet kapott, a pergamenpanelen a másodlagos gombok színkontrasztja javult. A teljes projekt zárolt csomagjainak telepítésével megszűntek a korábbi hiányos helyi függőségekből eredő futtatási hibák.

### Módosított területek

- Az önálló kezelőfelület, a formulák, az Ep- és próbaszabályok, a stílusok és a képek a `src/ezust/` mappában vannak.
- A külön fejlesztői és buildbelépőponthoz az `ezust.html`, a `vite.ezust.config.js`, a `package.json` és a `.gitignore` tartozik.
- A Node-tesztek a `test/ezust.test.js`, a Chromium-tesztek a `browser-tests/ezust.py` fájlban futnak.
- A `docs/screenshots/` mappában valódi Chromium PNG-k találhatók, mindkét felbontáson nyolc állapotról.
