import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formulas } from '../src/fekete-kodex/catalog.js';
import { quote, targetNumber } from '../src/fekete-kodex/rules.js';

test('all 86 formulas have matching book descriptions and unique identifiers', () => {
  assert.equal(formulas.length, 86);
  assert.equal(new Set(formulas.map(spell => spell.id)).size, 86);
  assert.ok(formulas.every(spell => spell.description.length > 30));
});

test('the soul-binding table couples difficulty, essence, physique and duration', () => {
  const spell = formulas.find(item => item.id.endsWith(':lelek-megkotese'));
  const result = quote(spell, { level: 8 }, {});
  assert.deepEqual([result.ep, result.fp, result.difficulty, result.duration], [80, 80, 8, '100 év']);
});

test('the Emerald Table uses academic magic or devotion as appropriate', () => {
  assert.notEqual(targetNumber(2, 2), targetNumber(8, 2));
});

import { castBlock, freshCharacter, parameterDefaults, parameterFields, settle } from '../src/fekete-kodex/rules.js';
import { slug } from '../src/fekete-kodex/catalog.js';

const attempt = {
  id: 'attempt-1', mode: 'manual', roll: '02', embeddedRoll: '02', external: 0, options: '{}',
};

for (const spell of formulas) {
  test(`Fekete kódex: ${spell.name} · catalog, parameters and settlement`, () => {
    const character = freshCharacter();
    if (spell.evilPrayer) character.path = 'sacred';
    const values = parameterDefaults(spell);
    const cost = quote(spell, values, character);
    assert.ok(spell.description.length > 30 && spell.page >= 213 && spell.page <= 228);
    assert.ok(Number.isInteger(cost.ep) && cost.ep >= 0);
    assert.ok(Number.isInteger(cost.difficulty));
    assert.ok(Number.isInteger(cost.fp) || Number.isInteger(cost.fp.count));
    for (const field of parameterFields(spell)) {
      const variant = field.options?.at(-1)[0] ?? Math.min(field.max ?? field.min + 1, field.min + 1);
      assert.doesNotThrow(() => quote(spell, { ...values, [field.key]: variant }, character));
    }
    const result = settle(character, spell, cost, attempt, () => 0);
    assert.equal(result.ep, character.ep - cost.ep);
    const [entry] = result.log;
    assert.equal(entry.key, slug(spell));
    assert.equal(entry.ep, cost.ep);
    assert.equal(result.fp, entry.success && slug(spell) === 'demonkapu' ? 0 : character.fp - entry.ownFp);
    assert.equal(settle(result, spell, cost, attempt), null);
    const withKm = { ...character, km: true };
    const accepted = settle(withKm, spell, cost, { ...attempt, mode: 'none', decision: 'success' }, () => 0);
    const rejected = settle(withKm, spell, cost, { ...attempt, mode: 'none', decision: 'failure' }, () => 0);
    assert.equal(accepted.log[0].success, true);
    assert.equal(rejected.log[0].success, false);
    assert.equal(rejected.fp, character.fp);
    assert.equal(rejected.ep, character.ep - cost.ep);
  });
}

test('critical failure loses Ep, schedules Fate and does not charge formula Fp', () => {
  const spell = formulas[0];
  const character = freshCharacter();
  const result = settle(character, spell, quote(spell, {}, character), { ...attempt, roll: '00' });
  assert.equal(result.log[0].critical, 'Fatális rontás');
  assert.equal(result.log[0].pending, true);
  assert.equal(result.log[0].success, false);
  assert.equal(result.fp, character.fp);
  assert.equal(result.ep, character.ep - 10);
});

test('external Fp requires contact and cannot pay a self-only formula', () => {
  const character = freshCharacter();
  const spell = formulas[0];
  assert.throws(() => settle(character, spell, quote(spell, {}, character), { ...attempt, external: 5 }), /forrását/);
  const result = settle(character, spell, quote(spell, {}, character), { ...attempt, external: 5, contact: true });
  assert.equal(result.fp, character.fp - 5);
  const blood = formulas.find(item => slug(item) === 'verszikkasztas');
  assert.match(castBlock(character, blood, quote(blood, {}, character), 1), /forrásra kötött/);
});

