import test from 'node:test';
import assert from 'node:assert/strict';
import { silverSpells, quote, start, fresh, resolve } from '../src/ezust/rules.js';

const costs = [55,30,20,20,2,1,10,15,15,30,10,100,1,35];
silverSpells.forEach((spell, index) => test(spell.name, () => {
  const params = Object.fromEntries(spell.fields.map(f => [f.key, f.initial]));
  assert.equal(quote(spell, params, 'academic').ep, costs[index]);
  const state = fresh();
  const result = start(state, { spell, params, form: 'academic', roll: 2, confirmed: true, id: spell.id });
  assert.equal(result.ep, state.ep - costs[index]);
  assert.equal(result.log.at(-1).outcome, 'success');
  assert.equal(start(result, { spell, params, form: 'academic', roll: 2, confirmed: true, id: spell.id }), result);
}));
test('A fatális kudarc függő KM-eset, egyszeri költséggel', () => {
  const spell = silverSpells[0];
  const state = start(fresh(), {spell, params: {distance: 1, height: 1, width: 0.5}, form: 'academic', roll: 100, id: 'fatal', confirmed:true});
  assert.equal(state.log[0].outcome, 'critical-failure');
  assert.equal(state.ep, fresh().ep - 55);
  assert.equal(resolve(state, 'fatal', 'Semleges zóna: visszahatás és kiégés.', false), state);
  const result = resolve(state, 'fatal', 'Semleges zóna: visszahatás és kiégés.', true);
  assert.equal(result.ep, state.ep);
  assert.equal(result.log[0].pending, false);
});

test('A formulák saját határértékei és változó nehézsége', () => {
  const byKey = key => silverSpells.find(spell => spell.key === key);
  const size = byKey('nagyitas');
  assert.deepEqual([quote(size, {target:'Élőlény',ep:90}, 'academic').difficulty, quote(size, {target:'Tárgy',ep:90}, 'academic').difficulty], [8,5]);
  assert.equal(quote(size, {target:'Élőlény',ep:100}, 'academic').ep, null);
  assert.equal(quote(size, {target:'Élőlény',ep:15}, 'academic').ep, null);
  const meal = byKey('etel-ital-teremtese');
  assert.equal(quote(meal, {units:5, mind:'Sikeres'}, 'academic').ep, 100);
  assert.equal(quote(meal, {units:6, mind:'Sikeres'}, 'academic').ep, null);
  const wall = byKey('uvegfal');
  assert.equal(quote(wall, {units:250, thickness:50, fragile:'Ellenáll'}, 'academic').ep, 250);
  assert.equal(quote(wall, {units:251, thickness:50, fragile:'Ellenáll'}, 'academic').ep, null);
  const portal = byKey('a-messzeseg-kapui');
  assert.equal(quote(portal, {distance:10, height:10, width:5}, 'academic').ep, 55);
  assert.equal(quote(portal, {distance:11, height:10, width:5}, 'academic').ep, null);
});

test('KM-jogosultság, elégtelen Ep és módosított aktiválás', async () => {
  const { defaults } = await import('../src/ezust/rules.js');
  const spell = silverSpells.find(s => s.key === 'kesleltetes');
  const params = defaults(spell);
  const state = fresh();
  const context = {spell,params,form:'academic',confirmed:true,id:'chain',decision:'success'};
  assert.equal(start(state, context), state);
  const empty = {...state, ep:0};
  assert.equal(start(empty,{...context,km:true}),empty);
  const first = start(state,{...context,km:true});
  const wrong = silverSpells[0];
  assert.equal(start(first,{...context,spell:wrong,params:defaults(wrong),id:'wrong',roll:2}), first);
  const levitate = silverSpells.find(s => s.key === 'levitalas');
  const result = start(first,{...context,spell:levitate,params:defaults(levitate),id:'linked',roll:2});
  assert.equal(result.ep, state.ep-16);
  assert.equal(result.log.at(-1).delayedBy,50);
  assert.equal(result.chain,null);
});

test('Szakrális foglalás, sikertelen próba és kikérés elfogyása', async () => {
  const { acquire, defaults, resources } = await import('../src/ezust/rules.js');
  const spell = silverSpells[0];
  const params = defaults(spell);
  const state = fresh();
  const reserved = acquire(state,spell,params,'sacred',true);
  assert.equal(state.ep,reserved.ep);
  assert.equal(resources(reserved).free,state.ep-55);
  const context = {spell,params,form:'sacred',roll:100,confirmed:true,id:'sacred'};
  const used = start(reserved,context);
  assert.equal(used.ep,state.ep-55);
  assert.deepEqual(used.prayers,{});
  assert.equal(start(used,{...context,id:'second'}),used);
});
