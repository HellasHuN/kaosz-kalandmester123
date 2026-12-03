const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const [base] = require("../public/test-characters.json");
const url = process.env.PREVIEW_URL || "http://localhost:4199";

async function verify(browser, width, creation) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  page.setDefaultTimeout(7000);
  const click = name => page.getByRole("button", { name, exact: true }).click();
  const list = page.getByRole("region", { name: "Elsajátított jártasságok listája" });
  const row = () => list.locator("tbody > tr, .kaosz-item").filter({ hasText: "Elhivatottság" });
  const rank = creation ? 1 : 2;
  async function verifyRow() {
    await row().waitFor();
    assert.equal(await row().locator(".skill-rank").innerText(), String(rank));
    assert.match(await row().innerText(), /Yvorl/);
    assert.equal(await row().locator("button, input, select").count(), 0);
  }
  await page.goto(url);
  if (creation) {
    await click("Új karakter létrehozása");
    await page.getByLabel("Faj", { exact: true }).selectOption("Ember");
    await page.getByLabel("Nem", { exact: true }).selectOption("Nő");
    await page.getByLabel("Életkor", { exact: true }).fill("30");
    await click("Jóváhagyás és tovább");
    await page.getByLabel("Karakter neve").fill("Elhivatottság próba");
    await click("Jártasságok");
    await click("+ Új jártasság");
    const panel = page.locator(".creation-devotion");
    await panel.locator(".religion-select").selectOption("Yvorl");
    await panel.locator("select").last().selectOption(String(rank));
    assert.equal(await row().count(), 0);
    await click("KM jóváhagyása (TESZT)");
    await verifyRow();
    await click("KARAKTER MENTÉSE");
  } else {
    await page.evaluate(c => localStorage.setItem("kaosz-karakterek", JSON.stringify([c])), base);
    await page.reload();
    await click("Betöltés");
    await click("Jártasságok");
    await click("Szerkesztés");
    await click("+ Új jártasság");
    await page.locator(".kaosz-devotion").click();
    await page.locator(".religion-select").selectOption("Yvorl");
    await page.locator("input[name=rank]").fill(String(rank));
    await click("Mentés");
    assert.equal(await row().count(), 0);
    await page.locator("input[name=approved]").check();
    assert.equal(await row().count(), 0);
    await click("Mentés");
    await verifyRow();
  }
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("kaosz-karakterek")));
  assert.equal(saved.length, 1);
  assert.equal(saved[0].skills["Elhivatottság*"], rank);
  assert.equal(saved[0].religion, "Yvorl");
  // Start a fresh player session with the persisted character alone.
  const fresh = await browser.newPage({ viewport: { width, height: 900 } });
  fresh.on("pageerror", error => errors.push(error.message));
  await fresh.goto(url);
  await fresh.evaluate(data => localStorage.setItem("kaosz-karakterek", JSON.stringify(data)), saved);
  await fresh.reload();
  await fresh.getByRole("button", { name: "Betöltés", exact: true }).click();
  await fresh.getByRole("button", { name: "Jártasságok", exact: true }).click();
  const loaded = fresh.getByRole("region", { name: "Elsajátított jártasságok listája" })
    .locator(".kaosz-item").filter({ hasText: "Elhivatottság" });
  await loaded.waitFor();
  assert.equal(await loaded.locator(".skill-rank").innerText(), String(rank));
  assert.match(await loaded.innerText(), /Yvorl/);
  assert.equal(await loaded.locator("button").count(), 0);
  assert.deepEqual(errors, []);
  await fresh.close();
  await page.close();
  console.log(width, creation ? "creation" : "loaded", "approved, saved, reopened");
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    for (const width of [320, 390, 1440]) for (const creation of [true, false]) await verify(browser, width, creation);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
