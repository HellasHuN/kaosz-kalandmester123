# Jártasságok fejlesztési átadás

A karakterlap Jártasságok oldalán érhető el az új mobilos és asztali kezelőfelület. A katalógus a négy alapkönyvi kategóriát használja, ékezetfüggetlen kereséssel, elsajátítás szerinti szűréssel és név vagy szint szerinti rendezéssel. A mentett jártasságok lenyitható adatlapján a korábban befizetett Jp és a megjegyzés is látszik.

A szintgomb előnézetet mutat. A Hozzáadás megnyitja a képzés feltételeit, a képzés indítása menti a foglalást, a KM-jóváhagyás jóváírja a szintet, a visszavonás feloldja a foglalást. A meglévő költség-, előfeltétel-, szakosodási és Elhivatottság-modulok, valamint a mentési interfész szolgálják ki a felületet.

## Fájlok

- `src/Jartassagok.jsx` és `src/Jartassagok.css` adják a kezelőfelületet.
- `src/jartassagKatalogus.js` tartalmazza a kategóriákat, a rövid magyar leírásokat és az illusztrációk hozzárendelését.
- `src/assets/jartassag-atlas.png` a felülethez készült 16 képes illusztrációs készlet.
- `src/Karakterlap.jsx` köti be a meglévő lapváltást és mentést.
- `test/skills-catalog.test.js` ellenőrzi a katalógus lefedettségét, besorolását és keresését.
- `docs/screenshots/` tartalmazza a valódi Chromium-képernyőképeket. A mobilos képek 390 CSS-pixel széles nézetből, háromszoros pixelsűrűséggel készültek. A böngészőben tárolt tesztkarakter adatai nyitják meg az alkalmazás megszokott betöltési útvonalát.

## Integráció és eltérések

- A képzésválasztó az aktuális szabálymodul által árazható következő szintet engedi. Az alapkönyv külön KM-engedéllyel említi a több szint egyszerre történő meglépését. Ehhez a meglévő szabálymodulban nincs jóváhagyott művelet.
- A költség és a hozzáférés a meglévő szabálymotorból jön. Az életkor szerinti karakteralkotási keret a mentett karakteradatokon keresztül érvényesül. Az új felülethez külön életkori szabály vagy próbadobó nem készült.
- Az Egyéb gomb a későbbi integráció helyét jelzi. Az Általános, Mágia és Felszerelés a meglévő lapváltót hívja.
- A képen látható vörös-arany tagolást, szintsort és alsó navigációt követi a felület. A keretek, a betűk és az ikonok eltérnek a referenciától. Az illusztrációs készlet több jártassághoz közös motívumokat használ.
- A PDF közvetlen letöltése HTTP 403 hibával meghiúsult. A kategóriák és a leírások ellenőrzéséhez az alapkönyv kereshető, indexelt változatának elérhető részei szolgáltak forrásul. A teljes könyv és a jóváhagyott errata tételes összevetése még nyitott.

[Az alapkönyv](https://www.fantasycentrum.hu/old/CHERUBION/kaosz_szerepjatek.pdf)

## Ellenőrzés

A build sikeres, 60 automatizált teszt teljesült. A lint a meglévő biztonsági mentés forrásfájljában négy figyelmeztetést jelzett. A build méretfigyelmeztetést adott a fő JavaScript-csomagra.

Mindkét Chromium-nézetben ellenőrizve lett az ékezetfüggetlen jártasságkeresés, a kategória és a szűrőpanel megnyitása, a szint szerinti sorrend, egy hiányzó előfeltétel jelzése, a szintkiválasztás, a Jp-foglalás, a KM-jóváhagyás és az újratöltés. Az Akrobatika fejlesztéséhez a jóváhagyáskor a korábban mentett Jp-tételek változatlanok maradtak, és nem történt újabb levonás.
