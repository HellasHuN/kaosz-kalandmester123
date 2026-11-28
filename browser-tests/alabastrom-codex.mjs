import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", args: ["--no-sandbox"] });
const url = process.env.ALABASTROM_URL ?? "http://127.0.0.1:4178/alabastrom.html";
const spells = ["legkozpont", "vakito-feny", "fantomlampas", "a-lelegzo-erdo-fuvallata", "rozsdacsapas", "energiakorbacs", "elterito-aura", "csendgomb", "villamcsapas", "szelcsend", "szikrazapor", "villamlo-szem", "repules", "gombvillam", "forgoszel", "ostest-leg"];
const fixture = [{ id: "air-test", name: "Légmágus · tesztkarakter", stats: [55, 55, 55, 260, 60], playStatus: "playing",
  skills: { "Mágiaelmélet": 10, "Mágiahasználat (akadémikus)": 10, "Esszenciafelszabadítás": 10 },
  magic: { activeEp: 127, shield: 24, academicSpecialization: { codex: "Alabástrom" },
    acquisitions: spells.map(spellId => ({ spellId: "official:" + spellId, form: "academic" })) } }];
const errors = [];
for (const [label, width, height] of [["asztali", 1280, 1000], ["mobil", 390, 844]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(url);
  await page.evaluate(characters => {
    localStorage.setItem("kaosz-karakterek", JSON.stringify(characters));
    Math.random = () => 0.25;
  }, fixture);
  await page.reload();
  await page.evaluate(() => { Math.random = () => 0.25; });
  await page.getByRole("heading", { name: "Alabástrom kódex" }).waitFor();
  assert.equal(await page.locator(".air-spells button").count(), 16);
  for (const id of spells) {
    const entry = page.locator(`.air-spells button:has(img[src$="/${id}.webp"])`);
    await entry.click();
    assert.equal(await page.locator(".air-details img").evaluate(img => new URL(img.src).pathname.split("/").at(-1)), id + ".webp");
    assert.equal(await page.locator(".air-details dt").count(), 9);
  }
  await page.getByLabel("Név szerinti keresés").fill("szelcsend");
  assert.equal(await page.locator(".air-spells button").count(), 1);
  await page.getByLabel("Típus", { exact: true }).selectOption("speciális");
  assert.equal(await page.locator(".air-spells button").count(), 0);
  await page.getByLabel("Típus", { exact: true }).selectOption("");
  await page.locator(".air-spells button").click();
  await page.getByLabel("Név szerinti keresés").fill("");
  await page.getByRole("button", { name: "Elvarázsol" }).click();
  await page.getByLabel("Hatóidő", { exact: true }).selectOption("2");
  assert.match(await page.locator("dialog").innerText(), /36 Ep/);
  await page.getByRole("checkbox", { name: /komponenseket/ }).check();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: `docs/alabastrom/${label}-varazslas.png` });
  await page.getByRole("button", { name: "Varázslás indítása" }).click();
  await page.getByRole("heading", { name: "Sikeres varázslás" }).waitFor();
  assert.match(await page.locator(".air-result").innerText(), /3 óra/);
  await page.reload();
  await page.getByRole("button", { name: "Varázskönyv" }).click();
  assert.match(await page.locator(".air-book ol").innerText(), /Szélcsend.*36 Ep/);
  await page.getByRole("button", { name: "Varázslatok", exact: true }).click();
  await page.getByRole("button", { name: /Fantomlámpás/ }).click();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: `docs/alabastrom/${label}-kodex.png` });
  await page.close();
}
await browser.close();
assert.deepEqual(errors, []);
console.log("Asztali és mobil ellenőrzés: 16 adatlap, keresés, típus, költség, varázslás, mentés, újratöltés és szélesség.");
