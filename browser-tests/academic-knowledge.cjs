const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const [base] = require("../public/test-characters.json");
const url = process.env.PREVIEW_URL || "http://localhost:4199";
const mage = { ...base, skills: { Mágiaelmélet: 3, "Mágiahasználat (akadémikus)": 3 }, magic: { activeEp: 30 } };

async function open(browser, creation, width, record = mage, gm = false) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  page.setDefaultTimeout(9000);
  const click = name => page.getByRole("button", { name, exact: true }).click();
  await page.goto(url);
  await page.evaluate(c => localStorage.setItem("kaosz-karakterek", JSON.stringify([c])),
    { ...record, playStatus: creation ? "draft" : "playing" });
  await page.reload();
  if (gm) {
    await click("Kalandmester");
    await click("Karakterlap megnyitása");
  } else await click(creation ? "Szerkesztés" : "Betöltés");
  await click("Mágia");
  return page;
}

async function findKnown(page, name) {
  await page.getByRole("button", { name: "Ismert ★" }).click();
  await page.getByLabel("Varázslat keresése").fill(name);
  return page.locator(".mw-row").filter({ has: page.getByText(name, { exact: false }) });
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    for (const width of [320, 390, 1440]) {
      for (const creation of [true, false]) {
        const page = await open(browser, creation, width);
        assert.equal(await (await findKnown(page, "Mágiadetekció")).count(), 1);
        assert.equal(await (await findKnown(page, "Fejlesztett mágiadetekció")).count(), 0);
        assert.equal(await page.getByRole("region", { name: "Akadémikus kizárások" }).count(), 0);
        await page.close();
      }
    }
    const gm = await open(browser, false, 390, mage, true);
    await gm.getByRole("button", { name: "Szerkesztés", exact: true }).click();
    await gm.getByText("KM-beállítások", { exact: true }).click();
    const section = gm.getByRole("region", { name: "Akadémikus kizárások" });
    await section.getByLabel("Kizárás típusa").selectOption("codex");
    await section.getByLabel("Kizárandó tétel").selectOption("Kódexfüggetlen");
    await section.getByRole("button", { name: "Kizárás", exact: true }).click();
    await section.getByRole("button", { name: "Kódexfüggetlen kizárásának feloldása" }).waitFor();
    const saved = await gm.evaluate(() => JSON.parse(localStorage.getItem("kaosz-karakterek"))[0]);
    assert.deepEqual(saved.magic.academicDeniedCodices, ["Kódexfüggetlen"]);
    const player = await open(browser, false, 390, saved);
    assert.equal(await (await findKnown(player, "Mágiadetekció")).count(), 0);
    await section.getByRole("button", { name: "Kódexfüggetlen kizárásának feloldása" }).click();
    await section.getByLabel("Kizárás típusa").selectOption("spell");
    await section.getByLabel("Kizárandó tétel").selectOption("official:magiadetekcio");
    await section.getByRole("button", { name: "Kizárás", exact: true }).click();
    await section.getByRole("button", { name: "Mágiadetekció kizárásának feloldása" }).waitFor();
    console.log("Academic 3/3: creation and player at 320/390/1440 px, saved GM codex exclusion, release and spell exclusion passed.");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
