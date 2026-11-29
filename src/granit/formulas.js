import { spells } from '../varazslatAdatok.js';

const details = {
  foldkozpont: ['A mágia középpontja áthelyezhető egy zónán belüli, legalább tenyérnyi szabad földfelületre. A következő földvarázslat minden távolságát innen kell mérni. A két formula egy cselekedetnek számít.', 'A homok és az agyag alkalmatlan. Legfeljebb 100 szegmensen belül egyetlen másik földvarázslat követheti.'],
  kobor: ['A teljes bőrfelület 5. szintű vértté keményedik, mágikus fegyverek ellen is. A személyes Gyorsaság +15-tel nő, ami lassulást jelent.', 'A célszemélyt meg kell érinteni.'],
  acelbor: ['A hagyományos fegyverek lesiklanak a bőrről, lassulás nélkül. Mágiától és varázsfegyvertől nem véd.', 'A célszemély a hatóidő alatt viseljen egy közönséges, apró acélgyűrűt.'],
  agyagallatok: ['Az apró agyagfigura teljes méretű, sárgásszürke élőlénnyé válik az eredeti állat hétköznapi képességeivel. A pusztulásához a varázsló Fizikum főértékének megfelelő Fp-veszteség szükséges. Lejáratkor, sikeres ellenvarázs, kötésfeloldás vagy pusztulás esetén megszűnik.', 'Egyetlen közönséges, legfeljebb ló méretű állat. Egy marék agyag és a mintául szolgáló állat szőre, tolla vagy hasonló része kell.'],
  'nyomtalan-labak': ['Csupasz talajon eltűnnek a kivehető láb- és szagnyomok, a közönséges nyomkövetés lehetetlen. A bejárt talaj 1d6 × 30 percig mágikus nyomot ad.', 'Érintés; földön, agyagon, sáron, poron és hasonló csupasz felületen hat.'],
  granitokol: ['Gránitkemény ököl, 6-os sebzésszorzóval. A kéz ellenáll a közönséges hőnek és hidegnek, de az öklöt érő sérülés a kézen megmarad. Egyéb kézi műveletekhez 30–70 ponttal csökkentett célszámú Ügyességpróba szükséges.', 'A gránitkavicsot a hatóidő végéig kézben kell tartani.'],
  hullocsillag: ['Hullócsillagonként 1d6: 1-nél közvetlen találat, 5d10 Fp. A többiek a becsapódás 5 méter átmérőjű körében 5d6 Fp-t veszítenek. A közvetlen találat és a robbanás vesztesége nem adódik össze. A vért helyett mágikus ellenállás véd.', 'Csak szabad ég alatt, alkonyattól pirkadatig. A meteorkő megsemmisül.'],
  femtaszitas: ['A cél minden közeledő fémet taszít, a már viselt fém kivételével. Fémfegyverek ellen a Páncélszint +3; fémtárgyak megfogása is nehezebb.', 'Tárgyaknál 10 Ep/m², emberméretű lénynél 30 Ep. Kisebb vagy nagyobb lény árát a helyzet alapján kell elbírálni.'],
  magnesvarazs: ['A cél vonzza a mágnesezhető fémeket. Az ilyen fegyverekkel támadott cél Páncélszintje 3-mal rosszabb, a támadás ideje +10 szegmens. A körzet többi harcosára fémfegyverrel vagy nagy fémvérttel nagyon rossz körülmények hatnak.', 'A varázsló egy kevés mézből, aranyporból és mágnesporból készült masszát nyel le. Tárgyra is alkalmazható.'],
  homokvihar: ['A por ellehetetleníti a közlekedést, nehezíti a légzést, a látást 1 méterre, a hallást erős kiáltásnál kb. 6–8 méterre korlátozza. A névleges átmérő méterben az elköltött Ep.', 'Sivatagban kétszeres erő, kevés porú vidéken fél hatás. Víz vagy hó felett nem alkalmazható.'],
  meteoralak: ['A varázsló gondolattal kőtestté alakulhat és visszaváltozhat. Repülés kb. 100 km/óra, legfeljebb 10 m magasan, szintenként összesen 2 km. Forduló legfeljebb 45°, korlátozott észlelés. Áttörés: fa 2 Fp/25 cm, kő 4 Fp/5 cm, fém 8 Fp/2 cm. Élőlény elleni támadás 15d10, majd a hatás megszűnik. Lejárat után 1d10 percig járásképtelen.', 'Legalább 1000 arany értékű rubin és apró meteorkő szükséges; a komponensek megmaradnak.'],
  lavabomba: ['A talajrepedésből kilőtt láva ívben a célpontra esik. Bombánként 1d6: 1–5 esetén ennyi méter az eltérés, 6-nál pontos találat. A fröccsenés sugara 3 m, vesztesége 5d10 Fp. Közvetlen találatnál (Sorsdobás, balsors zóna) 25d10 Fp, ha a mágia hat.', 'Szükséges a talaj és a parabolikus pálya; fal mögötti pontra is célozható. Az eltérés irányát szükség esetén a KM jelöli ki.'],
  'termekenyseg-termeketlenseg': ['Egy személy vagy egy terület maradandóan termékennyé, illetve terméketlenné tehető. Pusztított vagy megszentségtelenített föld is helyreállítható.', 'Személynél érintés, földnél zónán belüli cél és szintenként legfeljebb 100 m². Termékenységhez ritka füves humusz, a fordított változathoz fahamu és átokfű kell.'],
  falerosites: ['A fal sérült része eredeti állapotába kerül. Az eredeti építési minőség a javítás felső határa.', 'A javítandó falszakasz legyen egybefüggő és zónán belüli.'],
  'ostest-fold': ['Élő földtest, amelybe a ruha és felszerelés beleolvad. Közönséges fizikai sebzés 20%, mágikus támadás normál, Alabástrom-sebzés kétszeres, Gránit-formulákkal szemben immunis. Földbe merülhet, talajból táplálkozik, érintése termékennyé tesz. Sebessége feleződik, elvesztett Fp-je és éhsége rendeződik. Visszaalakulás után két napig tízszeres oxigénigény, megerőltetésnél fulladásveszély.', 'Csak a varázslóra hat; humusz szükséges.'],
};

const parameters = {
  kobor: ['100 szegmens egységei',1],
  acelbor: ['100 szegmens egységei',1],
  granitokol: ['Ráfordított Ep',1,50],
  hullocsillag: ['Hullócsillagok száma',1],
  femtaszitas: ['Felület (m²)',1],
  magnesvarazs: ['Ráfordított Ep',10,100],
  homokvihar: ['Ráfordított Ep',20,60],
  lavabomba: ['Bombák száma',1],
  'termekenyseg-termeketlenseg': ['Száz négyzetméteres egységek',1],
  falerosites: ['Javítandó felület (m²)',1],
};

export const formulas = Object.entries(details).map(([key,[effect,conditions]], index) => {
  const spell = spells.find(item => item.id === `official:${key}` && item.codex === 'Gránit');
  return { ...spell, key, effect, conditions, parameter: parameters[key], art: index + 1,
    ...(key === 'femtaszitas' && { difficulty:5, ep:{kind:'variable',label:'10 Ep/m² vagy 30 Ep/emberméretű lény'} }) };
});
