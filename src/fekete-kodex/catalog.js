import { spells } from '../varazslatAdatok.js';
import descriptions from './descriptions.json' with { type: 'json' };

export const groups = {
  nekromancia: { name: 'Nekromancia', emblem: '☠', color: '#e1daca' },
  diabolika: { name: 'Diabolika', emblem: '✦', color: '#c19ae9' },
  'rontásmágia': { name: 'Rontásmágia', emblem: '✣', color: '#b0c879' },
  'vérmágia': { name: 'Vérmágia', emblem: '♦', color: '#ee8796' },
  'méregmágia': { name: 'Méregmágia', emblem: '◈', color: '#91b87f' },
};

export const slug = formula => formula.id.split(':')[1];
export const searchText = value => value.toLocaleLowerCase('hu').normalize('NFD').replace(/\p{M}/gu, '');
export const formulas = spells.filter(spell => spell.codex === 'Fekete').map(spell => ({
  ...spell,
  group: Object.keys(groups).find(group => spell.type.includes(group)),
  description: descriptions[spell.id],
})).sort((a, b) => Object.keys(descriptions).indexOf(a.id) - Object.keys(descriptions).indexOf(b.id));

export const byId = new Map(formulas.map(spell => [slug(spell), spell]));
