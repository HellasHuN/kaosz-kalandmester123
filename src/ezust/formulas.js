const number = (key, label, initial = 1, min = 1, max, step = 1) => ({ key, label, initial, min, max, step });
const choice = (key, label, options) => ({ key, label, options, initial: options[0] });
const text = (key, label, initial) => ({key, label, initial, text: true});
const size = [choice('target', 'Célpont', ['Tárgy', 'Élőlény']), number('ep', 'Befektetett Ep', 10, 10, 90, 10)];
const timed = unit => [number('units', unit)];
const perLevel = level => level;
export const formulas = {
  'a-messzeseg-kapui': {
    fields: [number('distance', 'Távolság (km)', 1, 0.001, perLevel, 0.001), number('height', 'Magasság (m)', 1, 0.01, perLevel, 0.01), number('width', 'Szélesség (m)', 0.5, 0.01, level => level / 2, 0.01)],
    duration: (_, level) => `${level} szegmens`,
    details: 'Ezüst kapu nyílik a kijelölt helyre, láthatóságtól függetlenül. A felszerelés együtt utazik viselőjével. Szegmensenként egy személy haladhat át. A kapu egy szegmensnyi parancsszóval lezárható, a már belépő utazó még átjut. Foglalt célhely esetén Sorspróba kell: Jósors a legközelebbi szabad helyre lök, semleges vagy Balsors visszalök, utóbbi 10k10 Fp veszteséggel. Levegőben érkezve az utazó lezuhan, ha nincs védelme.',
  },
  'allat-teremtese': {
    fields: [text('animal', 'Közönséges állat (legfeljebb ló nagyságú)', 'Róka')],
    effect: p => `Létrejött állat: ${p.animal}. Egy nap után elpusztul.`,
    details: 'Élő, természetes állattól vizsgálattal megkülönböztethetetlen közönséges állat keletkezik, legfeljebb ló nagyságban. Eszik, iszik és alszik. Egy nap után elpusztul. Húsa tápláló, fogyasztása ártalmatlan.',
  },
  'etel-ital-teremtese': {
    fields: [number('units', 'Adagok', 1, 1, 5), choice('mind', 'Tudatpróba', ['Sikeres', 'Sikertelen'])],
    rate: 20,
    details: 'Adagonként egy étkezésnyi étel és/vagy víz jön létre, edények nélkül. A kívánt ételt vagy italt legalább háromszor kellett kóstolni. Sikeres Tudatpróbával a kívánt étel jelenik meg, sikertelenségnél egyszerűbb, de tápláló étel keletkezik.',
    effect: p => `${p.units} adag. ${p.mind === 'Sikeres' ? 'A kívánt étel vagy ital.' : 'Egyszerű, tápláló étel.'}`,
  },
  'furkeszes': {
    fields: [...timed('Percek'), number('radius', 'Távolság (m)', 100, 1, 1000), choice('subject', 'Megfigyelés', ['Terület', 'Élőlény'])],
    components: 'Szó, mozdulat, kicsiny ezüsttükör',
    duration: p => `${p.units} perc`,
    details: 'Az ezüsttükröt megdörzsölve a mágiahasználó látja és hallja az 1 km-en belüli tájat, majd gondolatban közelít a kiválasztott területre. A megfigyelt élőlény pajzspróbát tehet. Kudarcnál a fürkésző gondolatolvasáshoz hasonló képességet kap. Más, a tükörbe néző lény pajzspróbát tesz, kudarcnál 1d6 percig vak, súlyos kudarcnál ugyanennyi ideig eszméletlen.',
  },
  'furkeszes-erzekelese': {
    fields: timed('Percek'),
    duration: p => `${p.units} perc`,
    details: 'Jelzi a távolsági érzékelő mágiát a varázsló körüli, vele mozgó 15 m sugarú körben. A fürkésző sikertelen esszenciapajzs-próbája felfedi helyét és kilétét. A felismert fürkészés után további koncentráció nélkül aktív, közben mozogni és varázsolni is lehet.',
  },
  'kesleltetes': {
    fields: [...timed('50 szegmenses egységek'), {key:'linked', label:'Saját kapcsolódó varázslat', initial:'official:levitalas'}],
    duration: p => `${50 * p.units} szegmens késleltetés`,
    details: 'Saját következő varázslat aktiválását késlelteti. A Késleltetést kell előbb elmondani, majd a kapcsolt formulát. A két létrehozás egy cselekedet. A kapcsolt varázslat többi paramétere változatlan.',
  },
  'kicsinyites': {
    fields: size,
    duration: (_, level) => `${30 * level} perc`,
    effect: p => `Méret és tömeg az eredeti ${100 - p.ep}%-a.`,
    details: 'A méret és tömeg a befektetett Ep számszerű százalékával csökken, legfeljebb 90%-kal. A méretfüggő tulajdonságok arányosak; a Főértékek és az Fp változatlanok. A hordott tárgyak együtt változnak, kivéve a személyhez nem kötött varázstárgyakat.',
  },
  'kotta-nelkul': {
    fields: [...timed('Hangszerek száma'), choice('playing', 'Hangszereken már játszanak', ['Nem', 'Igen'])],
    rate: 15,
    details: 'A fél zónán belüli hangszerek a koncentráció idejéig, legfeljebb 100 szegmensig zenélnek. Minden hangszerhez megfelelő elsajátított jártasság kell, a zene minősége annak szintjétől függ. Használt hangszernél a játékosa pajzspróbát kap. Kudarcnál a varázsló is játszhat, súlyos kudarcnál átveheti az irányítást.',
  },
  'levitalas': {
    fields: [...timed('100 szegmenses egységek'), number('height', 'Tervezett magasság (m)', 1, 0, 50, 0.1)],
    duration: p => `${100 * p.units} szegmens`,
    details: 'A megérintett személy függőlegesen lebeg, 10 szegmensenként 1 m sebességgel, legfeljebb 50 m magasságba. Megállíthatja és folytathatja a mozgást. A hatás végén süllyedni kezd; ha ezt megállítja, lejáratkor lezuhan.',
  },
  'menedek': {
    fields: timed('24 órás egységek'),
    components: 'Szó, legalább 100 arany értékű csiszolt topáz (elfogy)',
    duration: p => `${24 * p.units} óra`,
    details: 'A varázsló 5 × 5 m-es, megújuló levegőjű külön dimenzióba lép. Egyetlen ajtaja a kiindulási helyre vezet. A varázsló bármikor visszatérhet, a lejárat automatikusan visszahozza. Belülről nem érzékeli a külvilágot, regenerációja és mágikus feltöltődése szünetel.',
  },
  'nagyitas': {
    fields: size,
    duration: (_, level) => `${30 * level} perc`,
    effect: p => `Méret és tömeg az eredeti ${100 + p.ep}%-a.`,
    details: 'A méret és tömeg a befektetett Ep számszerű százalékával nő, legfeljebb 90%-kal. A méretfüggő tulajdonságok és a hordott tárgyak arányosan nőnek; a Főértékek és a személyhez nem kötött varázstárgyak változatlanok.',
  },
  'tukorgomb': {
    fields: [choice('self', 'Elhelyezés', ['Önmagára', 'Zónán belül'])],
    components: 'Szó, mozdulat, tükördarabka és természetes ragasztó',
    duration: (_, level) => `${level} perc`,
    details: 'A gömbön át csak a varázsló lát és varázsol, kívülről tükörként hat. A gömbre vagy a benne tartózkodókra célzott mágiát Tükröződés érinti. Legalább 100 Erő és legalább 200 Fp-os behatás törheti össze; ekkor minden 6 m-nél közelebbi lény 3d10 Fp veszteséget szenved, a varázslót és a törőt is beleértve.',
  },
  'uvegfal': {
    fields: [number('units', 'Felület (m²)', 1, 1, level => 25 * level), number('thickness', 'Vastagság (cm)', 5, 0.1, level => 5 * level, 0.1), choice('fragile', 'Ütközéskor', ['Ellenáll', 'Kis erejű ütközésre összetörik'])],
    rate: 1,
    components: 'Szó, mozdulat, legalább 100 arany értékű csiszolt gyémántlap (összetörik)',
    details: 'Átlátszó, szilárd támpontokat igénylő üvegfelület. A közeledő lény alapvetően 5% eséllyel veszi észre; a KM módosíthatja az esélyt. Töréskor nagyjából 10 m sugárban, a fal méretétől függően 1d10 × d6 Fp veszteséget okoz a szilánk.',
  },
  'zhar-dakk-kapunyito-varazslata': {
    fields: [...timed('10 perces egységek'), number('thickness', 'Tárgy vastagsága (m)', 1, 0.01, perLevel, 0.01), number('width', 'Átjáró szélessége (m)', 1, 0.01, 1.1, 0.01), number('height', 'Átjáró magassága (m)', 2, 0.01, 3.6, 0.01)],
    components: 'Szó, mozdulat, tenyérnyi arany háromszög',
    duration: p => `${p.units * 10} perc`,
    effect: p => `${p.width} × ${p.height} méteres átjáró nyílik a ${p.thickness} méter vastag tárgyban. Lejáratkor összezár és kilöki a bent tartózkodókat.`,
    details: 'Élettelen, nem mágikus tárgyban nyit a varázsló által megformált átjárót. A tárgy vastagsága legfeljebb a Mágiahasználat szintje méterben, a kapu két mérete legfeljebb a varázsló testméreteinek kétszerese. Lejáratkor fokozatosan összezár és kilök minden benne tartózkodót.',
  },
};
