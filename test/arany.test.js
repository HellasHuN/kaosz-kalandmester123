import assert from "node:assert/strict";
import test from "node:test";
import { catalog, quote, initialState, transition, resolve, restore } from "../src/arany/rules.js";

const costs = { tundertuz: 6, lathatatlansag: 10, "lathatatlansag-erzekelese": 20, illatorgia: 5,
  "langolo-runa": 10, buzfal: 5, fenytores: 18, "illuzio-erzekelese": 25, "orzo-rem": 30, arnyektolvaj: 40 };

for (const [id, cost] of Object.entries(costs)) {
  test(`${id}: hivatalos adatlap, alapár és létrehozás`, () => {
    const spell = catalog.find(item => item.key === id);
    assert.equal(quote(spell, {}, 10).ep, cost);
    const state = transition(initialState, { type: "cast", id, params: {}, roll: 10, token: id });
    assert.equal(state.result.loss, cost);
    assert.equal(state.result.outcome, "success");
    assert.equal(restore(JSON.stringify(state)).log.length, 1);
  });
}

test("változatok és paraméterkorlátok", () => {
  const get = key => catalog.find(spell => spell.key === key);
  assert.equal(quote(get("tundertuz"), { count: 3 }, 10).ep, 18);
  assert.equal(quote(get("tundertuz"), { count: 4 }, 10), null);
  assert.equal(quote(get("lathatatlansag-erzekelese"), { variant: "double" }, 10).difficulty, 6);
  assert.equal(quote(get("illuzio-erzekelese"), { variant: "wide" }, 10).ep, 50);
  assert.equal(quote(get("orzo-rem"), { area: 201 }, 10), null);
  assert.equal(quote(get("arnyektolvaj"), { days: 4 }, 10), null);
});

test("a kikérés lefoglalja az Ep-t, a próba egyszer számolja el", () => {
  const action = { id: "fenytores", form: "sacred", params: {}, token: "once", roll: 100 };
  const requested = transition(initialState, { ...action, type: "request" });
  assert.equal(requested.active, initialState.active);
  assert.equal(requested.requests.fenytores.cost.ep, 18);
  const cast = transition(requested, { ...action, type: "cast" });
  assert.equal(cast.active, initialState.active - 18);
  assert.equal(cast.requests.fenytores, undefined);
  assert.equal(cast.result.outcome, "critical-failure");
  assert.equal(transition(cast, { ...action, type: "cast" }).active, cast.active);
});

test("a megszakítás, dobás nélküli KM-döntés és az ellenállás külön kezelése", () => {
  const action = { type: "cast", id: "illatorgia", token: "next", params: {}, outcome: "success" };
  assert.equal(transition({ ...initialState, km: false }, action).log.length, 0);
  assert.equal(transition(initialState, { ...action, outcome: "interrupted" }).result.loss, 5);
  assert.equal(transition({ ...initialState, active: 1 }, action).log.length, 0);
  assert.equal(resolve(95, 1), "critical-success");
  assert.equal(resolve(1, 1), "success");
});

test("méretezés, tartamok és fix hatások a könyvi értékekkel", () => {
  const q = (key, params, level = 10) => quote(catalog.find(spell => spell.key === key), params, level);
  assert.equal(q("tundertuz", { count: 0 }, 4).duration, "200 szegmens");
  assert.equal(q("lathatatlansag", { minutes: 3 }).ep, 30);
  assert.equal(q("illatorgia", { count: 4, mode: "alter" }).ep, 20);
  assert.equal(q("langolo-runa", { height: 3, count: 6 }).ep, 30);
  assert.equal(q("buzfal", { volume: 5 }).ep, 25);
  assert.equal(q("fenytores", {}).ep, 18);
  assert.equal(q("illuzio-erzekelese", { variant: "long" }).ep, 50);
  assert.equal(q("orzo-rem", { hours: 3, mode: "person" }).duration, "3 óra");
  assert.equal(q("arnyektolvaj", { days: 3, delay: 10 }).ep, 120);
});

test("a KM külön rögzíti az illúzió létrejöttét és az alany reakcióját", () => {
  for (const [id, response] of [["fenytores", "recognized"], ["illatorgia", "resisted"]]) {
    const state = transition(initialState, { type: "cast", id, token: id, roll: 1 });
    const adjudicated = transition(state, { type: "adjudicate", token: id, response, note: "Helyzeti próba" });
    assert.equal(adjudicated.result.outcome, "critical-success");
    assert.equal(adjudicated.result.pending, false);
    assert.equal(adjudicated.result.response, response);
    assert.equal(adjudicated.active, state.active);
  }
});

test("jogosultság, foglalás, újranyitás és duplikált próba", () => {
  const action = { type: "cast", id: "tundertuz", token: "same", roll: 10 };
  assert.equal(transition({ ...initialState, learned: [] }, action).log.length, 0);
  assert.equal(transition(transition(initialState, { type: "permission", value: false }), action).log.length, 0);
  const request = transition(initialState, { type: "request", id: "arnyektolvaj", form: "sacred", params: { days: 3 } });
  assert.equal(request.requests.arnyektolvaj.cost.ep, 120);
  assert.equal(transition(restore(JSON.stringify(request)), { type: "request", id: "arnyektolvaj", form: "sacred" }).requests.arnyektolvaj.cost.ep, 120);
  const cast = transition(initialState, action);
  assert.strictEqual(transition(restore(JSON.stringify(cast)), action).log.length, 1);
});

test("az elsajátítás egymást követő sikereket igényel, a rontás visszahatással jár", () => {
  const id = "tundertuz";
  const action = { type: "cast", id, roll: 10 };
  const start = { ...initialState, arcaneRank: 6, learned: [] };
  const configured = transition(start, { type: "study", id, required: 2, modifier: 1 });
  const first = transition(configured, { ...action, token: "learn-1" });
  assert.equal(first.study[id].streak, 1);
  const failed = transition(first, { ...action, roll: 99, token: "learn-2" });
  assert.equal(failed.study[id].streak, 0);
  assert.match(failed.result.consequence, /visszahatás/);
  const third = transition(failed, { ...action, token: "learn-3" });
  const learned = transition(third, { ...action, token: "learn-4" });
  assert.ok(learned.learned.includes(id));
  assert.equal(learned.study[id], undefined);
});

test("a KM kritikus sikernél legfeljebb egyszer írhat jóvá Ep-t", () => {
  const cast = transition(initialState, { type: "cast", id: "buzfal", roll: 1, token: "critical" });
  const action = { type: "adjudicate", token: "critical", note: "Az Ep visszatér.", refund: true };
  const reviewed = transition(cast, action);
  assert.equal(reviewed.active, initialState.active);
  assert.equal(reviewed.result.refund, 5);
  assert.equal(transition(reviewed, action).active, reviewed.active);
});
