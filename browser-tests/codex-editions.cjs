const assert = require("node:assert/strict");
const { mkdir } = require("node:fs/promises");
const { join } = require("node:path");
const { chromium } = require("playwright-core");

const url = process.env.PREVIEW_URL ?? "http://127.0.0.1:4199/";
const origin = new URL(url).origin;
const mage = {
  id: "edition-tester", name: "Kódexpróba", race: "Ember", age: "30", gender: "Nő",
  playStatus: "playing", stats: [100, 100, 100, 1300, 100], currentFp: 100,
  skills: { "Mágiahasználat (akadémikus)": 10, Mágiaelmélet: 10, Esszenciafelszabadítás: 10 },
  magic: { activeEp: 1000 },
};
const cases = [
  { codex: "Kódexfüggetlen", spell: "Esszencia érzékelése", ep: 9 },
  { codex: "Skarlát", spell: "Lánghívás", ep: 1 },
  { codex: "Azúr", spell: "Fagyasztás", input: ["Jég tömege (kg)", "11"], ep: 50 },
  { codex: "Alabástrom", spell: "A lélegző erdő fuvallata", input: ["Hatóidő percben", "3"], ep: 24 },
  { codex: "Gránit", spell: "Acélbőr", input: ["100 szegmens egységei", "2"], ep: 40 },
  { codex: "Smaragd", spell: "Kéregbőr", input: ["Egységek száma (100 szegmens)", "2"], ep: 24 },
  { codex: "Fekete", spell: "Lélek megszabadítása", ep: 50 },
  { codex: "Ezüst", spell: "Étel-ital teremtése", input: ["Adagok", "2"], ep: 40 },
  { codex: "Kígyókő", spell: "Álom", input: ["Erő szorzója", "2"], ep: 40 },
  { codex: "Arany", spell: "Bűzfal", input: ["Térfogat (m³)", "2"], ep: 10 },
];

async function verify(browser, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500 });
  const external = [];
  await context.route("**/*", route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(12000);
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("kaosz-karakterek"))[0].magic);
  const button = name => page.getByRole("button", { name, exact: true });
  await page.goto(url);
  await page.evaluate(character => localStorage.setItem("kaosz-karakterek", JSON.stringify([character])), mage);
  await page.reload();
  await button("Betöltés").click();
  await page.getByRole("navigation", { name: "Karakterlap oldalai" }).getByRole("button", { name: "Mágia" }).click();
  const nav = page.getByRole("navigation", { name: "Kódexek" });
  for (const entry of cases) {
    const { codex, spell, input, ep } = entry;
    await nav.getByRole("button", { name: codex, exact: true }).click();
    const panel = page.locator(".air-codex");
    await panel.getByRole("heading", { level: 1 }).waitFor();
    assert.deepEqual(await panel.locator(".air-stats dt").allTextContents(),
      ["Aktív Ep", "Felszabadítható Ep", "Szabad Ep", "Esszenciapajzs"]);
    assert.equal(await panel.locator(".air-mast svg").count(), 1);
    assert.equal(await panel.locator(".air-mast h1").evaluate(node => getComputedStyle(node).color), "rgb(255, 245, 220)");
    assert.match(await panel.locator(".air-mast").evaluate(node => getComputedStyle(node).backgroundImage), /url\(/);
    await panel.getByRole("button", { name: "Varázskönyv", exact: true }).click();
    await panel.getByRole("heading", { name: "Elsajátított varázslatok" }).waitFor();
    await panel.getByRole("button", { name: "Varázslatok", exact: true }).click();
    await panel.getByLabel("Ismeret állapota").selectOption("available");
    await panel.getByLabel("Ismeret állapota").selectOption("");
    const search = panel.getByLabel("Név szerinti keresés");
    await search.fill("nincs ilyen varázslat");
    await panel.getByRole("status").waitFor();
    await search.fill(spell);
    const row = panel.locator(".air-spells button").filter({ hasText: spell }).first();
    await row.click();
    await row.locator("img").evaluate(img => img.decode());
    assert.equal(await row.evaluate(node => getComputedStyle(node).color), "rgb(41, 33, 22)");
    const details = panel.locator(".air-details");
    assert.equal(await details.getByRole("heading").innerText(), spell);
    const type = await details.locator("dd").first().innerText();
    await panel.getByLabel("Típus", { exact: true }).selectOption(type);
    await panel.getByLabel("Típus", { exact: true }).selectOption("");
    if (process.env.SCREENSHOT_DIR) {
      await search.fill("");
      await panel.locator(".air-mast").evaluate(node => window.scrollBy(0, node.getBoundingClientRect().top - 70));
      const directory = join(process.env.SCREENSHOT_DIR, `${width}x${height}`);
      await mkdir(directory, { recursive: true });
      await page.screenshot({ path: join(directory, codex + ".png"), animations: "disabled" });
    }
    await panel.getByRole("button", { name: "Elvarázsol", exact: true }).click();
    await panel.getByRole("button", { name: /Varázslás/ }).click();
    if (input) await panel.getByLabel(input[0], { exact: true }).fill(input[1]);
    await panel.getByLabel(/feltételeket és komponenseket/).check();
    await panel.getByLabel("Kézi k100").fill("1");
    const before = await read();
    await button("Kézi dobás rögzítése").click();
    await panel.getByText(`${ep} Ep elszámolva`, { exact: false }).waitFor();
    const after = await read();
    assert.equal(after.activeEp, before.activeEp - ep, codex);
    assert.equal(after.castingLog.length, (before.castingLog?.length ?? 0) + 1, codex);
    console.log(`${width}×${height} · ${codex} PASS`);
  }
  await nav.getByRole("button", { name: "Összesített kódex", exact: true }).click();
  assert.equal(await page.locator(".air-codex").count(), 0);
  await page.getByRole("list", { name: "Varázslatok" }).waitFor();
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    for (const [width, height] of [[390, 844], [1440, 900]]) await verify(browser, width, height);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
