import { spells } from "../varazslatAdatok.js";

const details = {
  tundertuz: {
    effect: "A célpont körül színes lángok lobognak egy kis tábortűz fényével. Hőt és sebzést nem okoznak. A fényben álló alany védettségmódosítója −1.",
    conditions: "Legfeljebb három kijelölt személy, 10 méteren belül. Kijelölés nélkül a legközelebbi, hatótávon belüli személy a célpont.",
    response: "Babonás vagy kevésbé értelmes lények megijedhetnek. A könyv Lelkierő-próbát javasol.",
  },
  lathatatlansag: {
    effect: "Az alany és viselt felszerelése 1k3 szegmens alatt elhalványul. A hangok és nyomok továbbra is észlelhetők. Az elejtett tárgy láthatóvá válik, a ruházatba vagy zsákba rejtett tárgy eltűnik. Az alany önmagát sem látja.",
    conditions: "Az alanyt meg kell érinteni. A létrehozó korábban is megszüntetheti a hatást. A visszatérés szintén fokozatos.",
    response: "Közönséges látással a test rejtve marad. Más érzékszervek és külön észlelő formulák felfedhetik a jelenlétet.",
  },
  "lathatatlansag-erzekelese": {
    effect: "A mágiahasználó kékes aurával látja a hatótávon belüli láthatatlan tárgyakat és lényeket.",
    conditions: "A formula saját érzékelésre hat. A leírás megduplázott Ep-nél 20 métert, a hatóidő mező duplázható időt ad meg.",
  },
  illatorgia: {
    effect: "Illatokat hoz létre, alakít át vagy tüntet el mintegy 10 köbméternyi levegőben. A teremtett illatot a légmozgás nem oszlatja el, az átalakított eredeti szag viszont elfújható.",
    conditions: "Csak korábban megtapasztalt illat idézhető fel. Minden külön illat 5 Ep.",
    response: "Teljes szaghiány esetén az elvétett esszenciapajzs-próba után minden szag eltűnik az alany számára. Ez megzavarhatja a szaglásra hagyatkozó lényeket.",
  },
  "langolo-runa": {
    effect: "Lángoló jeleket ír a levegőbe három órára. A könyv szerint 10 Ep jut méterenként, és egy rúna írható minden felhasznált 5 Ep után.",
    conditions: "Rúnánként egy gramm foszfor szükséges. A méret és a rúnaszám ugyanabból az Ep-befektetésből származik.",
    response: "Mágikus Ellenvarázs vagy annál erősebb negáló mágia tüntetheti el.",
  },
  buzfal: {
    effect: "Egybefüggő, szabadon formázható sávban minden érintett a számára legelviselhetetlenebb bűzt érzi. Az intenzitás állandó.",
    conditions: "A térfogat köbméterenként 5 Ep. Szaglószerv nélküli lények átjuthatnak.",
    response: "Elrontott Lelkierő-próbával csak életveszélyben lép beljebb az alany. Érintkezéskor, ha a pajzs nem negál, összeesik, könnyezik és hány, majd 1k4 perc múlva elájul, és 2k6 perc múlva tér magához.",
  },
  fenytores: {
    effect: "A mágiahasználó képmása 50–100 centiméterrel eltolódik. Az első közvetlen fizikai vagy mágikus támadás automatikusan elvéti.",
    conditions: "A támadásig, legfeljebb 300 szegmensig tart. Területi támadás ellen nem véd.",
  },
  "illuzio-erzekelese": {
    effect: "A mágiahasználó maga előtt illúziót fedhet fel egy 5 × 10 méteres sávban. Dupla Ep-vel az egyik méret duplázható.",
    conditions: "Kristálylap szükséges. A vizsgálat azonnali.",
  },
  "orzo-rem": {
    effect: "A rém területet, tárgyat vagy személyt őriz, felismeri a láthatatlant, a rejtőzőt és a leplezett lényt. Ellenséges szándéknál támad. Támadó- és védőszintje a létrehozó mágiahasználati szintje, találatonként 1k10 képzelt Fp-veszteséget okoz.",
    conditions: "Területi őrzésnél szintenként legfeljebb 20 m². A démonbőr csíkjai az őrzött területre, a démonvér a határ fontos pontjaira kerül.",
    response: "Megpillantásakor Lelkierő-próba jár. Legalább 20 pontos rontásnál szintenként 10 szegmens menekülés. A rém a hatóidő előtt akkor tűnik el, ha a létrehozó Fp-jének legalább háromszorosát sebzik rá.",
  },
  arnyektolvaj: {
    effect: "Érintéssel ellopja egy személy vagy tárgy árnyékát. A létrehozó által választott 1–10 perc után eltűnik, majd a hatóidő végén azonnal visszatér.",
    conditions: "Egy, két vagy három nap. A költség naponta 40 Ep.",
  },
};

const real = "Valódi illúzió";
const mental = "Mentális illúzió";

export const catalog = spells.filter(spell => spell.codex === "Arany").map(spell => {
  const key = spell.id.replace(/^official:/u, "");
  const type = spell.type.includes("valódi illúzió") ? real : spell.type.includes("mentális illúzió") ? mental : null;
  return { ...spell, ...details[key], key, illusion: type, theme: type === mental ? "mental" : "amber" };
});

export function defenseText(spell) {
  if (spell.illusion === real) return "A puszta észleléshez nincs esszenciapajzs-próba. Érintés vagy árulkodó környezet felfedheti. 20 pontnál kisebb létrehozási siker esetén a kételkedő Intelligencia-próbát tehet. A felismerés nem oszlatja el a hatást.";
  if (spell.illusion === mental) return "A személyes hatást az esszenciapajzs kivédheti. Sikeres védekezés mellett más alanyokra továbbra is hathat. Az átjutó hatás testi tüneteket vagy képzelt Fp-veszteséget is okozhat.";
  return "A forrás ehhez az érzékelő formulához nem ad illúziótípust.";
}
