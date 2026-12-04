const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const [base] = require("../public/test-characters.json");

async function verify(browser, width, creation) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  page.setDefaultTimeout(6000);
  const click = name => page.getByRole("button", { name, exact: true }).click();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("dialog", dialog => dialog.accept());
  try {
    const character = { ...base, playStatus: creation ? "draft" : "playing",
      skills: { ...base.skills, "Mágiahasználat (szabad)": 3 } };
    await page.goto(process.env.PREVIEW_URL || "http://localhost:4199");
    await page.evaluate(c => localStorage.setItem("kaosz-karakterek", JSON.stringify([c])), character);
    await page.reload();
    await click(creation ? "Szerkesztés" : "Betöltés");
    await click("Mágia");
    if (!creation) await click("Szerkesztés");
    const path = page.getByLabel(/^Mágiaút/);
    await path.selectOption("free");
    const rows = page.locator(".mw-row");
    const count = await rows.count();
    assert.ok(count > 10);
    await path.selectOption("academic");
    await click("Ismert ★");
    await path.selectOption("free");
    assert.equal(await rows.count(), count);
    assert.equal(await page.getByRole("group", { name: "Ismertség" }).count(), 0);
    const search = page.getByRole("searchbox", { name: "Varázslat keresése" });
    await search.fill("Növénykeresés");
    assert.equal(await rows.count(), 1);
    await search.fill("");
    await click("Szűrő");
    const type = page.getByLabel(/^Varázslattípus/);
    await type.selectOption({ index: 1 });
    assert.ok(await rows.count() > 0 && await rows.count() < count);
    const panel = page.getByRole("region", { name: "Mágiaerőforrások", exact: true });
    assert.ok(await panel.evaluate(el => !!(document.querySelector(".mw-spells").compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)));
    await panel.getByLabel("Aktuális aktív Ep").fill("9");
    await panel.getByLabel("Aktuális Esszenciapajzs").fill("3");
    await panel.getByRole("button", { name: "Alkalmazás" }).click();
    assert.deepEqual(await page.locator(".mw-resources dd").allTextContents().then(v => v.slice(0,2)), ["9","3"]);
    if (creation) await click("KARAKTER MENTÉSE");
    await page.reload();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("kaosz-karakterek"))[0].magic);
    assert.deepEqual([saved.activeEp, saved.shield], [9,3]);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log(width, creation ? "karakteralkotás" : "betöltött karakter", "rendben");
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    for (const width of [320,390,1440]) for (const creation of [true,false]) await verify(browser, width, creation);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
