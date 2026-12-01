import { readProfile } from "./characterProfile.js";
import { ageStage } from "./karakterFoeertekek.js";
import { subraces } from "./fajiSzabalyok.js";
import { ancestryValidation, creationGenderOptions, fixedParentRace } from "./szarmazas.js";

export function openingError({ race, subrace, gender, age, ancestry, ageLimits }) {
  if (!race) return "Válassz fajt.";
  if (subraces[race] && !subraces[race].includes(subrace)) return "Válassz alfajt.";
  const genders = creationGenderOptions(race);
  if (genders.length && !genders.includes(gender)) return "Válaszd ki a karakter nemét.";
  if (fixedParentRace[race] || race === "Szürkemanó") {
    const [first, second] = ancestry.parents;
    if ((fixedParentRace[race] || first?.race || second?.race) && (!first?.race || !second?.race)) {
      return "Válaszd ki mindkét szülő faját.";
    }
    const lineage = ancestryValidation(ancestry);
    if (lineage.error) return lineage.error;
    if (lineage.magical && !ancestry.magicApproved) return "A mágikus eredetet a Mesélőnek jóvá kell hagynia.";
  }
  const stage = ageStage(age, ageLimits);
  if (!stage || stage === "extrém") return "Válassz a faj megengedett életkorai közül.";
  return "";
}

export function characterProfession(character) {
  return readProfile(character).profession;
}

function searchable(value) {
  return String(value ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("hu");
}

export function matchesCharacter(character, query) {
  const haystack = [character.name, character.race, character.subrace, character.age,
    characterProfession(character)].map(searchable).join(" ");
  return searchable(query).trim().split(/\s+/).every((word) => haystack.includes(word));
}
