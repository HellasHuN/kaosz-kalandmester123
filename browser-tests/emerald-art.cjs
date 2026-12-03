const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const [reference] = require("../public/test-characters.json");

async function verifyArtwork(images, expectedFiles) {
  const results = await images.evaluateAll(async nodes => Promise.all(nodes.map(async image => {
    image.loading = "eager";
    await image.decode();
    const response = await fetch(image.currentSrc);
    return { path: new URL(image.currentSrc).pathname, status: response.status,
      type: response.headers.get("content-type"), width: image.naturalWidth };
  })));
  assert.equal(results.length, expectedFiles.length);
  for (const image of results) {
    assert.match(image.path, /\/magic-emerald\/[^/]+\.webp$/);
    assert.equal(image.status, 200);
    assert.equal(image.type.split(";")[0], "image/webp");
    assert.ok(image.width > 0);
  }
  assert.deepEqual(results.map(image => image.path.split("/").pop()).sort(), [...expectedFiles].sort());
}

async function verify(browser, width, expectedFiles) {
  const page = await browser.newPage({ viewport: { width, height: width < 500 ? 844 : 900 } });
  page.setDefaultTimeout(8000);
  const click = name => page.getByRole("button", { name, exact: true }).click();
  try {
    await page.goto(process.env.PREVIEW_URL || "http://localhost:4173/");
    const draft = { ...reference, name: "Smaragd próba", playStatus: "draft",
      skills: { ...reference.skills, "Mágiahasználat (szabad)": 3 } };
    await page.evaluate(character => localStorage.setItem("kaosz-karakterek", JSON.stringify([character])), draft);
    await page.reload();
    await click("Szerkesztés");
    await click("Mágia");
    const form = page.getByLabel(/^Mágiaút/);
    await form.selectOption("free");
    const search = page.getByRole("searchbox", { name: "Varázslat keresése" });
    await search.fill("Növénykeresés");
    const row = page.getByRole("button", { name: /Növénykeresés/ });
    await verifyArtwork(row.locator("img"), ["novenykereses.webp"]);
    await row.click();
    await page.locator(".mw-selected-detail").waitFor();
    const detailImages = page.locator(".mw-selected-detail img");
    if (await detailImages.count()) await verifyArtwork(detailImages, ["novenykereses.webp"]);

    await form.selectOption("academic");
    await click("Smaragd");
    await verifyArtwork(page.locator(".air-spells img"), expectedFiles);
    await page.locator(".air-spells").getByRole("button", { name: /Növénykeresés/ }).click();
    await verifyArtwork(page.locator(".air-portrait"), ["novenykereses.webp"]);
    console.log(width + " px: creation/free aggregate and dedicated codex artwork verified");
  } finally {
    await page.close();
  }
}

(async () => {
  const { spells } = await import("../src/varazslatAdatok.js");
  const expected = spells.filter(spell => spell.codex === "Smaragd").map(spell => spell.id.slice(9) + ".webp");
  assert.equal(expected.length, 63);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--no-sandbox"] });
  try {
    for (const width of [320, 390, 1440]) await verify(browser, width, expected);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
