const assert = require("node:assert/strict");
const { mkdir } = require("node:fs/promises");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const origin = process.env.CODEX_URL || "http://127.0.0.1:4261/";
const screenshots = "docs/screenshots";

async function openSpell(page, spell) {
  await page.getByRole("searchbox").fill(spell.name);
  await page.locator(".spellList .spell").filter({ has: page.getByText(spell.name, { exact: true }) }).click();
  await page.getByRole("heading", { name: spell.name, exact: true }).waitFor();
}
async function openCasting(page) {
  await page.getByRole("button", { name: /Elvarázsol/ }).click();
}
async function roll(page, result) {
  await page.getByRole("button", { name: "Kézi dobás" }).click();
  await page.getByLabel("D100 eredménye").fill(result);
  await page.getByLabel(/A célpontot, a komponenseket/).check();
  await page.getByRole("button", { name: "Varázslás indítása" }).click();
}
async function checkViewport(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
}
async function shot(page, device, name, locator) {
  if (locator) await locator.evaluate(node => node.scrollIntoView({ block: "start" }));
  await checkViewport(page);
  await page.screenshot({ path: screenshots + "/" + device + "-" + name + ".png", animations: "disabled" });
}

(async () => {
  const { formulas, storageKey, newSession } = await import("../independent/rules.js");
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    await mkdir(screenshots, { recursive: true });
    const defaults = newSession();
    const seed = { ...defaults, known: formulas.map(spell => spell.id) };
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
    await page.goto(origin);
    await page.getByLabel("Varázslattípus").selectOption("speciális");
    assert.equal(await page.locator(".spell").count(), formulas.filter(spell => spell.type === "speciális").length);
    await page.getByLabel("Varázslattípus").selectOption("");
    await page.getByLabel("Ismertség").selectOption("unknown");
    assert.equal(await page.locator(".spell").count(), formulas.length - defaults.known.length);
    await page.getByLabel("Ismertség").selectOption("");
    await page.getByRole("searchbox").fill("magia erzekelese");
    assert.equal(await page.locator(".spell").count(), 1);

    for (const spell of formulas) {
      await page.evaluate(([key, state]) => localStorage.setItem(key, JSON.stringify(state)), [storageKey, seed]);
      await page.reload();
      await page.getByRole("button", { name: /Varázskönyv/ }).click();
      await page.getByLabel("Helyi KM szerepkör").check();
      await page.getByRole("button", { name: /✦ Kódex/ }).click();
      await openSpell(page, spell);
      for (const field of ["Feladat nehézsége", "Létrehozási esély", "Esszenciaigény", "Erő", "Hatótávolság", "Komponensek", "Elmondási idő", "Hatóidő"]) {
        await page.locator("dt").filter({ hasText: new RegExp("^" + field + "$", "u") }).waitFor();
      }
      await openCasting(page);
      const values = {
        durations: "1, 2", power: "12", reference: "Ellenőrzött formula", message: "Nyílj ki",
        trigger: "Ha valaki belép", gesture: "Csettintés",
      };
      for (const field of spell.fields) {
        const control = page.getByLabel(field.label, { exact: true });
        await control.waitFor();
        if (values[field.key]) await control.fill(values[field.key]);
      }
      const expected = {
        "alyak-kardvarazsa": 1, "bunteto-tekintet": 15, "emlekezeterosites": 10,
        "erzekenyseg-magiara": 1, "esszencia-erzekelese": 9, "esszencia-mozgatasa": 5,
        "fejlesztett-magiadetekcio": 20, "fejlesztett-varazsszaj": 15, "gyorsitas": 20,
        "immunitas-varazslatra": 1, "kettos-csapas": 35, "kis-legendatan": 15, "lassitas": 20,
        "magia-erzekelese": 5, "magiadetekcio": 10, "magialeplezes": 15, "magiatores": 90,
        "magikus-ellenvarazs": 1, "mozdulatlansag": 15, "mozdulatlansag-allatra-szemelyre": 48,
        "oltalmazo-kor": 1, "remseges-allkapcsok": 10, "rosszakarat-joakarat": 5,
        "sebgyogyitas": 10, "sebokozas": 6, "varazshej": 25, "varazslat-atruhazas": 1,
        "varazslovedek": 5, "varazsszaj": 12, "varazstargy-kotese": 5, "veregetes": 200,
      };
      assert.equal(await page.locator(".costGrid strong").textContent(), expected[spell.slug] + " Ep", spell.name);
      await roll(page, "02");
      await page.getByRole("heading", { name: "Sikeres varázslás" }).waitFor();
      assert.match(await page.locator(".result").innerText(), new RegExp("Felhasznált esszencia: " + expected[spell.slug] + " Ep"));
      console.log("PASS formula " + spell.name);
    }
    const fixture = formulas.find(spell => spell.slug === "magia-erzekelese");
    await page.evaluate(([key, state]) => localStorage.setItem(key, JSON.stringify(state)), [storageKey, { ...seed, activeEp: 4 }]);
    await page.reload();
    await openSpell(page, fixture);
    await openCasting(page);
    await page.getByLabel(/A célpontot, a komponenseket/).check();
    assert.equal(await page.getByRole("button", { name: "Varázslás indítása" }).isDisabled(), true);
    await page.getByText("Kevés a szabad vagy felszabadítható esszencia.").waitFor();

    await page.evaluate(([key, state]) => localStorage.setItem(key, JSON.stringify(state)), [storageKey, seed]);
    await page.reload();
    await page.getByLabel("Mágiaút").selectOption("sacred");
    await openSpell(page, fixture);
    assert.equal(await page.getByRole("button", { name: /Elvarázsol/ }).isDisabled(), true);
    await page.getByRole("button", { name: /Varázskönyv/ }).click();
    await page.getByLabel("Helyi KM szerepkör").check();
    await page.getByLabel(fixture.name + " jogosultság", { exact: true }).check();
    await page.getByRole("button", { name: fixture.name, exact: true }).click();
    await openCasting(page);
    await page.getByLabel(/A célpontot, a komponenseket/).check();
    assert.equal(await page.getByRole("button", { name: "Varázslás indítása" }).isDisabled(), true);
    await page.getByRole("button", { name: "Befejezett ima rögzítése" }).click();
    await page.getByRole("button", { name: "Nem · KM" }).click();
    await page.getByLabel("Indoklás").fill("Helyi KM próba");
    await page.getByRole("button", { name: "Varázslás indítása" }).click();
    await page.getByRole("heading", { name: "Sikeres varázslás" }).waitFor();
    assert.match(await page.locator(".result").innerText(), /KM-döntés/);
    await openCasting(page);
    await page.getByLabel(/A célpontot, a komponenseket/).check();
    assert.equal(await page.getByRole("button", { name: "Varázslás indítása" }).isDisabled(), true);
    console.log("PASS insufficient Ep, sacred permission, prayer and dice-free KM casting");
    assert.deepEqual(errors, []);
    await page.close();

    for (const [device, width, height] of [["asztali", 1440, 900], ["mobil", 390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: device === "mobil", deviceScaleFactor: 1 });
      await page.goto(origin);
      await page.getByRole("heading", { name: "Kódexfüggetlen mágia" }).waitFor();
      await shot(page, device, "01-kodex");
      await page.getByLabel("Varázslattípus").selectOption("speciális");
      await page.getByRole("searchbox").focus();
      await shot(page, device, "02-lista", device === "mobil" ? page.locator(".catalog") : null);
      await page.getByLabel("Varázslattípus").selectOption("");
      const spell = formulas.find(item => item.slug === "alyak-kardvarazsa");
      await openSpell(page, spell);
      await shot(page, device, "03-adatlap", device === "mobil" ? page.locator(".detail") : null);
      await openCasting(page);
      await shot(page, device, "04-varazslas");
      await roll(page, "02");
      await page.getByRole("heading", { name: "Sikeres varázslás" }).waitFor();
      await shot(page, device, "05-siker", page.locator(".result"));
      await openCasting(page);
      await roll(page, "00");
      await page.getByRole("heading", { name: "Sikertelen varázslás" }).waitFor();
      await shot(page, device, "06-sikertelenseg", page.locator(".result"));
      await page.getByRole("button", { name: "KM-panel megnyitása" }).click();
      await page.getByLabel("Helyi KM szerepkör").check();
      await shot(page, device, "07-varazskonyv-km", device === "mobil" ? page.locator(".book") : null);
      await page.getByLabel("Következmény és indoklás").fill("A Sorsdobás után megállapított visszahatás.");
      await page.getByRole("button", { name: "Elbírálás mentése" }).click();
      await page.reload();
      await page.getByRole("button", { name: /Varázskönyv/ }).click();
      await page.getByText(/KM által elbírálva/).waitFor();
      const downloadPromise = page.waitForEvent("download");
      await page.getByRole("button", { name: "Mentés exportálása" }).click();
      const download = await downloadPromise;
      await page.locator('input[type="file"]').setInputFiles(await download.path());
      await page.getByText("Varázskönyv visszatöltve.").waitFor();
      console.log("PASS viewport, KM, reload and JSON import/export " + device);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
