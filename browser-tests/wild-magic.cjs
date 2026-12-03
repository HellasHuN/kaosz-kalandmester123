const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const [base] = require("../public/test-characters.json");
const gift = "Spontán mágia";
const storageKey = "kaosz-karakterek";

async function verify(browser, width, creation, trait, level) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    const character = { ...base, playStatus: creation ? "draft" : "playing",
      skills: { Esszenciakontroll: level }, ...(trait && { [trait]: [gift] }),
      magic: { activeEp: 15, wildEffects: [{ id: "test", name: "Vihar", description: "Próbahatás", ep: 500, difficulty: 3 }] } };
    await page.goto(process.env.PREVIEW_URL || "http://localhost:4199");
    await page.evaluate(([key, data]) => localStorage.setItem(key, JSON.stringify([data])), [storageKey, character]);
    await page.reload();
    const click = name => page.getByRole("button", { name, exact: true }).click();
    await click(creation ? "Szerkesztés" : "Betöltés");
    await click("Mágia");
    const select = page.getByLabel(/^Mágiaút/);
    const eligible = Boolean(trait && level > 0);
    assert.deepEqual(await select.locator("option").evaluateAll(nodes => nodes.map(node => node.value)), [eligible ? "wild" : "practical"]);
    if (eligible) {
      assert.equal(await select.inputValue(), "wild");
      await page.getByText("Vihar", { exact: true }).waitFor();
      await page.getByText(/A hatás meghaladja a Varázserő maximumát/).waitFor();
      const fits = await select.evaluate(node => {
        const box = node.getBoundingClientRect();
        const ctx = document.createElement("canvas").getContext("2d");
        ctx.font = getComputedStyle(node).font;
        return box.left >= 0 && box.right <= innerWidth && box.width > ctx.measureText("Vadmágia").width + 20;
      });
      assert.ok(fits);
      if (creation) {
        await click("Általános");
        await page.getByText("Előnyök és hátrányok szerkesztése", { exact: true }).click();
        await page.getByLabel(gift + " eltávolítása", { exact: true }).click();
        await click("Mágia");
      } else {
        await page.evaluate(key => {
          const saved = JSON.parse(localStorage.getItem(key));
          delete saved[0].skills.Esszenciakontroll;
          localStorage.setItem(key, JSON.stringify(saved));
        }, storageKey);
        await page.reload();
      }
      assert.equal(await select.inputValue(), "practical");
      assert.equal(await page.getByText("Vihar", { exact: true }).count(), 0);
    }
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    for (const width of [320, 390, 1440]) {
      for (const creation of [false, true]) {
        for (const trait of [null, "advantages", "disadvantages"]) {
          for (const level of [0, 2]) await verify(browser, width, creation, trait, level);
        }
      }
      console.log("Vadmágia: karakteralkotás és játékos karakterlap rendben", width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
