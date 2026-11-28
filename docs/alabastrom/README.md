# Alabástrom kódex

Az önálló felület a fejlesztői és a lefordított Vite-kiszolgálón az `/alabastrom.html` címen nyílik meg. A karakterválasztó az azonos böngészőprofilban és webes eredeten mentett KÁOSZ-karaktereket olvassa. Az Ep és az Alabástrom-napló együtt, a meglévő karaktermentési API-n keresztül mentődik. A „Mentés visszatöltése” újraolvassa a helyi adatokat. Az önálló KM-nézet a helyi példányban szerkesztési mód. Távoli szerepkörök hitelesítéséhez a befogadó alkalmazás adja át a `canAdjudicate` értékét.

## Integráció

- `src/alabastrom/AlabastromCodex.jsx` a React komponens. A `character` a mentett karakter, az `updateCharacter` egy függvény, amely a karakterátalakítót a legfrissebb mentett állapotra futtatja. A befogadó felület adhat át KM-jogosultságot.
- `src/alabastrom/rules.js` a katalógusra épülő kódexspecifikus hatásösszefoglalókat, költséget és hatóidőt adja. A `casting.js` a közös jogosultságokat ellenőrzi, kiszámítja a dobást, majd az Ep-módosítást és a naplót egy állapotfrissítésben rögzíti. A napló mezője `magic.airCastingLog`.
- `src/alabastrom/codex.css`, `public/magic-alabastrom/` és `alabastrom.html` tartalmazza az elkülönített stílusokat, a 16 eredeti illusztrációt és a belépési pontot. A Vite build mindkét belépési pontot elkészíti.
- A szakrális kikérés leköti a kiszámolt költséget, amelyet az alkalmazás felhasználáskor von le. Dobás nélküli játék esetén a rögzített kísérlet KM-döntésre kerül. Kritikus rontásnál és visszahatásnál a KM rögzíti a következményt.
- A KM helyzeti adatokat és célponti ellenállásokat külön bírál el. A standalone modul nem módosítja a célpont Fp-jét vagy pajzsát, és nem vezet futó harci hatásokat. Az Energiakorbács harci próbája, a Forgószél mozgása és zuhanása, a Légközpont következő cselekedethez kapcsolása és az Őstest állapotváltozásai a hatásleírásban szerepelnek. Automatikus alkalmazásukhoz a kaland és a célpontok állapota szükséges.
- Az alapkönyv az Őselemi Kódexek bevezetőjében általános anyagi komponensről ír, miközben a Légközpont, Fantomlámpás és A lélegző erdő fuvallata adatblokkjában csak szó szerepel. A felület a konkrét adatblokkot mutatja és feltétel-ellenőrzést kér. A specializáció a közös szabálymodulból érkezik. A szituációfüggő nehézség és az anyagi komponensek opcionális elhagyása jelenleg nincs külön számszerűsítve a felületen.

A szabályok forrása a Cherubion második elektronikus kiadása. A formák és ellenállás szabályait a 4.5. fejezet, az őselemi komponenseket a 185. oldal, a légvarázslatokat a 199–201. oldal tárgyalja. A Repülés tömegsávjai szerepelnek a csatolt kiadásban. A tároló szabályösszefoglalókat és játékadatokat tartalmaz.

## Vizuális összehasonlítás

A mellékelt referencia asztali szerkezetét a bal oldali illusztrált lista, a jobb oldali pergamenlap, valamint a külön varázslási párbeszéd és az eredménypanel követi. Az izzó kiemelés ezüstkék, a keret arany, a tűzmotívumot légörvény és viharfelhő váltja fel. Mobilon a lista kéthasábossá válik, az adatlap alá rendeződik a többi panel. A közös alkalmazás navigációja helyett a modul a két saját nézetét, a Varázslatok és a Varázskönyv nézetet kínálja. A képeken mesterséges tesztkarakter szerepel, annak értékei a karaktermentés és az Alabástrom szabályai alapján jelennek meg.

| Nézet | Asztali, 1280 × 1000 | Mobil, 390 × 844 |
| --- | --- | --- |
| Kódex | [Asztali kódex](asztali-kodex.png) | [Mobil kódex](mobil-kodex.png) |
| Varázslás | [Asztali varázslás](asztali-varazslas.png) | [Mobil varázslás](mobil-varazslas.png) |

## Ellenőrzés

A `test/alabastrom-magic.test.js` ellenőrzi mind a 16 formula egyedi költségét, a Repülés, Csendgömb és Villámló szem határait, a kritikus eredményeket és visszahatást, a szakrális foglalást, az elégtelen Ep-t, a KM-döntést és az egyedi művelet többszöri levonásának kizárását. A böngészőteszt asztali és mobil méretben megnyitja mind a 16 adatlapot, ellenőrzi a keresést, típusszűrést, változó Ep-költséget, a mentés visszatöltését és a vízszintes méretet.

A böngészőteszt futtatásához a `playwright-core` és a Chromium szükséges. A Vite kiszolgáló indítása után futtasd a `node browser-tests/alabastrom-codex.mjs` parancsot. Az `ALABASTROM_URL` és a `CHROMIUM_PATH` változóval eltérő címet és böngészőútvonalat adhatsz meg.
