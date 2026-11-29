import test from 'node:test';
import assert from 'node:assert/strict';
import { formulas, calculate, resolveRoll, fixture, createState, applyCast, prepare, adjudicate, resources } from '../src/granit/rules.js';

const prices = {
  foldkozpont: [10,10], kobor:[10,30], acelbor:[20,60], agyagallatok:[25,50],
  'nyomtalan-labak':[20,20], granitokol:[1,3], hullocsillag:[40,120],
  femtaszitas:[30,30], magnesvarazs:[10,12], homokvihar:[20,22], meteoralak:[88,88],
  lavabomba:[30,90], 'termekenyseg-termeketlenseg':[40,60], falerosites:[25,45], 'ostest-fold':[80,80],
};
for (const spell of formulas) {
  test(spell.name + ' paraméterei és akadémikus/szakrális elszámolása', () => {
    const [base, adjusted] = prices[spell.key];
    assert.equal(calculate(spell, {}, 10).ep, base);
    const params = { quantity: ['magnesvarazs','homokvihar'].includes(spell.key) ? base + 2 : 3,
      extended:true, recipient: spell.key === 'termekenyseg-termeketlenseg' ? 'area' : 'object' };
    assert.equal(calculate(spell, params, 10).ep, adjusted);
    const initial = createState();
    initial.known = formulas.map(item => item.id);
    const attempt = { id:'test', spell, params, form:'academic', mode:'manual', roll:2, confirmed:true };
    const next = applyCast(initial, attempt);
    assert.equal(next.log[0].ep, adjusted);
    assert.equal(next.activeEp, initial.activeEp - adjusted);
    assert.equal(applyCast(next, attempt), next);
    const sacred = { ...attempt, form:'sacred' };
    const reserved = prepare(initial, sacred);
    assert.equal(applyCast(reserved, sacred).reserved.length, 0);
  });
}
test('kritikus eredmények és visszahatás', () => {
  assert.equal(resolveRoll(1,1),'success');
  assert.equal(resolveRoll(1,2),'critical-success');
  assert.equal(resolveRoll(100,99),'critical-failure');
  assert.equal(resolveRoll(75,45),'backlash');
});
test('érvénytelen, ismeretlen és elégtelen Ep-jű varázslások blokkolása', () => {
  const spell = formulas.find(item => item.key === 'granitokol');
  const state = createState();
  const attempt = { id:'test',spell,form:'academic',mode:'manual',roll:2,confirmed:true };
  assert.equal(calculate(spell,{quantity:51},10).ep,null);
  assert.equal(applyCast({...state,known:[]},attempt).log.length,0);
  assert.equal(applyCast({...state,activeEp:0},attempt).log.length,0);
  assert.equal(applyCast(state,{...attempt,mode:'adjudicate'}),state);
  const pending = applyCast(state,{...attempt,mode:'adjudicate',gm:true});
  assert.equal(pending.activeEp,state.activeEp);
  const decided = adjudicate(pending,'test',{ outcome:'success',note:'KM-jóváhagyás',gm:true });
  assert.equal(decided.activeEp,state.activeEp - 1);
  assert.equal(adjudicate(decided,'test',{outcome:'success',note:'ismétlés',gm:true}),decided);
  assert.equal(fixture.stats.length,5);
});
test('függő KM-ügy feloldása után az Ep csak egyszer foglalt', () => {
  const spell = formulas[0];
  const state = createState();
  const pending = applyCast(state,{id:'pending',spell,form:'academic',mode:'adjudicate',gm:true,confirmed:true});
  assert.equal(resources(pending).free,110);
  const resolved = adjudicate(pending,'pending',{outcome:'success',note:'Jóváhagyva',gm:true});
  assert.equal(resources(resolved).free,110);
});
test('Fémtaszítás célváltozatai és Homokvihar környezeti korlátozása', () => {
  const metal = formulas.find(s=>s.key==='femtaszitas');
  const sand = formulas.find(s=>s.key==='homokvihar');
  assert.equal(calculate(metal,{recipient:'object',quantity:4},10).ep,40);
  assert.equal(calculate(metal,{recipient:'other'},10).ep,null);
  assert.equal(calculate(metal,{recipient:'other',approvedEp:41},10).ep,41);
  assert.equal(calculate(sand,{terrain:'water'},10).ep,null);
  assert.match(calculate(sand,{terrain:'desert'},10).detail,/Kétszeres/);
});
