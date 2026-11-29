import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { catalog, createSession, parameters, quote } from "../src/scarlet/rules.js";

const {chromium} = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright-core");
const base = process.env.SCARLET_URL ?? "http://127.0.0.1:5173/scarlet.html";
const output = process.env.SCARLET_SCREENSHOTS ?? "docs/screenshots";
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_BIN ?? "/usr/bin/chromium", args: ["--no-sandbox"]});
let passed = 0;
const failures = [];
const external = new Set();
const origin = new URL(base).origin;
async function newPage(viewport) {
  const page = await browser.newPage({viewport});
  await page.route("**/*", route => {
    const url = route.request().url();
    if (new URL(url).origin === origin) return route.continue();
    external.add(url);
    return route.abort();
  });
  return page;
}
async function run(name, scenario) {
  try {
    await scenario();
    passed++;
    console.log("PASS", name);
  } catch (error) {
    failures.push(name);
    console.error("FAIL", name, error);
  }
}

const search = page => page.getByRole("textbox", {name: "Varázslat keresése"});
const start = page => page.getByRole("button", {name: "Elvarázsol", exact: true});
const confirm = page => page.getByLabel("A feltételek teljesülnek.");
const fire = page => page.getByRole("button", {name: "Varázslás indítása"});
const physical = async (page, roll) => {
  await page.getByRole("button", {name: "Kézi", exact: true}).click();
  await page.getByLabel("D100 eredmény").fill(String(roll));
};
const result = page => page.locator(".result");
const tab = (page, name) => page.getByRole("navigation", {name: "Kódex"}).getByRole("button", {name});
async function select(page, name) {
  await search(page).fill(name);
  await page.getByRole("region", {name: "Varázslatlista"}).getByRole("button", {name: new RegExp("^" + name.replace(/[.*+?${}()|[\]\\]/g, "\\$&"))}).first().click();
}
async function fresh(page, known = false) {
  await page.goto(base);
  await page.evaluate(({state, known}) => {
    if (known) localStorage.setItem("kaosz.scarlet.offline.v1", JSON.stringify(state));
    else localStorage.removeItem("kaosz.scarlet.offline.v1");
  }, {known, state: {...createSession(), known: catalog.map(spell => spell.id)}});
  await page.reload();
}
async function enableKm(page, form = "academic") {
  await tab(page, "Tesztkarakter").click();
  await page.getByLabel("KM mód bekapcsolása").check();
  await page.getByLabel("Mágiaforma").selectOption(form);
  await tab(page, "Varázslatok").click();
}
async function resetEp(page) {
  await tab(page, "Tesztkarakter").click();
  await page.getByRole("button", {name: "Tesztkarakter Ep feltöltése"}).click();
  await tab(page, "Varázslatok").click();
}
async function capture(page, name) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({path: path.join(output, name + ".png"), animations: "disabled"});
}
try {
  await mkdir(output, {recursive: true});
  const desktop = await newPage({width: 1440, height: 900});
  desktop.setDefaultTimeout(3500);
  const errors = [];
  desktop.on("pageerror", error => errors.push(error.message));
  await fresh(desktop, true);
  for (const spell of catalog) {
    await run(spell.name, async () => {
      if (await desktop.locator("dialog[open]").count()) await desktop.keyboard.press("Escape");
      await resetEp(desktop);
      await select(desktop, spell.name);
      await desktop.locator("#spell-name").getByText(spell.name, {exact: true}).waitFor();
      assert.ok((await desktop.locator(".detail-intro p").innerText()).length > 30);
      assert.ok(await desktop.locator(".portrait img").evaluate(img => img.complete && img.naturalWidth > 0));
      await start(desktop).click();
      const inputs = {};
      for (const field of parameters(spell)) {
        const control = desktop.locator("dialog").getByLabel(field.label, {exact: true});
        if (field.options) {
          const value = field.options[1][0];
          inputs[field.key] = value;
          await control.selectOption(String(value));
        } else {
          inputs[field.key] = field.min + (field.step ?? 1);
          await control.fill(String(inputs[field.key]));
        }
      }
      const expected = quote(spell, inputs).ep;
      assert.equal(await desktop.locator(".cost-frame strong").innerText(), expected + " Ep");
      await physical(desktop, 42);
      await confirm(desktop).check();
      await fire(desktop).click();
      assert.match(await result(desktop).innerText(), /Sikeres varázslás!/);
      assert.match(await result(desktop).innerText(), new RegExp(expected + " Ep"));
      await desktop.getByRole("button", {name: "Eredmény bezárása"}).click();
    });
  }
  await run("accent-insensitive search, type and known filters", async () => {
    await fresh(desktop);
    await search(desktop).fill("tuzgolyo");
    assert.equal(await desktop.locator(".spell-list button").count(), 1);
    await search(desktop).clear();
    await desktop.getByLabel("Varázslattípus").selectOption("tárgyra ható");
    assert.ok(await desktop.locator(".spell-list button").count() > 0);
    await desktop.getByLabel("Varázslattípus").selectOption("");
    await desktop.getByRole("button", {name: "Ismertségi szűrő"}).click();
    await desktop.getByLabel("Ismertség", {exact: true}).selectOption("unknown");
    assert.equal(await desktop.locator(".spell-list button").count(), 1);
    assert.match(await desktop.locator(".spell-list button").innerText(), /Hőguta/);
  });
  await run("sacred reservation, consumable prayer and local save/restore", async () => {
    await fresh(desktop);
    await enableKm(desktop, "sacred");
    await start(desktop).click();
    await confirm(desktop).check();
    await desktop.getByRole("button", {name: "Ima rögzítése"}).click();
    await start(desktop).click();
    await desktop.getByRole("button", {name: "Dobás nélkül"}).click();
    await confirm(desktop).check();
    await fire(desktop).click();
    assert.match(await result(desktop).innerText(), /KM-döntés/);
    await desktop.getByRole("button", {name: "Mentés", exact: true}).click();
    await desktop.reload();
    await tab(desktop, "Varázskönyv és KM").click();
    assert.match(await desktop.locator(".journal").innerText(), /Kikért imák · 0/);
    assert.match(await desktop.locator(".journal").innerText(), /Szakrális · 30 Ep/);
  });
  await run("learning, automatic roll, KM ruling and Ep refund", async () => {
    await desktop.addInitScript(() => {Math.random = () => 0;});
    await fresh(desktop);
    await enableKm(desktop);
    await select(desktop, "Hőguta");
    for (let attempt = 0; attempt < 2; attempt++) {
      await desktop.getByRole("button", {name: "Tanulási próba"}).click();
      await desktop.getByLabel("Szükséges egymás utáni sikerek").fill("2");
      await confirm(desktop).check();
      await fire(desktop).click();
      assert.match(await result(desktop).innerText(), /Abszolút siker!/);
    }
    await start(desktop).waitFor();
    await tab(desktop, "Varázskönyv és KM").click();
    const last = desktop.locator(".journal-entry").first();
    await last.getByLabel("KM-döntés").fill("A befektetett Ep egy része visszatér.");
    await last.getByLabel("Visszatérő Ep").fill("5");
    await last.getByRole("button", {name: "Döntés rögzítése"}).click();
    assert.match(await last.innerText(), /\+5 Ep/);
  });
  await run("unaffordable cast is blocked", async () => {
    await fresh(desktop);
    await start(desktop).click();
    await desktop.getByLabel("Befektetett Ep").fill("1000");
    await confirm(desktop).check();
    assert.equal(await fire(desktop).isDisabled(), true);
    assert.match(await desktop.locator(".error").innerText(), /Kevés/);
  });
  for (const [kind, width, height] of [["asztali", 1440, 900], ["mobil", 390, 844]]) {
    await run(kind + " visual captures, no horizontal overflow", async () => {
      const page = await newPage({width, height});
      try {
        await fresh(page);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        await capture(page, kind + "-01-teljes");
        await search(page).fill("tuz");
        await capture(page, kind + "-02-lista");
        await select(page, "Tűznyíl");
        await capture(page, kind + "-03-adatlap");
        await select(page, "Tűzgolyó");
        await start(page).click();
        await confirm(page).check();
        await capture(page, kind + "-04-varazslas");
        await physical(page, 42);
        await confirm(page).check();
        await fire(page).click();
        await result(page).scrollIntoViewIfNeeded();
        await capture(page, kind + "-05-siker");
        await start(page).click();
        await physical(page, "00");
        await confirm(page).check();
        await fire(page).click();
        await result(page).scrollIntoViewIfNeeded();
        assert.match(await result(page).innerText(), /Fatális rontás/);
        await capture(page, kind + "-06-kudarc");
        await enableKm(page);
        await tab(page, "Varázskönyv és KM").click();
        await page.getByText(/^Elsajátított formulák/).click();
        await page.locator(".journal-entry").first().scrollIntoViewIfNeeded();
        await capture(page, kind + "-07-varazskonyv-km");
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      } finally {
        await page.close();
      }
    });
  }
  await run("no browser runtime errors", () => assert.deepEqual(errors, []));
  await run("no off-machine network dependencies", () => assert.deepEqual([...external], []));
} finally {
  await browser.close();
}
console.log(`Chromium: ${passed} passed, ${failures.length} failed`);
if (failures.length) process.exitCode = 1;
