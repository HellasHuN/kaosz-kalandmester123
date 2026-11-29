# Arany kódex · Illúziómágia

Az önálló alkalmazás tíz hivatalos formulát tartalmaz. A helyi tesztkarakter induláskor mind a tízet ismeri, 150 aktív Ep-vel, 10. szintű akadémikus mágiahasználattal, 8. szintű Elhivatottsággal és bekapcsolt KM-móddal rendelkezik. A KM-panelen változtatható az ismert formulák listája és a kódexengedély.

## Futtatás

- Fejlesztés: `npm ci`, majd `npm run dev`. A modul a helyi szerver `/arany-kodex.html` útvonalán érhető el.
- Offline használat: `npm run build`, majd a `dist` mappát szolgáld ki helyi HTTP-szerverről. Az alkalmazás futás közben nem kér külső szolgáltatást vagy hálózati adatot.
- Chromium: a Vite szerver futása mellett `node browser-tests/arany-codex.mjs`. A `CHROMIUM`, `ARANY_URL` és `ARANY_SCREENSHOTS` környezeti változóval felülírható a bináris, az URL és a képek célmappája.
- A modul külön HTML-belépőt, React komponenst, stíluslapot és helyi állapotot használ. A hivatalos katalógust és a Smaragd Tábla lekérdezését a közös adat- és szabálymodulból veszi át. A karakterlap és a harcrendszer később külön csatlakozási pontot igényel.

## Szabályforrások

