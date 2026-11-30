// Run against the production preview with playwright-core and Chromium installed.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright-core");

const fixture = {
  id: "skills-ui", name: "Déri Áron", race: "Ember", gender: "Férfi", age: 31,
  playStatus: "playing", stats: [57, 58, 51, 54, 50], currentFp: 42, jp: 2000,
  skills: { "Birkózás": 3, "Fegyverforgatás": 1 },
  skillJpByLevel: { "Birkózás": [100, 200, 300], "Fegyverforgatás": [600] },
};

async function verify(page, width) {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  const button = name => page.getByRole("button", { name, exact: true });
  const sheet = page.locator(".skills-sheet");
  const row = name => sheet.locator(".kaosz-item").filter({ has: page.locator(".kaosz-row strong").getByText(name, { exact: true }) });
  const toggle = name => row(name).locator(".kaosz-row").click();
  const results = sheet.getByLabel("Keresési találatok");
  const pending = sheet.getByRole("region", { name: "Jártasságfejlesztés" });
  const search = sheet.getByRole("searchbox", { name: "Jártasság keresése", exact: true });
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("kaosz-karakterek"))[0]);
  async function open() {
    if (!await sheet.count()) {
      await button("Betöltés").click();
      await button("Jártasságok").click();
    }
    await sheet.waitFor();
  }
  async function fit() {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.ok(await search.evaluate(el => el.getBoundingClientRect().height >= 44));
  }
  await page.goto(process.env.PREVIEW_URL || "http://localhost:4173/");
  await page.evaluate(value => localStorage.setItem("kaosz-karakterek", JSON.stringify([value])), fixture);
  await page.reload();
  await open();
  await sheet.locator(".kaosz-crown h1").waitFor();
  await row("Birkózás").getByText("3. szint", { exact: true }).waitFor();
  await toggle("Birkózás");
  assert.equal(await row("Birkózás").getByRole("button", { name: /Hozzáadás/ }).isDisabled(), true);
  await fit();
  if (process.env.SCREENSHOT_DIR)
    await page.screenshot({ fullPage: true, path: path.join(process.env.SCREENSHOT_DIR, `jartassagok-${width}.png`) });
  await search.fill("birk");
  assert.equal(await results.locator(".kaosz-search-item").count(), 1);
  await sheet.getByRole("button", { name: /Szűrő/ }).click();
  await sheet.getByLabel("Elsajátítás állapota").selectOption("new");
  await results.getByText("Nincs találat.").waitFor();
  await sheet.getByRole("button", { name: /Szűrő/ }).click();
  await sheet.getByLabel("Elsajátítás állapota").selectOption("all");
  await search.fill("Orvoslás");
  await button("Szerkesztés").click();
  await results.getByRole("button", { name: "Orvoslás", exact: true }).click();
  assert.equal(await results.getByRole("button", { name: /Hozzáadás/ }).isDisabled(), true);
  await search.fill("Úszás");
  await results.getByRole("button", { name: "Úszás", exact: true }).click();
  await results.getByRole("button", { name: /Hozzáadás/ }).click();
  await results.getByRole("button", { name: "KM jóváhagyása (TESZT)", exact: true }).click();
  assert.equal((await read()).skills.Úszás, 1);
  assert.equal((await read()).skillApprovals.Úszás.source, "test");
  assert.equal((await read()).skillTraining?.Úszás, undefined);
  const baseline = await read();
  await toggle("Birkózás");
  const wrestling = row("Birkózás");
  await wrestling.getByRole("button", { name: /Hozzáadás/ }).click();
  const mentor = wrestling.getByLabel("A mentor jártasságszintje");
  await mentor.fill("7");
  await wrestling.getByRole("checkbox").check();
  await wrestling.getByRole("button", { name: "Képzés indítása" }).click();
  assert.equal((await read()).skillTraining.Birkózás.level, 4);
  assert.equal((await read()).skillTraining.Birkózás.cost, 400);
  await pending.getByText(/Birkózás.*Jóváhagyásra vár/).waitFor();
  assert.equal((await read()).skills.Birkózás, 3);
  assert.equal((await read()).jp, baseline.jp - 400);
  await fit();
  await page.reload();
  await pending.getByText(/Birkózás.*Jóváhagyásra vár/).waitFor();
  await pending.getByRole("button", { name: "KM-jóváhagyás" }).click();
  assert.equal((await read()).skills.Birkózás, 4);
  assert.equal((await read()).skillTraining?.Birkózás, undefined);
  assert.equal((await read()).jp, baseline.jp - 400);
  await toggle("Fegyverforgatás");
  await row("Fegyverforgatás").getByLabel("Szakosodás pontosítása").selectOption("Fegyverforgatás – Egyenes kard");
  assert.equal((await read()).skills["Fegyverforgatás – Egyenes kard"], 1);
  await button("Véglegesítés").click();
  await button("Általános").click();
  await button("Jártasságok").click();
  await row("Fegyverforgatás – Egyenes kard").waitFor();
  await row("Birkózás").getByText("4. szint", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    for (const [width, height] of [[320, 700], [390, 844], [1440, 900]]) {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500 });
      page.setDefaultTimeout(8000);
      await verify(page, width);
      await page.close();
      console.log(`PASS ${width}×${height}`);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
