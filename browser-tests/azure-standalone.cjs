const assert = require("node:assert/strict");
const { mkdir } = require("node:fs/promises");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");

async function main() {
  const { azureSpells } = await import("../src/varazslatAdatok.js");
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox"] });
  await mkdir("docs/screenshots", { recursive: true });
  try {
    const viewports = [["desktop", 1440, 900], ["mobile", 390, 844]];
    await Promise.all(viewports.map(async ([device, width, height]) => {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await context.newPage();
      await page.addInitScript(() => { Math.random = () => 0.01; });
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      const open = () => page.goto(process.env.AZURE_URL || "http://127.0.0.1:4176/azure.html", { waitUntil: "domcontentloaded" });
      const screen = name => page.screenshot({ path: `docs/screenshots/azur-${device}-${name}.png` });
      const list = page.getByRole("complementary", { name: "Varázslatlista" });
      const detail = page.getByRole("article", { name: "Varázslat-adatlap" });
      const dialog = page.getByRole("dialog");
      const km = page.getByRole("button", { name: /KM és napló/ });
      const spells = page.getByRole("button", { name: /Varázslatok/ });
      await open();
      await list.getByRole("button").last().waitFor({ state: "attached" });
      assert.equal(await list.getByRole("button").count(), 34);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await screen("01-kodex");
      await page.getByRole("textbox", { name: "Keresés" }).fill("jeg");
      assert.equal(await list.getByRole("button").count(), 6);
      await page.getByRole("combobox", { name: "Varázslattípus" }).selectOption("területre ható");
      assert.equal(await list.getByRole("button").count(), 3);
      await screen("02-lista");
      await page.getByRole("textbox", { name: "Keresés" }).fill("");
      await page.getByRole("combobox", { name: "Varázslattípus" }).selectOption("");
      await km.click();
      await page.getByLabel("KM-szerep a helyi tesztben").check();
      await spells.click();
      for (const spell of azureSpells) {
        await page.evaluate(() => localStorage.clear());
        await open();
        await km.click();
        await page.getByLabel("KM-szerep a helyi tesztben").check();
        await spells.click();
        await list.getByRole("button", { name: new RegExp(`^${spell.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$| )`) }).click();
        assert.equal(await detail.getByRole("heading").first().textContent(), spell.name);
        const learn = detail.getByRole("button", { name: "Elsajátítás rögzítése" });
        if (await learn.count()) await learn.click();
        await detail.getByRole("button", { name: "Elvarázsol" }).click();
        await dialog.getByLabel("A szükséges feltételek teljesülnek.").check();
        if (spell.id.endsWith(":varazskulacs")) {
          await dialog.getByLabel("KM által jóváhagyott nehézség").selectOption("3");
        }
        await dialog.getByLabel("Fizikai dobás").check();
        await dialog.getByLabel(/Dobás \(1/).fill("2");
        assert.equal(await dialog.getByRole("button", { name: "Varázslás indítása" }).isEnabled(), true, spell.name);
        await dialog.getByRole("button", { name: "Varázslás indítása" }).click();
        await detail.locator(".result").waitFor();
      }
      await page.evaluate(() => localStorage.clear());
      await open();
      await detail.scrollIntoViewIfNeeded();
      await screen("03-adatlap");
      await detail.getByRole("button", { name: "Elvarázsol" }).click();
      await screen("04-varazslas");
      await dialog.getByLabel("Fizikai dobás").check();
      await dialog.getByLabel(/Dobás \(1/).fill("2");
      await dialog.getByLabel("A szükséges feltételek teljesülnek.").check();
      await dialog.getByRole("button", { name: "Varázslás indítása" }).click();
      await detail.locator(".result.success").scrollIntoViewIfNeeded();
      await screen("05-siker");
      await detail.getByRole("button", { name: "Elvarázsol" }).click();
      await dialog.getByLabel("Fizikai dobás").check();
      await dialog.getByLabel(/Dobás \(1/).fill("100");
      await dialog.getByLabel("A szükséges feltételek teljesülnek.").check();
      await dialog.getByRole("button", { name: "Varázslás indítása" }).click();
      await detail.locator(".critical-failure").scrollIntoViewIfNeeded();
      await screen("06-kudarc");
      await page.getByRole("button", { name: /Varázskönyv/ }).click();
      await page.getByRole("button", { name: "Visszatöltés" }).click();
      await screen("08-varazskonyv");
      await km.click();
      await page.getByLabel("KM-szerep a helyi tesztben").check();
      await page.getByLabel("KM következmény").fill("Sorsdobás és következmény rögzítve.");
      await page.getByRole("button", { name: "Következmény rögzítése" }).click();
      await screen("07-km-varazskonyv");
      const resource = name => page.locator(".resources div").filter({ hasText: name }).locator("dd").textContent();
      assert.equal(await resource("Aktív Ep"), "100");
      await spells.click();
      await page.getByLabel("Mágiaforma").selectOption("sacred");
      await detail.getByRole("button", { name: "Varázslat kikérése" }).click();
      await dialog.getByLabel("A szükséges feltételek teljesülnek.").check();
      await dialog.getByRole("button", { name: "Ima rögzítése" }).click();
      assert.equal(await resource("Aktív Ep"), "100");
      assert.equal(await resource("Szabad Ep"), "90");
      await detail.getByRole("button", { name: "Elvarázsol" }).click();
      await dialog.getByLabel("Dobás nélkül · KM").check();
      await dialog.getByLabel("A szükséges feltételek teljesülnek.").check();
      await dialog.getByRole("button", { name: "Varázslás indítása" }).click();
      assert.equal(await resource("Aktív Ep"), "100");
      assert.equal(await resource("Szabad Ep"), "90");
      await km.click();
      await page.getByLabel("KM következmény").fill("A hatás a szabálykönyv szerint létrejött.");
      await page.getByRole("button", { name: "Siker jóváhagyása" }).click();
      assert.equal(await resource("Aktív Ep"), "90");
      assert.equal(await page.getByRole("button", { name: "Siker jóváhagyása" }).count(), 0);
      await page.reload();
      assert.equal(await resource("Aktív Ep"), "90");
      await spells.click();
      await detail.getByRole("button", { name: "Elvarázsol" }).click();
      await dialog.getByLabel("A szükséges feltételek teljesülnek.").check();
      await dialog.getByRole("button", { name: "Varázslás indítása" }).click();
      await detail.locator(".result.success").waitFor();
      assert.equal(await resource("Aktív Ep"), "80");
      await page.getByLabel("Mágiaforma").selectOption("sacred");
      await list.getByRole("button", { name: /^Árasztás/ }).click();
      await detail.getByRole("button", { name: "Varázslat kikérése" }).click();
      await dialog.getByLabel("A szükséges feltételek teljesülnek.").check();
      assert.equal(await dialog.getByRole("button", { name: "Ima rögzítése" }).isEnabled(), false);
      assert.deepEqual(errors, []);
      console.log(`${device}: 34 adatlap és varázslás, keresés, szűrés, napló, kézi dobás, KM-döntés, 8 kép`);
      await context.close();
    }));
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
