# KÁOSZ TESZT 1.0 · integráció

Az integráció célága a `feature/kaosz-teszt-1-0`. A korábbi állapotot a `backup/kaosz-teszt-1-0-before-final-20261129` címke őrzi. A közös karakter- és elszámolási kód ellenőrzött kiindulópontja a `9e7e9d004e6e8284ef0c3841192f37b60196db8d` commit.

## Átadás

- [Windows 11 ZIP](../release/KAOSZ-TESZT-1.0-Windows.zip)
- [Magyar indítási útmutató](../release/INDITAS.txt)
- [Importálható tesztkarakterek](../public/test-characters.json)
- [Mobil képernyőképek, 390 × 844](teszt-1-0-kepernyok/390x844)
- [Asztali képernyőképek, 1440 × 900](teszt-1-0-kepernyok/1440x900)

## Forráságak

| Forráság | Commit | Bevont terület |
| --- | --- | --- |
| `feature/fomenu-karakteralkotas` | [`f1c5451aef5a`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/f1c5451aef5a95cfcc87f353e3239e1b6a31791e) | Főmenü és karakteralkotási nyitóoldal |
| `feature/karakterlap-elso-oldal` | [`01c60c25ab56`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/01c60c25ab56d15d69b84087bb7a4e32e4da56ad) | Általános oldal |
| `feature/jartassagok-uj-felulet` | [`f8f3243e1621`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/f8f3243e1621670b929d86e3a3fb909838329e0c) | Jártasságok |
| `feature/felszereles-uj-felulet` | [`f7f6985a131f`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/f7f6985a131f9b502f1f9521de9cbe53624aba8d) | Felszerelés, terhelés és testzónák |
| `feature/magia-osszesitett-felulet` | [`d67a1f5267de`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/d67a1f5267de27387469cc5cb7bd5f000bdc208c) | Összesített Mágia nézet, keresés és kódexválasztó |
| `feature/faji-kepanyag` | [`bcc81898b33a`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/bcc81898b33aee3ccef07fbbc0f62559590743a3) | 118 képfájl és hozzárendelési jegyzék |
| `feature/kodexfuggetlen-magia` | [`5272a92b5abb`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/5272a92b5abbb9af600ed9cca1941ca6f77ccb90) | 31 formula, képek és hatásleírások |
| `feature/skarlat-kodex` | [`8e1692c0c4b4`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/8e1692c0c4b487b0bcfc1c4e01b7291548b6bb31) | 38 formula, borító és hatásleírások |
| `feature/azur-kodex` | [`eb654fa0d00b`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/eb654fa0d00b56636b22d6bb17524078e0488dd3) | 34 formula és borító |
| `feature/alabastrom-kodex` | [`ce575006ee9c`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/ce575006ee9c3fd01a5f1a8b1655a5ee46760aee) | 16 formula és képek |
| `feature/granit-kodex` | [`e0cc289b407c`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/e0cc289b407c9988207619f498bd7dcaa4d46e97) | 15 formula, képek és hatásleírások |
| `feature/smaragd-kodex` | [`d3a6b037bf73`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/d3a6b037bf734630c2d443e56475c593f1670566) | 63 formula, borító és hatásleírások |
| `feature/fekete-kodex` | [`82826e4ea960`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/82826e4ea960b6468cede839fed8ac25f948c128) | 86 formula és képek |
| `feature/ezust-kodex` | [`4f192debad91`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/4f192debad915af2c88bf031e7f0aa1979607e50) | 14 formula, képek és hatásleírások |
| `feature/kigyoko-kodex` | [`c73d33b07ff0`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/c73d33b07ff009ebd71e6e3edff5ddbdd95845e4) | 19 formula, képek és hatásleírások |
| `feature/arany-kodex` | [`5109bad781bd`](https://github.com/HellasHuN/kaosz-kalandmester123/tree/5109bad781bd33ea572dd1e71e22dedc8970a790) | 10 formula, képek és hatásleírások |

## Ellenőrzött működés

- Egyetlen alkalmazás, közös karaktermentés a főmenü, a négy karakterlapfül, a kalandmester és a mágia számára.
- Karakteralkotási nyitóoldal, alapadatok átadása, karakterszerkesztés, egyérintéses megnyitás, kétlépcsős törlés.
- Böngészőfrissítéskor a navigációs előzmény, a kiválasztott karakter, a lap, a kódex és a karakteralkotási adatok visszaállnak.
- Tíz kódex, összesen 326 egyedi formulaazonosító. Az alapértelmezett nézet az Összesített kódex. Az egyes kódexek választható, illusztrált nézetből is elérhetők.
- A normál és a fatális kudarc KM-elbírálásra kerül. Az Ep-veszteség csak az elbíráláskor, egyszer terheli a karaktert.
- A Fekete kódex célszáma a közös Smaragd Tábla és a szakosodás alapján legfeljebb 100%. A különleges dobáseredmények a közös dobásfüggvény szerint működnek.
- A KM jártasság előtt is megadhat egy formulát. A varázslás ellenőrzi a tényleges jogosultságot.
- A képek hozzárendelése a forrásmanifestet követi. A Gilf női és a Gennymanó semleges portréja külön kezelést kap.

## Nyitott eltérések

Az önálló varázskönyvek új illusztrációi és a közös karakterállapotba illesztett adatlapok elérhetők. Egyes önálló kódexek teljes külön képernyőszerkezete, formulánkénti speciális paraméterezése és járulékos effektusai még nincsenek teljesen átültetve. Ide tartoznak például a Fekete kódex beágyazott rontása, Fp-forrásai és túlcsordulása, valamint egyes önálló rituálé- és környezeti módosítók. A működő közös mechanika és a jóváhagyott KM-elszámolás az elsődleges. A Sebgyógyítás eltérő forrásértékeihez és a fel nem oldott változó költségekhez KM-döntés kell. A próbamodulok önálló helyi mentése és automatikus Ep-levonása nem került át.

A hivatalos PDF a privát forrástárban maradt. A Windows-indító x64 binárisát keresztre fordítottuk. Azonos forrásból készült Linux-indítóval, Chromiumban ellenőriztük az offline csomagot. Fizikai Windows 11 és Safari ellenőrzés még hátravan.

## Tesztelési eredmény

| Ellenőrzés | Sikeres | Sikertelen |
| --- | ---: | ---: |
| Automatizált egység- és integrációs teszt | 121 | 0 |
| Kiadási Chromium-folyamat, mobil és asztali | 2 | 0 |
| Korábbi képernyőkhöz készült Chromium-szkriptek az új felületen | 0 | 18 |

A régi szkriptek az előző főmenü, táblák és kódexelrendezések felirataira és DOM-elemeire keresnek. Az új `browser-tests/final-integration.cjs` próba a jelenlegi kezelőfelületen fut és letiltja a külső hálózati kéréseket. A lint és a produkciós build sikeres.
