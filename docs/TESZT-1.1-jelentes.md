# KÁOSZ TESZT 1.1 · javítási jelentés

A kiadás alapja a TESZT 1.0 `3261cc4f195f0994c257f3100d7a42ebe1b878ca` commitja. A biztonsági címke `backup/kaosz-teszt-1-0-before-1-1-20261129`. A kiadási cél a `feature/kaosz-teszt-1-0` ág.

## Beépített javítások

- A főmenü a mentett karakter portréját középen, eredeti arányokkal mutatja. A név, adatok és három művelet a kép alá került. A keresés és a kiválasztás megmarad frissítéskor.
- Az életkor számbillentyűzettel szerkeszthető. A mező alatt látszanak a faji életszakaszok. A pontkeret és az elérhető KM-százalékok az életkortól függenek. A nyitóoldal és az általános karakterlap ugyanazt a faj/alfaj/nem szerinti 118 fájlos képjegyzéket használja. [Faji képanyag](https://github.com/HellasHuN/kaosz-kalandmester123/tree/bcc81898b33aee3ccef07fbbc0f62559590743a3/public/ancestry)
- Az általános adatok felső panelje az általános fülön jelenik meg. A többi fül saját címet és kompakt elérési gombokat használ. A főérték egy keretben mutatja az alapértéket, a szerkesztőgombokat és a két összetevőt.
- A faji képességek sötét panelt kaptak. Az előnyökhöz és hátrányokhoz külön legördülő választó tartozik, a korábbi pontköltség és ellenőrzések megőrzésével. A származási hely és a származás szabad szöveges adat. A vérvonal és az öröklés külön megmarad.
- A Jártasságok kategóriasora görgethető, a kereső az eszközöktől mobilon külön sorba került. A találatok listásak, a kiválasztott jártasság adatai lenyithatók. A Felszerelés elkülöníti a viselt és hordozott tárgyakat, mindkét listában lenyitható részletekkel. A terhelés, védelem, gyorsaság, ár és mennyiség meglévő számításai megmaradtak.
- Az Összesített kódex önálló függőleges görgetőpanelt használ. A kódexválasztó közvetlenül megnyitja a választott kódex arculatú nézetét, a közös karakteradatokkal és mágiaelőzményekkel.
- A három akadémikus jártassággal elérhető TESZT-jogosultság a varázslás során érvényesül. A program az ideiglenesen ismert formulákat jelöli. Tényleges elsajátítás csak a meglévő mentési eljárással történik. [Szabályjegyzék](TESZT-1.1-hazi-szabalyok.md)

## Ellenőrzések és korlátok

Az automatizált kódteszteket az `npm test`, az ellenőrzést az `npm run lint`, a kiadási buildet az `npm run build` futtatja. A Vite csomagméret-figyelmeztetést jelez. Az offline Chromium-próba a kiadási ZIP kibontott alkalmazását futtatja, külső hálózati forgalom tiltásával. A csomag x64 Windows-indítóját keresztre fordítottuk, a helyi HTTP-kiszolgálást azonos Go forrásból fordított Linux-indítóval futtattuk.

A tíz közvetlen kódexnézet az integrált, kódexenként illusztrált felületeket használja. Egyes önálló kódexágak teljes eredeti képernyőszerkezete és speciális mechanikái továbbra is hiányoznak. A korábbi böngészőszkriptek közül azok futnak az új elrendezésen, amelyek útvonalát és ellenőrzéseit átvezettük. A többi szkript további átalakítást igényel. Natív Windows 11 és Safari futás nem szerepel a mérésekben.

- [Mobil képernyőképek, 390 × 844](teszt-1-1-kepernyok/390x844)
- [Asztali képernyőképek, 1440 × 900](teszt-1-1-kepernyok/1440x900)
- [Windows 11 x64 offline ZIP](../release/KAOSZ-TESZT-1.1-Windows.zip)

| Ellenőrzés | Sikeres | Sikertelen |
| --- | ---: | ---: |
| Automatizált kódtesztek | 122 | 0 |
| Faji képjegyzék képeinek dekódolása Chromiumban | 118 | 0 |
| Kiadási offline Chromium-folyamat, 390 × 844 és 1440 × 900 | 2 | 0 |
| Faji képesség kijelölése és költsége ugyanazon a két méreten | 2 | 0 |
| Átvezetett korábbi böngészőszkriptek | 3 | 0 |
| Továbbra is régi felületet célzó böngészőszkriptek | 0 | 15 |

A három átvezetett szkript a karakterfelületeket és navigációt, a KM-felülírások naplózását és újratöltését, valamint a törlési és KM-kaland funkciókat ellenőrzi. A jártasság- és felszerelésmódosítás, mentés, kódexváltás, varázslás és Ep-elszámolás az egységes offline folyamatban is szerepel.
