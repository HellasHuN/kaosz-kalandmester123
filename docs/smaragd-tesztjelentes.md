# Smaragd kódex – Természetmágia

## Futtatás

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

A kódex a `/smaragd.html` útvonalon indul. Az akadémikus mágus és Zhénia druidája előkészített helyi tesztkarakter. A build ugyanezt az útvonalat szolgálja ki helyi statikus kiszolgálóról, külső bejelentkezés és hálózati szolgáltatás nélkül. A mentés az aktuális böngészőben marad. A helyi KM-jóváhagyás a tesztkörnyezet része, éles jogosultságkezeléshez később valódi KM-szerepkör szükséges.

## Forrás és lefedettség

- Elsődleges forrás a KÁOSZ Szerepjáték, Cherubion, második elektronikus kiadás. A megadott szabálykönyvtár olvasott revíziója `a730b8b11a829918f4d3948c1e6b9e29dcb3f79c`.
- A 201–213. oldal 63 formulája szerepel a katalógusban, beleértve a 213. oldalon, a Fekete kódex előtt álló Természetidézést. Mindegyikhez tartozik összefoglaló. Hatvan játékosi formula alapára kiszámítható. A három, kizárólag Zhénia által létrehozható erdőformula adatlapként szerepel.
- Az általános varázslási célszám a 152. oldali Smaragd Táblára támaszkodik. A szakrális kikérés, az Elhivatottság, a foglalás, a rontás és a visszahatás kezelésének alapja a 155–156. és 164–166. oldal.
- Külön paraméterezett eset többek között a Medvemancs, az Életadás, a Kígyószem, az Emberré formázás, az Őrzők és Tiltók druidaerdős változata, a Pókháló és a Csodabogyó. A Nyomtalan séta, az Erdőszellem és a Rovarok uralma szövegben megadott időtartam-módosítói is külön kezelhetők. A Keselyűszárny idő előtti lezárásának 20 Ep-je elkülönül az induló 60 Ep-től.

## Ellenőrzések

- `npm test`: 113 sikeres, 0 sikertelen. Nyolc teszt érinti közvetlenül az új kódex képletadatait.
- `npm run lint` és `npm run build`: sikeres.
- Chromium: 63 adatlap és varázslási ablak megnyitása asztalon, keresés, sikeres kézi dobás, fatális rontás, napló, KM-feladat, helyi mentés, szakrális kikérés és a foglalt Ep egyszeri elszámolásának ellenőrzése mindkét méretben. A képernyőképeknél a teszt ellenőrzi a vízszintes túlcsordulást.
- Az első összeállításnál észlelt JSX-zárójelhibát javítottam. A végső ellenőrzések a fejlesztési ág saját lockfile-ja alapján telepített függőségekkel futottak.

## Fennmaradó munka

- Az adatlapi szövegek a szabálykönyv alapján készült összefoglalók. A teljes formulánkénti feltétel-, ellenállás- és következménykezelés hiányos. Ide tartozik az Erdőszellem automatikus rontása alkalmatlan terepen, az Őrzők és Tiltók Ep-jének hosszú távú lekötése, a Szent Liget rituális célszám-módosítása, az egyes sikerfokozatokhoz kötött hatások és a speciális kudarcok.
- A fatális rontást és a visszahatást a napló KM elé irányítja. A Sorsdobás táblázatos feloldása, az Ep-következmények felülbírálása és a teljes kódexspecializáció választása hiányzik. Az automatikus dobás elérhető, a böngészős regresszió determinisztikus kézi dobásokat használ.
- A képek az önálló felületet mutatják. A fantasy erdőháttér egyedi, a varázslatlista közös növényi jelképet használ. Formulánkénti illusztráció és a referencia ornamentikájával megegyező részletesség még szükséges. A keskeny elrendezés a listát az adatlap fölé teszi.
- A karakterlap, célponti Fp, állapotok, tartós hatások és harcrendszer integrációja a következő fejlesztési szakaszhoz tartozik.

## Fájlok

- `smaragd.html` és `vite.config.js` – önálló Vite belépési pont.
- `src/emerald/` – kezelőfelület, stílus, grafika, költségfeloldás és összefoglalók.
- `test/emerald-formulas.test.js` és `browser-tests/emerald-codex.cjs` – tesztek.
- [Chromium-képernyőképek](screenshots/) – 16 PNG, asztali 1440 × 900 és mobil 390 × 844.
