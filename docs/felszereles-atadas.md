# Felszerelés – átadás

Az új React-felület a karakterlap Felszerelés fülén és a karakteralkotás felszerelési lépésében érhető el. A fejlesztés alapja az `af9d44ba7e65e12fc76bc7818bbd34839ea13e8d` revízió. A felszerelés adatkezelési segédfüggvényeinek forrása az engedélyezett `feature/kaosz-karakterlap-javitasok` ág `c3fabef` revíziója.

## Funkciók

- Ékezetfüggetlen névkeresés, törlés, katalóguskategóriák, név, tételtömeg és mennyiség szerinti rendezés, tartalék és viselt nézet.
- A katalógus és a készlet tételadatlapjai. Katalógusár, rögzített értékek, tartományok, módosítók és követelmények az elérhető mezők alapján.
- Katalógustétel hozzáadása, mennyiség és megjegyzés módosítása, készletmegjegyzés, fegyver, pajzs és vért használatba vétele és levétele, megerősített eltávolítás, mentés és elvetés.
- Terhelés megjelenítése az ismert tömegekből. A mozgás és a vért zónánkénti védelme a meglévő számításból származik. A vértpanel zónái és az érintett tárgyak adatlapjai megnyithatók.
- Külön megtekintési és szerkesztési mód. Alsó karakterlap-navigáció aktív, vörös-arany Felszerelés füllel.

## Integráció és nyitott részletek

- A komponens a meglévő `character` és `onSave(character, equipment)` interfészre, illetve a `start`, `save`, `cancel` szerkesztési műveletekre épül. A navigációt az opcionális `onNavigate(page)` callback kapja. Az Egyéb gomb a súgót nyitja. A karakteralkotásban a szülő kezeli a mentést.
- Az engedélyezett KM mód felszerelési része véges értékekkel enged eltérést a változó katalógusmezők tartományától, mentéskor megőrzi a `gmOverrides` jelölést. A korábban jóváhagyott változatlan értékeket a játékosi szerkesztés megtartja. A fogadó alkalmazás adhatja át az `App` komponens `equipmentKmMode` értékét a saját ellenőrzött KM-környezetéből. A kiinduló alkalmazásban ilyen szerepkör-környezet nincs, ezért a normál indítás játékosi módot használ. A meglévő mozgás- és páncélszámítások felülbírálásnál is a saját, változatlan tartományellenőrzésüket végzik.
- A katalógus négy típust különböztet meg. A ruházat, úti felszerelés, fogyóeszköz, szerszám és varázstárgy típusokra bontásához jóváhagyott besorolási adatok szükségesek. A kódex a katalógus egészét tartalmazza.
- Nyitott adatok a tételenként hiányzó tömegek, leírások és követelmények, valamint a tartósság, rejtőzés, pénzegyenleg és a fogyóeszközök hatása. Hiányos tömeg esetén alsó becslés látszik. A teljes súlyhatár és a rendkívüli Fizikum KM-döntése nincs önállóan lekérdezhető felületi adatként kitéve. Bizonytalan vértlefedettség esetén a panel jelzi a pontosítás szükségességét.
- A hivatalos alapkönyv közvetlen letöltése 403-as hibába ütközött. A keresőszolgáltatás méretkorlát miatt nem tudta megnyitni a PDF-et. A megjelenített adatok forrása a repó meglévő katalógusa, amely az alapkönyv 81–89. oldalára és a fegyveradatoknál az erratára hivatkozik. [Hivatalos KÁOSZ alapkönyv](https://www.fantasycentrum.hu/old/CHERUBION/kaosz_szerepjatek.pdf)

## Vizuális összevetés

A képernyő a referencia sorrendjét követi a vörös-arany címszalagtól a mutatókon, kategóriákon, keresőn és szerkesztőn át a viselt és teljes készletig, valamint az alsó navigációig. A rajzolt tárgyképek és az ornamentika új elemek. A referencia sűrűbb keretezését és telefonkeretét az alkalmazás eltérően jeleníti meg. Keskeny képernyőn a szűrés több sorba törik. A testzóna-panel általános páncélos alakot használ, faj- és karakterfüggő illusztrációhoz külön jóváhagyott képkészlet szükséges. Az egyedi képpel nem rendelkező tételek kategóriaillusztrációt kapnak.

## Ellenőrzés és fájlok

- `npm test` · 59 sikeres teszt, köztük három új felszerelési teszt.
- `npm run build` · sikeres.
- Chromium-végponti teszt asztali és mobil beállítással. A script próbakaraktert tölt be külön böngészőprofilba, ellenőrzi a keresést, szűrést, rendezést, testzónákat, terhelést, érvénytelen értékeket, tételkezelést, mentést és újratöltést, majd teljes oldalas PNG-ket készít. Futtatás helyi Vite szerver mellett: `CHROMIUM_PATH=/usr/bin/chromium node browser-tests/equipment.cjs`. A futtatáshoz elérhető Playwright és Chromium szükséges.
- Fő fájlok: `src/Felszereles.jsx`, `src/equipment/equipment.css`, `src/equipment/inventory.js`, `src/felszerelesSzerkesztes.js`, `src/equipment/art/`, `src/Karakterlap.jsx`, `src/App.jsx`, `test/equipment-ui.test.js`, `browser-tests/equipment.cjs`.
- Képernyőképek: [asztali készlet](screenshots/asztali-keszlet.png), [mobil készlet](screenshots/mobil-keszlet.png) és [a panelek teljes PNG-készlete](screenshots/).
