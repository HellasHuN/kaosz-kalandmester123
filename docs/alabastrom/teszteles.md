# Alabástrom kódex – tesztelési jelentés

A GitHubon megadott 357 oldalas szabálykönyv SHA-256 lenyomata azonos a fejlesztéshez csatolt PDF-ével. A varázslati adatokat a 199–201. oldal, az általános mágiaszabályokat a 4.5. fejezet és az őselemi kódexek bevezetője alapján ellenőriztem. [Hivatalos szabálykönyv](https://github.com/HellasHuN/kaosz-szabalykonyv/blob/main/kaosz_szerepjatek.pdf)

## Eredmény

- 16/16 formula: katalógus, illusztráció, adatlap, egyedi Ep-költség és sikeres létrehozás. A regressziós teszt az el nem sajátított formulák visszautasítását és az ismételt művelet azonosítóját is ellenőrzi.
- Az akadémikus és szakrális jogosultságok, a Repülés tömegsávjai, a Csendgömb és a Villámló szem korlátai, a szakrális foglalás, a kritikus értékek, az elégtelen Ep és a dobás nélküli elbírálás szerepelnek az automatizált tesztekben.
- A Chromium-teszt 1440 × 900 és 390 × 844 képponton fut. Mindkét méreten ellenőrzi a 16 adatlapot és varázslási panelt, keresést, típusszűrést, automatikus sikert, kézi kudarcot, hibás kézi bevitelt, KM-eljárást, naplót, egyszeri levonást, újratöltést és vízszintes túlcsordulást.
- Újraellenőrzés: `npm test`, `npm run lint`, `npm run build`, `node browser-tests/alabastrom-codex.mjs`.

## Javítások és eltérések

- A varázslás ablakában a százalékos dobás kézzel is megadható. A 01–100 és a 00 jelölés kezelése a közös dobásolvasót használja. Hibás értékkel nem indítható varázslás.
- Az eredmény az adatlap elé került. A panelen a dobás és a célszám is látható, mobilon pedig a három dobásmód több sorba törhet.
- Az általános gombstílus felülírta az illusztrált lista pergamenszínét. A lista most a kijelölt díszkerettel együtt világos, sötét szövegű.
- A referencia tájképe, sűrűbb ornamentikája és teljes alkalmazásnavigációja eltér. A működő kódex viharfelhős fejlécet, ezüstös kijelölést, arany keretet, pergamenlapokat és elkülönített varázslási eredményeket használ. Mobilon a lista és az adatlap egymás alatt van.
- A standalone modul nem szimulál célponti mágikus ellenállást, célponti Fp-veszteséget vagy futó harci hatásokat. Az automatikus végrehajtás végponttól végpontig tartó tesztjei ezért nem futtathatók. A speciális hatások és az ellenállási feltételek leírása ellenőrizhető. A helyzetfüggő módosítók és az opcionális komponenselhagyás külön bevitele továbbra sem része a modulnak.

A működő alkalmazásból készített PNG-k a [képernyőképek mappájában](../screenshots/alabastrom-kodex/) vannak.
