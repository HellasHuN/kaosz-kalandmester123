const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

const url = process.env.EQUIPMENT_TEST_URL ?? "http://127.0.0.1:5173";
const screenshots = path.resolve(__dirname, "../docs/screenshots");
const fixture = {
  id: "equipment-browser-test", name: "Boros Alarik", race: "Ember", age: 29, playStatus: "playing",
  stats: [55, 55, 55, 55, 50], skills: { Vértviselet: 4 },
  equipment: { items: [
    { id: "sword", catalogId: "egyenes-kard", quantity: 1, equipped: true, values: { speed: 5, strength: 6 }, note: "Az útra előkészítve." },
    { id: "mail", catalogId: "mellvert", quantity: 1, equipped: true, values: { massKg: 5, speedModifier: 3, armorLevel: 5 }, note: "A mellkast védi." },
    { id: "shield", catalogId: "tarcsapajzs-fem", quantity: 1, equipped: true, values: { speed: 4 }, note: "A bal kézben." },
    { id: "dagger", catalogId: "tor", quantity: 2, equipped: false, values: { speed: 2, strength: 1 } },
    { id: "bag", catalogId: "gear-hatizsak", quantity: 1, equipped: false, values: {}, note: "Utazófelszerelés." },
    { id: "torch", catalogId: "gear-faklya", quantity: 3, equipped: false, values: {} },
  ] },
};

async function openEquipment(page) {
  await page.goto(url);
  await page.getByRole("button", { name: "Karakter betöltése", exact: true }).click();
  await page.getByRole("button", { name: "Karakter betöltése", exact: true }).click();
  await page.getByRole("button", { name: "Felszerelés", exact: true }).click();
}

async function capture(page, device, name) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(screenshots, `${device}-${name}.png`), fullPage: true, animations: "disabled" });
}

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
  try {
    for (const [name, viewport, deviceScaleFactor] of [
      ["asztali", { width: 1440, height: 1000 }, 1],
      ["mobil", { width: 430, height: 932 }, 3],
    ]) {
      const context = await browser.newContext({ viewport, deviceScaleFactor, isMobile: name === "mobil", hasTouch: name === "mobil" });
      await context.addInitScript(character => {
        if (!localStorage.getItem("kaosz-karakterek")) localStorage.setItem("kaosz-karakterek", JSON.stringify([character]));
      }, fixture);
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await openEquipment(page);
      const shell = page.getByRole("region", { name: "Felszerelés kezelése" });
      const dialog = page.getByRole("dialog");
      const close = () => dialog.getByRole("button", { name: "Panel bezárása" }).click();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.equal(await shell.getByRole("button", { name: "Készlet mentése" }).count(), 0);
      await capture(page, name, "keszlet");
      for (const [button, file] of [
        ["Kódex", "kodex"], ["Súgó", "sugo"], ["Testzónák", "pancelzat"], ["Teher", "terheles"],
      ]) {
        await shell.getByRole("button", { name: button }).first().click();
        await dialog.waitFor();
        if (file === "pancelzat") assert.match(await dialog.innerText(), /Mellkas · 5/);
        if (file === "terheles") assert.match(await dialog.innerText(), /5 kg/);
        await capture(page, name, file);
        await close();
      }
      await shell.getByRole("button", { name: /Mellvért \(fém\)/ }).first().click();
      await capture(page, name, "targyadatlap");
      await close();
      const search = shell.getByRole("searchbox");
      await search.fill("hatizsak");
      assert.match(await shell.getByRole("list").last().innerText(), /Hátizsák/);
      assert.doesNotMatch(await shell.getByRole("list").last().innerText(), /Mellvért/);
      await shell.getByRole("button", { name: "Keresés törlése" }).click();
      const categories = shell.getByRole("navigation", { name: "Felszerelési kategóriák" });
      await categories.getByRole("button", { name: "Fegyver" }).click();
      assert.doesNotMatch(await shell.getByRole("list").last().innerText(), /Mellvért/);
      await shell.getByRole("button", { name: "Viselt", exact: true }).click();
      assert.doesNotMatch(await shell.getByRole("list").last().innerText(), /Tőr/);
      await shell.getByRole("button", { name: "Mind", exact: true }).click();
      await categories.getByRole("button", { name: "Összes" }).click();

      await shell.getByRole("button", { name: "Szűrő" }).click();
      await shell.getByLabel("Rendezés").selectOption("quantity");
      assert.match(await shell.getByRole("list").last().getByRole("listitem").first().innerText(), /Fáklya/);
      await capture(page, name, "szuro");
      await shell.getByRole("button", { name: "Szűrő" }).click();
      await shell.getByRole("button", { name: "Szerkesztés indítása" }).click();
      await shell.getByRole("button", { name: "Új tárgy" }).click();
      await shell.locator(".eq-form").getByRole("combobox").selectOption("mellvert");
      await shell.getByLabel("Vértszint").fill("4");
      await shell.getByLabel("GyM").fill("2");
      await shell.getByLabel("Tömeg (kg)").fill("100");
      await shell.getByRole("button", { name: "Hozzáadás" }).click();
      assert.match(await shell.getByRole("alert").innerText(), /tartomány/);
      await shell.getByLabel("Tömeg (kg)").fill("6");
      await shell.getByRole("button", { name: "Mennyiség növelése" }).click();
      await shell.getByRole("button", { name: "Mennyiség csökkentése" }).click();
      await shell.getByLabel("Megjegyzés", { exact: true }).fill("Tartalék.");
      await capture(page, name, "szerkesztes");
      await shell.getByRole("button", { name: "Hozzáadás" }).click();
      await shell.getByRole("button", { name: /^Tőr/ }).first().click();
      await dialog.getByRole("button", { name: "Használatba vétel" }).click();
      await dialog.getByRole("button", { name: "Levétel" }).click();
      await dialog.getByRole("button", { name: "Használatba vétel" }).click();
      await capture(page, name, "fegyveradatlap");
      await close();
      await shell.getByRole("button", { name: "Eltávolítás: Fáklya" }).click();
      await capture(page, name, "eltavolitas");
      await dialog.getByRole("button", { name: "Eltávolítás megerősítése" }).click();
      await shell.getByRole("button", { name: "Készlet mentése" }).click();
      await page.waitForFunction(() => JSON.parse(localStorage.getItem("kaosz-karakterek"))[0].equipment.items.some(item => item.note === "Tartalék."));
      await openEquipment(page);
      assert.equal(await shell.getByRole("button", { name: /^Fáklya/ }).count(), 0);
      assert.equal(await shell.getByRole("button", { name: /^Tőr/ }).count(), 2);
      assert.deepEqual(errors, []);
      await context.close();
      process.stdout.write(`${name}: keresés, rendezés, panelek, validáció, hozzáadás, viselés, eltávolítás és visszatöltés sikeres.\n`);
    }
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
