const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const [base] = require("../public/test-characters.json");
const layouts = {
  sacred: [".path-sanctuary", "Papi szentély"],
  free: [".path-workbench", "Szabadmágikus műhely"],
  wild: [".path-vortex", "Vadmágikus örvény"],
};
const skills = { "Elhivatottság*": 3, "Mágiahasználat (szabad)": 4, Esszenciakontroll: 2, Mágiaelmélet: 3 };
const magic = {
  patron: "Yvorl", activeEp: 20, sacredCodices: ["Skarlát"],
  acquisitions: [{ form: "sacred", spellId: "official:langhivas", ep: 1 }],
  freeEffects: [{ id: "free-1", name: "Műhelypróba", description: "Mentett szabad hatás", ep: 4, difficulty: 2 }],
  wildEffects: [{ id: "wild-1", name: "Örvénypróba", description: "Mentett vad hatás", ep: 500, difficulty: 3 }],
};

async function verify(browser, width, creation, wild) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    const character = { ...base, playStatus: creation ? "draft" : "playing",
      skills, magic, religion: "Yvorl", advantages: wild ? ["Spontán mágia"] : [] };
    await page.goto(process.env.PREVIEW_URL || "http://localhost:4199");
    await page.evaluate(data => localStorage.setItem("kaosz-karakterek", JSON.stringify([data])), character);
    await page.reload();
    await page.getByRole("button", { name: creation ? "Szerkesztés" : "Betöltés", exact: true }).click();
    await page.getByRole("button", { name: "Mágia", exact: true }).click();
    const select = page.getByLabel(/^Mágiaút/);
    const paths = wild ? ["wild"] : ["sacred", "free"];
    assert.deepEqual(await select.locator("option").evaluateAll(options => options.map(o => o.value)), paths);
    for (const path of paths) {
      const [className, title] = layouts[path];
      await select.selectOption(path);
      const workshop = page.locator(`.mw[data-path="${path}"]`);
      const layout = workshop.locator(className);
      await layout.getByRole("heading", { name: title, exact: true }).waitFor();
      assert.equal(await workshop.locator(Object.values(layouts).map(([c]) => c).join(",")).count(), 1);
      const fits = await layout.evaluate(node => {
        const selectors = "select, h2, h3, dt, dd, summary, button";
        return Array.from(node.querySelectorAll(selectors)).filter(el => el.getClientRects().length)
          .filter(el => {
            const rect = el.getBoundingClientRect();
            return rect.left < -1 || rect.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 2;
          }).map(el => [el.tagName, el.textContent.trim().slice(0, 30), el.scrollWidth, el.clientWidth]);
      });
      assert.deepEqual(fits, [], `${path} vezérlő vagy felirat kilóg ${width} px-en`);
      assert.ok(await select.evaluate(el => {
        const ctx = document.createElement("canvas").getContext("2d");
        ctx.font = getComputedStyle(el).font;
        return el.clientWidth > ctx.measureText(el.selectedOptions[0].text).width + 20;
      }), path + " mágiaútnév");
      if (path === "sacred") {
        await layout.getByRole("heading", { name: "Yvorl" }).waitFor();
        const offerings = layout.locator(".sanctuary-offerings");
        const first = await offerings.locator("li strong").first().innerText();
        await offerings.getByRole("button", { name: "Következő" }).click();
        assert.notEqual(await offerings.locator("li strong").first().innerText(), first);
        await offerings.getByRole("button", { name: "Előző" }).click();
        await offerings.locator("li button").first().click();
        await workshop.locator(".mw-selected-detail").getByText(first, { exact: true }).first().waitFor();
        const reservations = layout.locator(".path-reservations");
        await reservations.getByText("1 Ep foglalás", { exact: true }).waitFor();
        await reservations.getByRole("button", { name: "Lánghívás" }).click();
        await workshop.locator(".mw-selected-detail").getByText("Lánghívás", { exact: true }).first().waitFor();
      } else {
        const effects = layout.locator(".mw-effects");
        await effects.getByText(path === "free" ? "Műhelypróba" : "Örvénypróba", { exact: true }).waitFor();
        assert.equal(await effects.getByText(path === "wild" ? "Műhelypróba" : "Örvénypróba", { exact: true }).count(), 0);
        if (path === "wild") {
          await layout.getByRole("heading", { name: "Esszenciakontroll-próba" }).waitFor();
          await effects.getByText(/túlcsordul/i).waitFor();
        } else {
          await layout.getByRole("heading", { name: "Saját hatás tervezése" }).waitFor();
          await layout.getByRole("heading", { name: "KM által elbírált hatások" }).waitFor();
        }
      }
      const list = workshop.locator(".mw-spells");
      await list.scrollIntoViewIfNeeded();
      assert.ok(await list.locator(".mw-row").count() > 5);
      await list.locator(".mw-row").last().scrollIntoViewIfNeeded();
      assert.ok(await list.locator(".mw-row").last().evaluate(el => {
        const box = el.getBoundingClientRect();
        return box.top < innerHeight && box.bottom > 0;
      }), path + " katalógus görgetése");
      assert.deepEqual(errors, []);
    }
    console.log(`${width} px · ${creation ? "karakteralkotás" : "betöltött karakterlap"} · ${paths.join(", ")} rendben`);
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    for (const width of [320, 390, 1440]) {
      for (const creation of [false, true]) for (const wild of [false, true]) await verify(browser, width, creation, wild);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
