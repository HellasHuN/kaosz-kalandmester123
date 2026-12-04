import { academicTheoryRank } from "../teszt/academic.js";

// The leading rank is the base for entries with parenthesized variants or a rank range.
// Unpriced and ambiguous entries need adjudication, so they are not ready-made patterns.
export function basePatternDifficulty(spell) {
  if (Number.isInteger(spell.difficulty)) return spell.difficulty;
  const variant = /^(\d+)\s*(?:\(|[-–]\s*\d+)/u.exec(spell.difficulty ?? "");
  return variant ? Number(variant[1]) : null;
}

export function theoryAllowsPattern(character, spell) {
  const rank = academicTheoryRank(character.skills);
  const difficulty = basePatternDifficulty(spell);
  return rank > 0 && difficulty != null && difficulty <= rank;
}
