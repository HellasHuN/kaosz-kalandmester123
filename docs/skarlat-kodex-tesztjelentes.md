# Skarlát kódex – offline modul és tesztjelentés

## Indítás

A projekt gyökeréből futtasd az `npm ci`, majd az `npm run dev` parancsot. A modul belépőpontja a helyi szerveren a `/scarlet.html`. A `npm run build` előállítja a `dist/scarlet.html` fájlt és a helyi eszközöket. Az `npm run preview` a lefordított változatot szolgálja ki.

A modul elindításához helyi HTTP-kiszolgáló kell. A telepített függőségekkel és a lefordított fájlokkal nincs szükség külső hálózatra, szerveroldali fiókra vagy más kódex belépőpontjára. A Mentés és Visszatöltés a megnyitott böngésző és origin helyi tárolóját használja. A KM mód az offline tesztfelület helyi jogosultságkapcsolója.

## Ellenőrzött források

- KÁOSZ Alapkönyv, nyomtatott 185–191. oldal. A Skarlát kódexben **38 hivatalos tétel**, az önálló modulban **38 megjelenített és varázsolható tétel**. A leírások saját megfogalmazásban adják vissza a szabályokat. [Alapkönyv, ellenőrzött GitHub-verzió](https://github.com/HellasHuN/kaosz-szabalykonyv/blob/a730b8b11a829918f4d3948c1e6b9e29dcb3f79c/kaosz_szerepjatek.pdf)
- 152–156. oldal. Smaragd Tábla, akadémikus előismeret és tanulási sorozat, szakrális Elhivatottság és az Ep-t lefoglaló kérő ima.
- 158–165. és 167–168. oldal. Varázslási feltételek, mágikus ellenállás, abszolút siker, fatális rontás, visszahatás és Ep-vesztés.
- 185. oldal, valamint az első kiadás Erratájának Lánghívás-bejegyzése. A láng 50 szegmensig ég, több formulához felhasználható és nem perzseli meg a mágust vagy tárgyait. Az errata érintett bejegyzését keresőindexből ellenőriztem. [KÁOSZ Errata](https://anyflip.com/npfrw/wdjj/basic)

## Megvalósítás

- Keresés ékezetek nélkül is, szűrés típus és ismertség szerint, 38 egyedi illusztrációval. A spellképek az ág már meglévő, egyedi WebP-illusztrációi. Az elrendezés és stílus, valamint a környezeti háttér ehhez a modulhoz készült.
- A tesztkarakterből számított Ep-értékek és pajzs, varázslatonkénti paraméterezés és Ep-előnézet, az eltérő hatás- és időtartam-szabályok kijelzése.
- Akadémikus elsajátítás egymást követő, KM által meghatározott számú sikerrel. Szakrális módban KM-engedélyezett bemutató papság, invokáció és könyörgés, Ep-foglalás, a felhasznált ima egyszeri elfogyasztása és az el nem használt ima elengedése.
- Automatikus D100, kézi bevitel, KM-döntés dobás nélkül, célszámmódosítás, siker, kudarc, abszolút siker és fatális rontás. A napló rögzíti a dobást, célszámot, Ep-t, következményt és a KM-döntést. A fatális eredménynél a KM megadhatja a Sorsdobás zónáját, abszolút sikernél rögzíthet Ep-visszatérést.
- Varázskönyv, napló és offline mentés. A lefoglalt és az elköltött Ep külön jelenik meg. A döntés jóváhagyása nem vonja le ismét az Ep-t.

## Szabályértelmezés és fennmaradó határok

- A Hívogató lángok táblázatos hatóideje 1 perc/10 Ep, a leírás szerinti elbűvölés pedig 1 perc/5 Ep. A modul mindkettőt kiírja és KM-döntést jelöl.
- A Tűzgolyó az alapkönyv 30 Ep alapértékét és a befektetett Ep-vel egyező belső sebzést használja. Az alapkönyv nem közöl ötpontos lépéskorlátot, így az offline modul egész Ep-t enged a minimumtól. A közös katalógus és szabályfüggvény ettől függetlenül érintetlen.
- A tesztkarakter előre beállított képességekkel és a legtöbb akadémikus formulával indul. A szakrális profil a teszteléshez rögzített KM-engedélyt feltételez. Az adott papság áldozati követelményének és a célpontok tényleges helyzetének igazolása a KM feladata.
- A modul a normál felszabadítási korlátot ellenőrzi. A veszélyes túlcsordulás külön elszámolása, a spontán mágia konkrét táblázatos hatásának kidobása és a kampányállapot módosítása további munka. A spontán visszahatás és a veszélyes eredmények a naplóban megjelennek.
- Későbbi integrációra vár a kampányszintű jogosultság, karakterlap, célponti Fp és pajzs elszámolása, a tartós hatások és a harcrendszer. A modul a helyi tesztkarakter saját Ep-jét kezeli.

## Vizuális összehasonlítás

A referencia mintáját követi az arany élű sötét fejléc, a bal oldali képes lista, a kör alakú varázslatportré, a pergamen adatlap, a külön varázslási ablak és a zöld illetve vörös eredmény. A modul széles asztali elrendezésben több adatot jelenít meg egy sorban, mobilon a lista az adatlap fölött, két oszlopban görgethető. A referencia díszítései és tipográfiája közelítő újraalkotás. A csak a teljes karakterlaphoz tartozó navigáció helyén az önálló felület saját munkafolyamatai vannak. A két eredmény a megfelelő varázslási esemény után látható.

## Változott fájlok

- `scarlet.html` és `vite.config.js` – saját belépőpont és többoldalas build.
- `src/scarlet/` – adatértelmezés, hatásleírások, állapot, kezelőfelület, stílus és új háttér.
- `test/scarlet-offline.test.js` – katalógus-, költség- és tranzakciós ellenőrzések.
- `browser-tests/scarlet-offline.mjs` – Chromium forgatókönyvek, mobil és asztali ellenőrzés, képernyőképek.
- `docs/screenshots/` és ez a jelentés – átadási dokumentáció.

## Képernyőképek

A képek tényleges Chromium-ablakból, 1440 × 900 és 390 × 844 CSS-képpontban készültek.

| Állapot | Asztali | Mobil |
|---|---|---|
| Teljes kódex | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/asztali-01-teljes.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/mobil-01-teljes.png) |
| Varázslatlista | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/asztali-02-lista.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/mobil-02-lista.png) |
| Adatlap | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/asztali-03-adatlap.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/mobil-03-adatlap.png) |
| Varázslási ablak | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/asztali-04-varazslas.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/mobil-04-varazslas.png) |
| Siker | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/asztali-05-siker.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/mobil-05-siker.png) |
| Kudarc | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/asztali-06-kudarc.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/mobil-06-kudarc.png) |
| Varázskönyv és KM | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/asztali-07-varazskonyv-km.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/skarlat-kodex/docs/screenshots/mobil-07-varazskonyv-km.png) |

