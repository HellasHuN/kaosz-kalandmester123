const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const [base] = require("../public/test-characters.json");
const academic = base.skills;
const sacred = { "Elhivatottság*": 3 };
const free = { "Mágiahasználat (szabad)": 3 };
const cases = [
  [{}, ["practical"]], [sacred, ["sacred"]], [academic, ["academic"]],
  [free, ["free"]], [{ ...academic, ...sacred, ...free }, ["academic", "sacred", "free"]],
];
async function verify(browser, width, skills, paths) {
  let page = await browser.newPage({ viewport: { width, height: 900 } });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const character = { ...base, skills, religion: "Yvorl", equipment: { items: { "teszt-mondoka-official:langovo": 1 } },
    magic: { ...base.magic, sacredCodices: ["Skarlát"], acquisitions: [
      ...base.magic.acquisitions, { spellId: "official:feregirto", form: "practical" }] } };
  await page.goto(process.env.PREVIEW_URL || "http://localhost:4199");
  await page.evaluate(value => localStorage.setItem("kaosz-karakterek", JSON.stringify([value])), character);
  await page.reload();
  const click = name => page.getByRole("button", { name, exact: true }).click();
  if (width === 390 && paths.length === 1 && paths[0] === "free") {
    await click("Kalandmester");
    await click("Karakterlap megnyitása");
    await click("Mágia");
    await click("Szerkesztés");
    await page.getByLabel("Hatás neve").fill("Próbahatás");
    await page.getByLabel("Hatás leírása").fill("KM által ellenőrzött minta");
    await page.getByLabel("Végleges nehézség").fill("2");
    await page.getByLabel("Végleges Ep-igény").fill("3");
    await click("Szabadmágikus hatás hozzáadása");
    await page.reload();
    await page.getByText("Próbahatás", { exact: true }).waitFor();
    assert.ok((await page.locator(".mw-settings").allTextContents()).some(text => text.includes("Esszenciafelszabadítás keretét")));
    const saved = await page.evaluate(() => localStorage.getItem("kaosz-karakterek"));
    assert.deepEqual(errors, []);
    await page.close();
    page = await browser.newPage({ viewport: { width, height: 900 } });
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(process.env.PREVIEW_URL || "http://localhost:4199");
    await page.evaluate(value => localStorage.setItem("kaosz-karakterek", value), saved);
    await page.reload();
  }
  await click("Betöltés");
  await click("Mágia");
  const selector = page.getByLabel(/^Mágiaút/);
  assert.equal(await selector.inputValue(), paths[0]);
  assert.deepEqual(await selector.locator("option").evaluateAll(nodes => nodes.map(node => node.value)), paths);
  for (const path of paths) {
    await selector.selectOption(path);
    const fits = await selector.evaluate(node => {
      const style = getComputedStyle(node);
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.font = style.font;
      const box = node.getBoundingClientRect();
      return box.right <= innerWidth && box.left >= 0 && box.width > ctx.measureText(node.selectedOptions[0].text).width + 20;
    });
    assert.ok(fits, width + " " + path);
    if (path === "practical") {
      assert.equal(await page.locator(".mw-row").count(), 2);
      assert.equal(await page.getByRole("navigation", { name: "Kódexek" }).count(), 0);
    }
    if (path === "sacred") {
      assert.ok(await page.locator(".mw-row").count() > 0);
      assert.ok((await page.locator(".mw-row small").allTextContents()).every(text => text.startsWith("Skarlát")));
    }
    if (path === "academic") {
      await click("Alabástrom");
      assert.deepEqual(await page.getByLabel("Mágiaforma").locator("option").evaluateAll(nodes => nodes.map(node => node.value)), paths);
      await click("Összesített kódex");
    }
  }
  await page.reload();
  assert.equal(await selector.inputValue(), paths[0]);
  assert.deepEqual(errors, []);
  await page.close();
}
async function verifyCreation(browser) {
  const page = await browser.newPage();
  await page.goto(process.env.PREVIEW_URL || "http://localhost:4199");
  const click = name => page.getByRole("button", { name, exact: true }).click();
  await click("Új karakter létrehozása");
  await page.getByLabel("Faj", { exact: true }).selectOption("Ember");
  await page.getByLabel("Nem", { exact: true }).selectOption("Nő");
  await page.getByLabel("Életkor", { exact: true }).fill("30");
  await click("Jóváhagyás és tovább");
  await page.getByLabel("Karakter neve").fill("Istenségválasztó próba");
  await click("Jártasságok");
  await click("+ Új jártasság");
  const selector = page.locator(".creation-devotion .religion-select");
  assert.deepEqual(await selector.locator("optgroup").evaluateAll(groups => groups.map(group => group.label)),
    ["A Káosz istenei", "Az Egyensúly istenei", "A Rend istenei"]);
  await selector.selectOption("Yvorl");
  await click("Mágia");
  assert.equal(await page.getByLabel(/^Mágiaút/).inputValue(), "practical");
  await click("KARAKTER MENTÉSE");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("kaosz-karakterek")));
  assert.ok(saved.some(character => character.religion === "Yvorl" && character.magic.patron === "Yvorl"));
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    await verifyCreation(browser);
    for (const width of [320, 390, 1440]) {
      for (const [skills, paths] of cases) await verify(browser, width, skills, paths);
      console.log("5 játékos karakterlap rendben", width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
