import { spells } from '../../varazslatAdatok.js';

// KÁOSZ, második elektronikus kiadás, nyomtatott oldalszámozás 231–235.
// A hatásleírások saját megfogalmazású szabályösszefoglalók.
const details = [
  ['hevito-ver', 'érzelmi', '🩸', 'Érintéssel harci őrületet ébreszt. A Berserker düh hatása alatt a Támadószint és a Fegyvererő külön 1d6+2, a Védőszint 3. A dobás a teljes harcra szól. Csak puszta kéz és durva fegyvertechnika használható, a taktikai jártasság korlátozott (59. o.).'],
  ['ellenseg-erzekelese-erzekelhetetlen-ellenseg', 'érzékszervi', '👁', 'A felderítés 20 szegmens alatt 90 fokot vizsgál át a zónán belül, teljes körben 80 szegmens kell. Álruha, rejtőzés és láthatatlanság sem rejt el ellenséges érzelmeket. Az ezüstrúd bizsereg, ha rámutatnak a lényre, és nem fogy el. Fordított alkalmazásban elfedi az alany érzelmeit a mágia és a varázseszközök elől, amit kivételesen erős mágia áttörhet.'],
  ['korkoros-latas', 'érzékszervi', '◉', 'A varázsló közönséges látása 10 méteres körben minden irányba kiterjed, a fentről közeledők is láthatók. Más érzékelő mágiával nincs összekapcsolás. A láthatatlanok továbbra is rejtve maradnak. Csak önmagára alkalmazható.'],
  ['kozos-tudat', 'tudati', '✺', 'A társak a varázslón keresztül kétirányú tudati kapcsolatba lépnek. A varázsló így védekezhet, gyógyíthat és a társak szájával, saját esszenciájából varázsolhat. A zónát elhagyó tag végleg kiesik. A központ tudatvesztése megszünteti a kapcsolatot.'],
  ['tundesikoly', 'érzelmi', '♫', 'Csak a varázslótól vagy társaitól már félő ellenséget érinti. Sikertelen pajzspróba esetén az eltérés súlyossága szerint megtorpanás és rövid harcértékromlás, vagy pánikszerű menekülés következik. A határértékről a KM dönt.'],
  ['parancsvarazs', 'tudati', '✧', 'Legfeljebb kétszavas, érthető parancs egy hallótávolságban lévő célpontnak. Rámutatás kell, kivéve szemkontaktusnál. Önkárosításra nem kényszerít, élőholtra hatástalan. A „Halj meg!” parancs 2d10 szegmensnyi ájulást okoz. Dupla Ep-vel kétszeres Erő és 4-es nehézség.'],
  ['felelem', 'érzelmi', '☽', 'Erős félelmet okoz, már félő alanynál pánikot és menekülést. Élőholtra és félelemre immúnis lényre hatástalan. Gyengébb Félelemtől védő varázst kiolt, ilyenkor új félelem nem keletkezik. Egy célpontnál 30/45 Ep-vel 24/36 Erő választható.'],
  ['felelemtol-vedo-varazs', 'érzelmi', '♜', 'Kioltja a gyengébb félelmet. Ha nincs fennálló félelem, a leírás szerint egy óráig +30 pontot ad a Lelkierő-próbához, és az első legfeljebb azonos erejű félelmet semlegesíti. Élőholtra hatástalan. Egy célpontra dupla Ep-vel 30 Erő. A statisztikai hatóidő 30 szegmens.'],
  ['alom', 'tudati', '☾', 'Legfeljebb három látható, nem élőholt célpontra bocsát mély álmot. Nagyon erős zaj vagy legalább 3 Fp veszteség azonnal felébreszt, rázás vagy hideg víz után kábultan tér magához. Külön-külön duplázható a hatótáv és az Erő, együtt négyszeres Ep (179. o.). Számszerű természetes határ nincs megadva.'],
  ['iszonyataura', 'érzelmi', '☠', 'Saját test körüli láthatatlan aura, 10 méteres sugárral, az utolsó 10 percben zsugorodik. Lelkierő-próba semlegesíti a rettegést. A Félelemtől védő varázs mérsékli, de súlyosan kedvezőtlen körülmény marad. Élőholt nem retteg, a gyengébbek kerülhetik. Szennzel látható, közeli sárkányok felfigyelhetnek rá.'],
  ['tudatfurkeszes', 'tudati', '✦', 'A varázsló a látott, értelemmel bíró célpont éppen aktív gondolatait olvashatja. Elő nem hívott titkokat vagy passzív emlékeket nem tár fel.'],
  ['almot-hozo-kod', 'tudati', '≋', 'A köd hat szegmensen belül ájulásszerű álmot okoz, kivéve az álomra immúnisakat. Ellenvarázs vagy ébresztő mágia megszüntetheti. A köd látható állapotban irányítható, szegmensenként egy métert mozog a felszínen, lebegni nem tud. A köbméterenkénti Ep határozza meg a térfogatot.'],
  ['alyak-rozsaszirom-pecsetje', 'tudati', '❀', 'A megérintett, védett tárgy pecsétje rózsaillatot és tetszhalálszerű álmot vált ki. Eldobva a szirom 3 szegmens alatt 3 méter sugarú gömböt tölt be. A bent maradók mentődobásra jogosultak, hiba esetén a befektetett Ep-vel megegyező percig alszanak. A létrehozó érintéssel ébreszthet, pecsétnél percenként, dobott sziromnál 10 szegmensenként egy alanyt.'],
  ['hamis-emlek', 'tudati', '◈', 'Egyetlen témához megalkotott, valódinak ható emléket ültet el maradandóan. Kivételesen erős Mágikus Ellenvarázs semlegesítheti.'],
  ['parancsolo-szem', 'tudati', '⟐', 'Előkészítés 15 perc, azután egy órán belül 0,1 szegmens alatt aktiválható. A zónában látható, legalább állati értelmű lénynek legfeljebb hat szavas, egyszerű parancs adható. Önpusztításra nem kényszerít. Az alany képességei szerint teljesíti a parancsot 1d6 percig.'],
  ['alomuzes', 'tudati', '☼', 'Legfeljebb négy alanyt ébreszt, sztázisból csak egyet. Az ébredés álomból 1 perc, tetszhalálból 2 perc, sztázisból 1 óra. Közönséges álomnál 5 Ep, 1-es nehézség és 3 Erő. Mágikus álomnál a kiváltó formula tényleges Ep-je, nehézsége és Ereje érvényes.'],
  ['bajolo-szem', 'tudati', '◍', 'Előkészítés 1 perc, aktiválás 0,1 szegmens egy órán belül. Legalább 20 Tudat és látótávolság kell. Az alany az érthető, nem önpusztító kéréseknek eleget tesz. A varázsló támadása megszakítja a bűbájt. A statisztikában fél zóna, a leírásban zóna szerepel.'],
  ['mindent-lato-szem', 'érzékszervi', '✴', 'A varázsló látása fizikai falakon, fémen és földön is áthatolhat, az elrejtő mágia és láthatatlanság sem védi meg a tárgyat vagy lényt. Méterenként 5 Ep az alap 10 Ep felett.'],
  ['orok-feledes', 'tudati', '◌', 'Egy legfeljebb 30 szegmens hosszú emléket végleg töröl. Csak rendkívül erős mágiával állítható helyre, ha a visszaállító tudja, melyik emléket keresi. A leírás szerint a kristálytűt el kell törni.'],
];

const materials = {
  'almot-hozo-kod': 'fiolába zárt hajnali köd',
  'alyak-rozsaszirom-pecsetje': 'rózsaszirom',
  'hamis-emlek': 'teknősbéka agy',
  'parancsolo-szem': 'aranypor',
  'alomuzes': 'gyémánttű',
  'bajolo-szem': 'aranypor (a leírás szerint)',
  'mindent-lato-szem': 'denevérvér és boszorkányfű',
  'orok-feledes': 'eltörendő kristálytű (a leírás szerint)',
};

export const formulas = details.map(([key, tone, glyph, effect]) => {
  const spell = spells.find(({ id, codex }) => id === 'official:' + key && codex === 'Kígyókő');
  return { ...spell, key, tone, glyph, effect, materials: materials[key] };
});