## Végső teszteredmények

| Ellenőrzés | Sikeres | Sikertelen |
|---|---:|---:|
| `npm test` – a meglévő 105 és az új 9 teszt | 114 | 0 |
| Chromium 156 – 38 varázslat és 8 további forgatókönyv | 46 | 0 |
| `npm run lint` | 1 | 0 |
| `npm run build` | 1 | 0 |

A böngészőteszt a lefordított modult helyi kiszolgálón futtatta, és elutasította volna a külső hálózati kéréseket. Ellenőrizte mindegyik formula adatlapját, illusztrációját, költségét és dobásos létrehozását, valamint a változtatható költségparamétereket. A többi forgatókönyv lefedi a szűrést, a megtanulást, az automatikus, kézi és dobás nélküli elbírálást, a szakrális foglalást és fogyasztást, a kevés Ep-t, a KM-döntést, a mentést, a konzolhibákat és a mobilos vízszintes túlcsordulást. A 14 PNG különálló és a megadott két pontos képméretet használja.

A tesztelés során javított hibák: egyes beállítások felolvasott címkéjébe a legördülő menü elemei is bekerültek, a mobilos költségfelirat szűk helyen több sorba tört, és a böngészőteszt nyitott párbeszédablak esetén nem tudott a következő varázslatra továbblépni. Az új tranzakciós tesztek a duplázott Ep-levonás és a kétszer elszámolt Ep-visszatérítés ellen is védenek.

A böngészőteszt újrafuttatásához telepíts `playwright-core`-t egy segédkönyvtárba, majd a helyi preview mellett add meg a csomag `index.mjs` fájljának abszolút útvonalát a `PLAYWRIGHT_MODULE`, valamint a modul címét a `SCARLET_URL` változóban. A `CHROMIUM_BIN` alapértéke `/usr/bin/chromium`. Futtatás: `node browser-tests/scarlet-offline.mjs`.

A jelentés a `feature/skarlat-kodex` ágon a kóddal és a képernyőképekkel együtt van rögzítve. A jelentést tartalmazó commit azonosítója a GitHub fájltörténetében vagy a kijelölt ágon a `git rev-parse HEAD` paranccsal ellenőrizhető.
