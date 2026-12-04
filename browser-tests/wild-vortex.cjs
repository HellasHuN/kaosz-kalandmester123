const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const [base] = require("../public/test-characters.json");

async function verify(browser, width) {
  let page = await browser.newPage({ viewport: { width, height: 844 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const key = "kaosz-karakterek";
  const url = process.env.PREVIEW_URL || "http://localhost:4199";
  const button = name => page.getByRole("button", { name, exact: true });
  const read = () => page.evaluate(key => JSON.parse(localStorage.getItem(key))[0], key);
  async function enter(character, gm) {
    await page.goto(url);
    await page.evaluate(([key, character]) => {
      localStorage.clear(); sessionStorage.clear();
      localStorage.setItem(key, JSON.stringify([character]));
    }, [key, character]);
    await page.reload();
    if (gm) {
      await button("Kalandmester").click();
      await button("Karakterlap megnyitása").click();
    } else await button("Betöltés").click();
    await button("Mágia").click();
    if (gm) await button("Szerkesztés").click();
  }
  try {
    await enter({ ...base, skills: { Esszenciakontroll: 3 }, advantages: ["Spontán mágia"],
      magic: { activeEp: 11, wildEffects: [{ id: "old", name: "Korábbi hatás", description: "Köd", ep: 1, difficulty: 1 }] } }, false);
    let vortex = page.locator(".wild-sanctum");
    await vortex.getByText("Saját hatás tervezése", { exact: true }).click();
    await page.getByLabel("Hatás neve", { exact: true }).fill("Légörvény");
    await page.getByLabel("Hatás leírása", { exact: true }).fill("Keskeny széloszlop.");
    await button("KM-bírálat kérése").click();
    await vortex.getByText(/KM-bírálatra vár/).waitFor();
    assert.equal(await button("Hatás jóváhagyása").count(), 0);
    const saved = await read();
    await page.close();
    page = await browser.newPage({ viewport: { width, height: 844 } });
    page.setDefaultTimeout(8000);
    page.on("pageerror", error => errors.push(error.message));
    await enter(saved, true);
    vortex = page.locator(".wild-sanctum");
    await page.getByLabel("Végleges nehézség", { exact: true }).fill("2");
    await page.getByLabel("Végleges Ep-igény", { exact: true }).fill("3");
    await button("Hatás jóváhagyása").click();
    await page.getByLabel("Elbírált hatás", { exact: true }).selectOption({ label: "Légörvény" });
    await page.getByLabel("Irányított próba k100", { exact: true }).fill("00");
    await button("Irányított próba rögzítése").click();
    await page.getByLabel("Visszahatás k100", { exact: true }).fill("50");
    await page.getByLabel("KM által meghatározott következmény").fill("A célpont megsebesül.");
    await button("Visszahatás rögzítése").click();
    await vortex.getByText("Visszahatás", { exact: true }).click();
    await vortex.getByText("A célpont megsebesül.", { exact: true }).waitFor();
    await vortex.getByText("Spontán kitörés", { exact: true }).click();
    await page.getByLabel("Sorspróba eredménye").selectOption("bad");
    await page.getByLabel("Kitörés k100", { exact: true }).fill("80");
    await page.getByLabel("KM által meghatározott kitörés").fill("A KM a helyszín alapján döntött.");
    await button("Kitörés rögzítése").click();
    await page.reload();
    const character = await read();
    assert.equal(character.magic.activeEp, 8);
    assert.equal(character.magic.wildRequests.length, 0);
    assert.equal(character.magic.wildEffects.length, 2);
    assert.equal(character.magic.wildEvents[0].decision, "A célpont megsebesül.");
    assert.equal(character.magic.wildEvents[1].total, 105);
    await vortex.getByText("Örvénynapló", { exact: true }).click();
    await vortex.getByText("A KM a helyszín alapján döntött.", { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log(width, "px · saját hatás, KM-bírálat, próba, visszahatás, kitörés, visszatöltés");
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  try { for (const width of [320, 390, 1440]) await verify(browser, width); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
