# KÁOSZ főmenü és karakteralkotás — tesztjelentés

2026. november 29. · `feature/fomenu-karakteralkotas` · kiinduló commit `af9d44b`

| Ellenőrzés | Eredmény |
| --- | --- |
| `npm test` | 59 sikeres teszt, 0 hiba |
| `npm run lint` | Sikeres kilépés, 4 meglévő, használaton kívüli azonosítóra vonatkozó figyelmeztetés a `src/app biztonsági mentés.jsx` fájlban |
| `npm run build` | Sikeres produkciós build, generált offline service worker |
| `git diff --check` | Sikeres |
| Chromium 156 és Playwright | Sikeres böngészős ellenőrzés a produkciós builden, JavaScript futásidejű hiba nélkül |

## Böngészős ellenőrzések

- Üres lista 320 képponton. Három előkészített mentés, illusztrált portrék, hivatások, kiválasztás, rövid adatok és aktuális értékek. Ékezetfüggetlen keresés, nulla találat és a keresés törlése.
- Főmenü, Karakteralkotás és Karakterlap navigáció. A Betöltés közvetlenül az első karakterlapoldalt nyitja meg. Egy piszkozat betöltésekor a mentés egyetlen változása a játékállapot.
- A Szerkesztés a mentett adatokkal nyílik meg. Egy játékban lévő mentés névváltoztatásakor minden többi mezőt teljes objektum-összehasonlítással ellenőriztünk. A piszkozat alfaja, életkora és felszerelési megjegyzése is visszatöltődött.
- Törlés megszakítása mindkét lépésben, Escape és bezárás. A végleges megerősítés után a karakter eltűnik a felületről és a helyi mentésből.
- Az üres űrlap és a hiányzó alfaj megállítja a jóváhagyást. Gilfnél csak a Nő választható, Gennymanónál nincs elkülönült nem. Az emberi induló korhatár 90 év. Félvér elfnél ellenőriztük a rögzített első szülőt, a tiltott párosítás kiszűrését, a számított korhatárt és a mágikus vérvonal mesélői jóváhagyását.
- A faj, a nem, az életkor, az életszakasz, a portré és a félvér származás az Általános oldalon megjelenik. A karakter a meglévő alkotóban elmenthető.
- A produkciós oldal első online betöltése és az offline gyorsítótár elkészülte után lekapcsoltuk a böngésző hálózatát. Újratöltés után a főmenü, a mentett karakter megnyitása, a portré és az új karakter útvonala továbbra is működött.
- A három képernyő teljes oldalas Chromium-képernyőképe 1366×1000 és 390×844 képpontos nézetben készült. A böngészőben ellenőriztük a vízszintes túlcsordulást és a portrék dekódolását.

| Képernyő | Asztali | Mobil |
| --- | --- | --- |
| Főmenü | [PNG](01-fomenu-asztali.png) | [PNG](04-fomenu-mobil.png) |
| Karakteralkotási nyitóoldal | [PNG](02-nyitooldal-asztali.png) | [PNG](05-nyitooldal-mobil.png) |
| Általános karakterlap | [PNG](03-altalanos-asztali.png) | [PNG](06-altalanos-mobil.png) |

A képernyőképek tesztmentéseket mutatnak. Az alkalmazás a meglévő helyi tárolót olvassa. A Mesélő döntését igénylő életkori pontkereteket az Általános oldal meglévő szerkesztőjében lehet megadni. A játékban lévő és az állapotjelölés nélküli mentések szerkesztésénél a már megszerzett adatok és a mentés állapota megmaradnak.

## Ismétlés

Futtasd az `npm run build` és az `npm run preview -- --host 127.0.0.1 --port 4173` parancsot. A [böngészős forgatókönyv](bongeszo.cjs) a Playwrightot használja. Telepített Chromiumhoz a `KAOSZ_CHROMIUM_PATH` változóban adható meg a bináris útvonala. A teszt külön böngészőkontextusokat és saját tesztmentéseket használ.

A két új képernyő az `App.jsx` mentési és navigációs műveleteihez csatlakozik. A jóváhagyás után az `App.jsx` ugyanazt a `KarakterlapElsoOldal` komponenst használja, amelyet a meglévő karakterlap. A korhatárok és számítások alapja a meglévő szabálylogika, ellenőrzéshez az alapkönyv fajleírásait és életkori táblázatát használtuk. [KÁOSZ szabálykönyv](https://github.com/HellasHuN/kaosz-szabalykonyv/blob/main/kaosz_szerepjatek.pdf)
