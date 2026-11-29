import test from 'node:test';
import assert from 'node:assert/strict';
import { formulas, quote, percentile, resistance, transact, initial } from '../src/magic/kigyoko/rules.js';

test('a 19 formula alapváltozata és forrásoldala ellenőrizhető', () => {
  assert.equal(formulas.length, 19);
  const expected = [10,25,30,20,35,15,15,15,20,50,15,10,25,30,30,5,20,15,3];
  formulas.forEach((spell, i) => {
    assert.ok(spell.page >= 231 && spell.page <= 235);
    assert.ok(spell.effect.length > 65);
    assert.equal(quote(spell, {}, 8).ep, expected[i], spell.name);
  });
});
const byId = id => formulas.find(spell => spell.id === 'official:' + id);
test('egyedi paraméterek és korlátok', () => {
  assert.equal(quote(byId('parancsvarazs'), {boost:2}, 8).difficulty, 4);
  assert.equal(quote(byId('felelem'), {units:5}, 8).ep, 75);
  assert.equal(quote(byId('felelem'), {units:2,boost:3}, 8), null);
  assert.equal(quote(byId('alom'), {units:3,boost:2,reach:true}, 8).ep, 240);
  assert.equal(quote(byId('orok-feledes'), {units:31}, 8), null);
  assert.equal(quote(byId('alomuzes'), {variant:'magic'}, 8), null);
});
test('létrehozás és ellenállás külön eredmény', () => {
  assert.equal(percentile(1,1), 'success');
  assert.equal(percentile(100,99), 'critical-failure');
  assert.equal(percentile(1,90), 'critical-success');
  assert.equal(resistance(40, 20, 12).remaining, 28);
  assert.equal(resistance(40, 60, 12).remaining, 40);
  assert.equal(resistance(40, 100, 12).remaining, 0);
  assert.equal(resistance(null, 5, 12).outcome, 'pending');
});
test('szakrális ima leköti az Ep-t, kísérlet egyszer von le', () => {
  const state = initial();
  const entry = {id:'id', spellId:byId('hevito-ver').id, ep:10, form:'sacred'};
  const prayed = transact(state, {type:'pray',entry,qualified:true});
  assert.equal(prayed.ep, state.ep);
  assert.equal(prayed.prayers.length, 1);
  const cast = transact(prayed, {type:'cast',entry,qualified:true,result:'failure'});
  assert.equal(cast.ep, state.ep - 10);
  assert.equal(cast.prayers.length, 0);
  assert.equal(transact(cast, {type:'cast',entry,qualified:true,result:'failure'}), cast);
});

test('gyenge pajzs szűri az Erőt, a maradék a KM-hez kerül', () => {
  assert.deepEqual(resistance(2, 2, 8), {outcome:'partial',remaining:0,residualPower:6});
});

test('a tanuláshoz egymást követő sikerek kellenek, a kudarc nulláz', () => {
  const spellId = byId('parancsolo-szem').id;
  let state = {...initial(),learning:{[spellId]:{needed:2,modifier:1,progress:0}}};
  function practice(id,result) {
    state = transact(state,{type:'cast',entry:{id,spellId,ep:10,form:'academic',practice:true},qualified:true,result});
    return state.learning[spellId].progress;
  }
  assert.equal(practice('first','success'),1);
  assert.equal(practice('second','failure'),0);
  assert.equal(practice('third','success'),1);
  assert.equal(practice('fourth','critical-success'),2);
  assert.ok(state.known.includes(spellId));
});

test('költség, idő és hatótáv változatai', () => {
  assert.equal(quote(byId('ellenseg-erzekelese-erzekelhetetlen-ellenseg'),{units:4},8).ep,100);
  assert.equal(quote(byId('ellenseg-erzekelese-erzekelhetetlen-ellenseg'),{units:4},8).duration,'80 szegmens');
  assert.equal(quote(byId('kozos-tudat'),{units:3},8).ep,60);
  assert.equal(quote(byId('almot-hozo-kod'),{units:9},8).ep,90);
  assert.equal(quote(byId('alyak-rozsaszirom-pecsetje'),{units:3,variant:'throw'},8).duration,'75 perc');
  assert.equal(quote(byId('alyak-rozsaszirom-pecsetje'),{units:3,variant:'seal'},8).duration,'3 nap');
  assert.equal(quote(byId('felelemtol-vedo-varazs'),{boost:2},8).power,30);
  assert.equal(quote(byId('alom'),{reach:true},8).range,'30 méter');
  const source = {ep:40,power:30,difficulty:4};
  assert.equal(quote(byId('alomuzes'),{variant:'stasis',source},8).duration,'Ébredés 1 óra alatt');
  assert.equal(quote(byId('alomuzes'),{variant:'stasis',source,units:2},8),null);
  assert.equal(quote(byId('bajolo-szem'),{units:3},8).ep,30);
  assert.equal(quote(byId('mindent-lato-szem'),{units:3},8).ep,25);
  assert.equal(quote(byId('orok-feledes'),{units:30},8).ep,90);
});
