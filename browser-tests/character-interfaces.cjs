// Run against the built preview with playwright-core and Chromium installed.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright-core");
const ancestryManifest = require("../docs/faji-kepanyag/manifest.json");

const fixture = [
  { id: "human-one", name: "Őrtűz", playStatus: "playing", race: "Ember", gender: "Férfi", age: 31, stats: [57, 58, 51, 54, 50] },
  { id: "elf-one", name: "Ágas", playStatus: "draft", race: "Elf", subrace: "Erdei elf", gender: "Nő", age: 100 },
  { id: "old-one", name: "Régi vándor", race: "Gilf", gender: "Nő", age: 61 },
];

async function verify(page, width) {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  const button = name => page.getByRole("button", { name, exact: true });
  const navigation = name => page.getByRole("navigation", { name });
  const fit = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("kaosz-karakterek")));
  const background = async (selector, expected) => {
    const css = await page.locator(selector).evaluate(node => getComputedStyle(node).backgroundImage);
    assert.ok(css.includes(`/ancestry/${expected}`), css);
  };
  const photo = async name => {
    if (process.env.SCREENSHOT_DIR && width === 390)
      await page.screenshot({ fullPage: true, path: path.join(process.env.SCREENSHOT_DIR, `${name}-390.png`) });
    if (process.env.SCREENSHOT_DIR && width === 1440 && name === "karakterlap-magia")
      await page.screenshot({ fullPage: true, path: path.join(process.env.SCREENSHOT_DIR, `${name}-1440.png`) });
  };
  await page.goto(process.env.PREVIEW_URL || "http://localhost:4173/");
  await page.evaluate(records => localStorage.setItem("kaosz-karakterek", JSON.stringify(records)), fixture);
  await page.reload();
  const decoded = await page.evaluate(async rows => Promise.all(rows.map(async row => {
    const img = new Image();
    img.src = new URL(`ancestry/${row.background}`, document.baseURI).href;
    await img.decode();
    return img.naturalWidth > 0 && img.naturalHeight > 0;
  })), ancestryManifest.races);
  assert.equal(decoded.length, 30);
  assert.ok(decoded.every(Boolean));
  const library = page.getByRole("region", { name: "Mentett karakterek" });
  await library.getByRole("button", { name: /Ágas/ }).click();
  await page.locator(".kn-preview").getByText("Erdei elf", { exact: true }).waitFor();
  await background(".kn-preview-art", "variant-1-landscape.webp");
  await library.getByRole("button", { name: /Régi vándor/ }).click();
  await page.locator(".kn-preview").getByRole("heading", { name: "Régi vándor" }).waitFor();
  assert.equal((await saved())[2].playStatus, undefined);
  await library.getByRole("button", { name: /Őrtűz/ }).click();
  await background(".kn-preview-art", "race-2-landscape.webp");
  const portraits = await library.locator(".kn-row img").evaluateAll(items => items.map(item => item.src));
  assert.equal(portraits.length, 3);
  for (const url of portraits) assert.ok(url && (await page.request.get(url)).ok());
  await fit();
  await photo("karakterbetoltes");
  await button("Törlés").click();
  await button("Igen, tovább").click();
  await button("Életben marad").click();
  if (await button("Bezárás").count()) await button("Bezárás").click();
  assert.deepEqual(await saved(), fixture);
  await button("Betöltés").click();
  const sheetNav = navigation("Karakterlap oldalai");
  for (const tab of ["Jártasságok", "Felszerelés", "Mágia", "Általános"]) {
    const link = sheetNav.getByRole("button", { name: tab, exact: true });
    await link.click();
    assert.equal(await link.getAttribute("aria-current"), "page");
    assert.equal(await page.locator(".general-hero").count(), tab === "Általános" ? 1 : 0);
    await background(".general-sheet", "race-2-landscape.webp");
    if (tab === "Általános") await background(".general-hero", "race-2-landscape.webp");
    await fit();
    if (tab === "Mágia") {
      await page.getByRole("heading", { name: "Mágia", exact: true }).waitFor();
      await photo("karakterlap-magia");
    }
  }
  await button("Karakterlap menü").click();
  await button("Beállítások").click();
  await button("Vissza a főmenübe").click();
  if (await button("Igen, vissza a főmenübe").count()) await button("Igen, vissza a főmenübe").click();
  await button("Karakteralkotás").click();
  await page.getByLabel("Faj", { exact: true }).selectOption("Ember");
  await page.getByLabel("Nem", { exact: true }).selectOption("Férfi");
  await page.getByLabel("Életkor", { exact: true }).fill("25");
  await background(".kn-opening-ancestry", "race-2-landscape.webp");
  await button("Jóváhagyás és tovább").click();
  await background(".general-hero", "race-2-landscape.webp");
  await page.getByPlaceholder("Karakter neve").fill("Új próba");
  const creationNav = navigation("A karakteralkotás részei");
  for (const [tab, screenshot] of [["Jártasságok", "alkotas-jartassagok"], ["Felszerelés", "alkotas-felszereles"], ["Mágia", "alkotas-magia"]]) {
    const link = creationNav.getByRole("button", { name: tab, exact: true });
    await link.click();
    assert.equal(await link.getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator(".general-hero").count(), 0);
    await background(".general-sheet", "race-2-landscape.webp");
    await fit();
    await photo(screenshot);
  }
  await creationNav.getByRole("button", { name: "Általános", exact: true }).click();
  assert.equal(await page.getByPlaceholder("Karakter neve").inputValue(), "Új próba");
  assert.deepEqual(await saved(), fixture);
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
