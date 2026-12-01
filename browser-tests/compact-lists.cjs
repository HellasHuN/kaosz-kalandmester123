const assert = require("node:assert/strict");
const { mkdir } = require("node:fs/promises");
const { join } = require("node:path");
const { chromium } = require("playwright-core");
const [mage] = require("../public/test-characters.json");
const url = process.env.PREVIEW_URL ?? "http://127.0.0.1:18715/";
const codices = ["Összesített kódex", "Kódexfüggetlen", "Skarlát", "Azúr", "Alabástrom", "Gránit", "Smaragd", "Fekete", "Ezüst", "Kígyókő", "Arany"];

async function verify(browser, width, height) {
  const mobile = width < 500;
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const skills = Object.fromEntries(["Atlétika", "Akrobatika", "Észlelés", "Rejtőzés", "Lopakodás", "Zárnyitás",
    "Csapdakezelés", "Kereskedelem", "Meggyőzés", "Birkózás", "Úszás", "Álcázás", "Információgyűjtés",
    "Lélektan", "Nyomkövetés", "Vadászat", "Elsősegély", "Túlélés", "Pajzshasználat", "Méregismeret"].map((name, index) => [name, index % 4 + 1]));
  const character = { ...mage, skills: { ...mage.skills, ...skills }, skillNotes: { Atlétika: "Gyakorlás a táborban" },
    equipment: { items: Array.from({ length: 18 }, (_, index) => ({ id: `item-${index}`,
      catalogId: index % 2 ? "gear-faklya" : "jidori-csillag", equipped: index < 3, quantity: index + 1, values: {},
      note: index === 3 ? "Tartalék a zsákban" : "" })) } };
  await page.goto(url);
  await page.evaluate(value => localStorage.setItem("kaosz-karakterek", JSON.stringify([value])), character);
  await page.reload();
  const button = (name, scope = page) => scope.getByRole("button", { name, exact: true });
  await button("Betöltés").click();
  const nav = page.getByRole("navigation", { name: "Karakterlap oldalai" });
  const screenshot = async (name, target) => {
    if (!process.env.SCREENSHOT_DIR) return;
    await target.evaluate(node => window.scrollBy(0, node.getBoundingClientRect().top - 52));
    const dir = join(process.env.SCREENSHOT_DIR, `${width}x${height}`);
    await mkdir(dir, { recursive: true });
    await page.screenshot({ path: join(dir, name + ".png"), animations: "disabled" });
  };
  const fit = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  async function scrollList(list) {
    await list.scrollIntoViewIfNeeded();
    assert.ok(await list.evaluate(node => node.scrollHeight > node.clientHeight));
    if (mobile) {
      const { x, y, width, height } = await list.boundingBox();
      const point = { x: Math.round(x + width / 2), y: Math.round(y + height * .72) };
      const client = await page.context().newCDPSession(page);
      await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
      for (let dy = 16; dy <= 96; dy += 16) {
        await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ ...point, y: point.y - dy }] });
      }
      await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await client.detach();
    } else {
      await list.hover();
      await page.mouse.wheel(0, 140);
    }
    await list.evaluate(node => new Promise((resolve, reject) => {
      const deadline = performance.now() + 1800;
      function check() {
        if (node.scrollTop > 0) return resolve();
        if (performance.now() > deadline) return reject(new Error("A lista nem görgethető"));
        requestAnimationFrame(check);
      }
      check();
    }));
    await list.evaluate(node => { node.scrollTop = 0; });
  }
  await button("Jártasságok", nav).click();
  const skillsList = page.locator(".skill-table");
  assert.equal(await page.getByRole("searchbox", { name: "Jártasság keresése" }).count(), 0);
  await scrollList(skillsList);
  await screenshot("01-jartassagok", skillsList);
  const skill = skillsList.locator("button.kaosz-row").filter({ hasText: "Atlétika" });
  assert.equal(await skill.evaluate(node => getComputedStyle(node).borderImageSource), "none");
  await skill.click();
  assert.equal(await skill.getAttribute("aria-expanded"), "true");
  await button("Jártasságkatalógus").click();
  await page.getByRole("searchbox", { name: "Jártasság keresése" }).fill("Úszás");
  await page.locator(".kaosz-catalog button").filter({ hasText: "Úszás" }).first().click();
  assert.ok(await fit());

  await button("Felszerelés", nav).click();
  const equipment = page.getByRole("region", { name: "Hordozott tárgyak listája" });
  assert.equal(await page.getByRole("searchbox", { name: "Felszerelés keresése" }).count(), 0);
  await button("Felszereléskatalógus").click();
  await page.getByRole("searchbox", { name: "Felszerelés keresése" }).fill("fáklya");
  await button("Felszereléskatalógus").click();
  assert.equal(await page.getByRole("searchbox", { name: "Felszerelés keresése" }).count(), 0);
  await scrollList(equipment);
  await screenshot("02-felszereles", equipment);
  const item = equipment.locator("details").first();
  await equipment.locator("button.eq-row-title").first().click();
  assert.equal(await item.getAttribute("open"), "");
  assert.ok(await fit());

  await button("Felszereléskatalógus").click();
  await button("Felszereléskódex megnyitása").click();
  const catalogDialog = page.getByRole("dialog", { name: "Felszerelés panel" });
  const catalogList = catalogDialog.locator(".eq-catalog");
  assert.ok(await catalogList.evaluate(node => node.scrollHeight > node.clientHeight));
  if (mobile) assert.equal(await catalogList.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(" ").length), 1);
  assert.equal(await catalogList.locator("button").first().evaluate(node => getComputedStyle(node).borderImageSource), "none");
  await screenshot("02b-felszereleskatalogus", catalogDialog);
  await catalogDialog.getByRole("searchbox").fill("mellvert");
  await catalogDialog.getByRole("button", { name: /^Mellvért/ }).click();
  await catalogDialog.getByRole("heading", { name: "Mellvért (fém)" }).waitFor();
  await catalogDialog.getByLabel("Panel bezárása").click();

  await button("Mágia", nav).click();
  const strip = page.getByRole("navigation", { name: "Kódexek" });
  assert.ok(await strip.evaluate(node => node.scrollWidth > node.clientWidth));
  assert.ok(await strip.locator(".mw-codex-label").evaluateAll(labels => labels.every(label => {
    const rect = label.getBoundingClientRect();
    const box = label.closest("button").getBoundingClientRect();
    return label.scrollWidth <= label.clientWidth + 1 && rect.left >= box.left && rect.right <= box.right;
  })));
  for (const [index, name] of codices.entries()) {
    await button(name, strip).click();
    const list = page.getByRole("list", { name: "Varázslatok", exact: true });
    const dimensions = await list.evaluate(node => ({ height: node.clientHeight, row: node.firstElementChild.offsetHeight, count: node.children.length }));
    assert.ok(dimensions.count > 5 && dimensions.height / dimensions.row >= 5 && dimensions.height / dimensions.row < 6, name);
    if (index === 0 || index === 4) await scrollList(list);
    await list.locator("button").first().click();
    if (!index) await page.locator(".mw-selected-detail").waitFor();
    else await page.locator(".air-details").waitFor();
    if (name === "Kódexfüggetlen") {
      const backgrounds = await page.locator(".air-codex").evaluate(node => [node, node.querySelector(".air-mast")]
        .map(part => getComputedStyle(part).backgroundImage.match(/url\("([^"]+)"\)/)?.[1]));
      assert.ok(backgrounds[0] && backgrounds[1] && backgrounds[0] !== backgrounds[1]);
      for (const source of backgrounds) assert.ok((await page.request.get(source)).ok(), source);
      await screenshot("03b-kodexfuggetlen-fejlec", page.locator(".air-mast"));
    }
    assert.ok(await fit(), name);
    await screenshot(`03-${String(index).padStart(2, "0")}-${name}`, list);
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(`Kompakt listák PASS ${width}×${height}`);
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
  try {
    for (const size of [[390, 844], [1440, 900]]) await verify(browser, ...size);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