- [Hivatalos KÁOSZ alapkönyv](https://github.com/HellasHuN/kaosz-szabalykonyv/blob/main/kaosz_szerepjatek.pdf), ellenőrzött PDF blob: `2fa71d8e63175164d019ce0589610e1c1d8296e4`. A nyomtatott 235–236. oldal tartalmazza a teljes Arany kódexet. A 237. oldalon már a Praktikus mágia következik. Kapcsolódó fejezetek: Smaragd Tábla és mágiahasználat (151–156. o.), komponensek, időzítés és mágikus ellenállás (157–162. o.), illúziók és különleges dobások (163–165. o.).
- [Az első kiadás erratája](https://anyflip.com/npfrw/wdjj/basic). A Láthatatlanság Ep-igénye 10 Ep percenként.

## Formulánkénti ellenőrzés

A kezdő paraméterek költségét és az akadémikus létrehozási próbát mind a tíz formulánál külön ellenőrzi a Node és a Chromium teszt. A Chromium teszt a részletes adatlapot és a varázslási ablakot mindkét felbontásban megnyitja.

| Formula | Alapköltség | Egyedi szabály |
| --- | ---: | --- |
| Árnyéktolvaj | 40 Ep | 1–3 nap, 1–10 perc késleltetés |
| Bűzfal | 5 Ep | 5 Ep/m³, egybefüggő alak, külön Lelkierő és mágikus ellenállás |
| Fénytörés | 18 Ep | Első közvetlen támadásig, legfeljebb 300 szegmens |
| Illatorgia | 5 Ep | 5 Ep/illat, létrehozás, átalakítás, elnyomás és teljes szaghiány |
| Illúzió érzékelése | 25 Ep | 5 × 10 m, 50 Ep-ért egyik méret duplázható |
| Lángoló rúna | 10 Ep | Méret- és darabszámkeret, rúnánként egy gramm foszfor |
| Láthatatlanság | 10 Ep | Percenkénti költség, érintés és korai feloldás |
| Láthatatlanság érzékelése | 20 Ep | 10 m, illetve 40 Ep-ért 20 m és 6-os nehézség |
| Őrző rém | 30 Ep | 30 Ep/óra, terület vagy tárgy/személy, szintenként 20 m² |
| Tündértűz | 6 Ep | 6 Ep/célpont, legfeljebb 3, kijelölés nélkül a legközelebbi érvényes alany |

## Eltérések és KM-döntések

- A Láthatatlanság érzékelésénél a könyv ugyanahhoz a nagyobb Ep-befektetéshez hosszabb hatótávot ad meg, a hatóidő mező pedig külön jelzi a duplázhatóságot. A felület jelzi a lehetséges két percet és a KM-döntést.
- A Lángoló rúna két arányt ad egyazon Ep-befektetéshez. Az alkalmazás a megadott minimális magasságot és darabszámot fedező nagyobb költséget mutatja. A pontos méret megítélése a KM-é, ha a darabszám miatt több Ep kell. A teljes szaghiányt egy illathatásként kezeli a költségszámítás.
- A KM beállítja az elsajátításhoz szükséges 2–10 egymást követő sikert és a helyzeti nehézségmódosítót. A program számlálja az egymást követő sikereket és a rontás visszahatását jelzi. A rendfüggő bónuszok külön KM-ügyek.
- A kritikus eredmények az alapkönyv szerinti következményeket és a KM-teendőt jelenítik meg. A Sorsdobás és a visszahatás konkrét hatása KM-ügy. A KM abszolút sikernél egyszer visszaírhatja a felhasznált Ep-t.
- A felület külön jelzi a létrehozást, a felismerést és a kivédést. A célponti próbát és eredményét a KM bírálja el. Az ellenfelek állapota, az Fp-veszteség, a tartós hatások automatikus végrehajtása, az esszencia regenerációja és a harcrendszer-integráció a későbbi szakaszhoz tartozik. Túlcsordulást az önálló tesztkörnyezet nem old fel.
- A referenciához hasonló az illusztrált bal oldali lista, a pergamen adatlap, a keretezett varázslási párbeszédablak és az eredmények színkódja. Az Arany kódex saját, tükrös-prizmás hátteret és tíz új illusztrációt kapott. Mobilon a lista és az adatlap egymás alá kerül. A varázslás ablaka középre nyílik, az eredménypanel az aktuális próbát mutatja. Az offline kódex navigációja három fülből áll.

## Ellenőrzések és képernyőképek

| Ellenőrzés | Eredmény |
| --- | --- |
| `npm test` | 123 sikeres, 0 sikertelen. Ebből 18 Arany kódex teszt, 105 meglévő regressziós ellenőrzés. |
| `npm run lint` | Sikeres. |
| `npm run build` | Sikeres, mindkét HTML-belépő elkészült. |
| Chromium, produkciós build | 182 ellenőrzés sikeres, 0 sikertelen. A teszt mindkét nézetben ellenőrzi a tíz adatlapot, költséget és varázslást. Lefedi a keresést, a besorolás szerinti szűrést, a kézi és automatikus k100-at, a dobás nélküli KM-döntést, a megszakítást, a szakrális foglalást, a naplót, az újratöltést és a JSON-visszatöltést. |
| Vizuális ellenőrzés | 15 valódi Chromium PNG. Az ellenőrzés a képpontméretet, a betöltött illusztrációkat, a helyi erőforrásokat és a vízszintes túlcsordulás hiányát is vizsgálta. |

A vizsgálat során javítottuk az illúziótípus és az arany gomb közös CSS-osztályneve miatti hibás sorszíneket, a böngészős újratöltés időzítését, a görgetősávot is mérő túlcsordulási tesztet és a tesztben tévesen várt Smaragd-célszámot.

| Nézet | Asztali · 1440 × 900 | Mobil · 390 × 844 |
| --- | --- | --- |

| Teljes kódex | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-1440x900-01-kodex.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-390x844-01-kodex.png) |
| Varázslatlista | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-1440x900-02-lista.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-390x844-02-lista.png) |
| Adatlap | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-1440x900-03-adatlap.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-390x844-03-adatlap.png) |
| Varázslás | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-1440x900-04-varazslas.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-390x844-04-varazslas.png) |
| Siker | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-1440x900-05-siker.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-390x844-05-siker.png) |
| Kudarc | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-1440x900-06-kudarc.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-390x844-06-kudarc.png) |
| Varázskönyv és KM | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-1440x900-07-konyv-es-km.png) | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-390x844-07-konyv-es-km.png) |
| KM-panel | — | [PNG](https://github.com/HellasHuN/kaosz-kalandmester123/blob/feature/arany-kodex/docs/screenshots/arany-390x844-08-km-panel.png) |
