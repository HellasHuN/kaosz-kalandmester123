import { byId } from './catalog.js';
import { freshCharacter } from './rules.js';

const key = 'kaosz.fekete-kodex.v1';

export function validateSave(value) {
  const defaults = freshCharacter();
  if (!value || !Number.isSafeInteger(value.ep) || !Number.isSafeInteger(value.fp) ||
      !Number.isSafeInteger(value.maxEp) || !Number.isSafeInteger(value.maxFp) ||
      value.ep < 0 || value.ep > value.maxEp || value.fp < 0 || value.fp > value.maxFp ||
      !['academic', 'sacred'].includes(value.path) || !Array.isArray(value.log) ||
      !Array.isArray(value.known) || !Array.isArray(value.prepared)) throw new Error('A mentés formátuma hibás.');
  const bounded = name => Number.isInteger(value[name]) && value[name] >= 0 && value[name] <= 10;
  if (!['academicLevel', 'devotion', 'release', 'diabolika'].every(bounded) ||
      !value.known.every(id => byId.has(id)) ||
      !value.log.every(entry => entry && typeof entry.id === 'string' && byId.has(entry.key)) ||
      !value.prepared.every(entry => entry && byId.has(entry.key) && Number.isSafeInteger(entry.ep) && entry.ep >= 0 && typeof entry.options === 'string')) {
    throw new Error('A mentés adatai érvénytelenek.');
  }
  return { ...defaults, ...value, km: false };
}

export function loadCharacter() {
  try {
    const value = localStorage.getItem(key);
    return value ? validateSave(JSON.parse(value)) : freshCharacter();
  } catch {
    return freshCharacter();
  }
}

export function saveCharacter(character) {
  localStorage.setItem(key, JSON.stringify(character));
}

export function exportCharacter(character) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(character, null, 2)], { type: 'application/json' }));
  const download = document.createElement('a');
  download.href = url;
  download.download = 'fekete-kodex-mentes.json';
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