test('sacred request is consumed per attempt and devotion gives the target number', () => {
  const spell = formulas[0];
  const character = { ...freshCharacter(), path: 'sacred', devotion: 2 };
  const cost = quote(spell, {}, character);
  assert.throws(() => settle(character, spell, cost, attempt), /imában/);
  character.prepared.push({ key: slug(spell), ep: cost.ep, options: '{}' });
  const result = settle(character, spell, cost, attempt);
  assert.equal(result.log[0].target, 85);
  assert.deepEqual(result.prepared, []);
});

test('manual decisions require KM and insufficient resources block settlement', () => {
  const spell = formulas[0];
  const character = freshCharacter();
  const cost = quote(spell, {}, character);
  assert.throws(() => settle(character, spell, cost, { ...attempt, mode: 'none' }), /KM-jogosultság/);
  assert.match(castBlock({ ...character, ep: 9 }, spell, cost), /aktív Ep/);
  assert.match(castBlock({ ...character, fp: 9 }, spell, cost), /saját Fp/);
  const result = settle({ ...character, km: true }, spell, cost, { ...attempt, mode: 'none', decision: 'success' });
  assert.equal(result.log[0].success, true);
  assert.equal(result.log[0].roll, null);
});

test('Rontó szem adds the selected curse and resolves its independent roll', () => {
  const spell = formulas.find(item => slug(item) === 'ronto-szem');
  const character = freshCharacter();
  const cost = quote(spell, { curse: 'verfertezes', inner: { level: 7 } }, character);
  assert.deepEqual([cost.ep, cost.fp, cost.embedded.difficulty], [95, 40, 7]);
  const result = settle(character, spell, cost, { ...attempt, embeddedRoll: '99' });
  assert.equal(result.log[0].target, 97);
  assert.equal(result.log[0].embeddedTarget, 97);
  assert.equal(result.log[0].success, false);
});

test('a stopped casting loses invested essence without creating the formula', () => {
  const character = freshCharacter();
  const spell = formulas[0];
  const result = settle(character, spell, quote(spell, {}, character), { ...attempt, mode: 'interrupt' });
  assert.equal(result.log[0].interrupted, true);
  assert.equal(result.ep, character.ep - 10);
  assert.equal(result.fp, character.fp);
});

test('ritual and KM disruption modify the Emerald Table target', () => {
  const character = { ...freshCharacter(), academicLevel: 2, km: true };
  const spell = formulas[0];
  const cost = quote(spell, {}, character);
  assert.equal(settle(character, spell, cost, { ...attempt, ritual: 10, disruption: 3 }).log[0].target, 92);
  assert.throws(() => settle({ ...character, km: false }, spell, cost, { ...attempt, disruption: 3 }), /célszámmódosítás/);
});

test('sacred casting rejects overflow and academic overflow is booked once', () => {
  const spell = formulas.find(item => slug(item) === 'demonidezes');
  const character = { ...freshCharacter(), release: 4 };
  const cost = quote(spell, {}, character);
  assert.match(castBlock({ ...character, path: 'sacred' }, spell, cost), /felszabadítható/);
  assert.throws(() => settle(character, spell, cost, attempt), /túlcsordulás/);
  const result = settle(character, spell, cost, { ...attempt, overflow: true });
  assert.equal(result.log[0].overflowFp, 160);
  assert.equal(result.fp, 0);
  assert.equal(settle(result, spell, cost, { ...attempt, overflow: true }), null);
});

test('a permanent cost reduces the current and maximum physique exactly once', () => {
  const character = freshCharacter();
  const spell = formulas.find(item => slug(item) === 'gonoszsag-ereje');
  const result = settle(character, spell, quote(spell, {}, character), attempt);
  assert.deepEqual([result.fp, result.maxFp], [215, 215]);
});

test('every official formula has its own distinct illustration', async () => {
  const { readFile } = await import('node:fs/promises');
  const { createHash } = await import('node:crypto');
  const fingerprints = await Promise.all(formulas.map(async spell => {
    const artwork = await readFile(new URL(`../src/fekete-kodex/art/${slug(spell)}.webp`, import.meta.url));
    assert.equal(artwork.toString('ascii', 8, 12), 'WEBP');
    return createHash('sha256').update(artwork).digest('hex');
  }));
  assert.equal(new Set(fingerprints).size, formulas.length);
});
