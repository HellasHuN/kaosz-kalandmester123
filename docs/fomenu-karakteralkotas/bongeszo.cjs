const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const output = __dirname;
const url = process.env.KAOSZ_PREVIEW_URL ?? 'http://127.0.0.1:4173/';
const saves = [
  { id: 'arthen', name: 'Váradi Arthen', race: 'Ember', age: '28', gender: 'Férfi', playStatus: 'playing',
    profession: 'Szabad kalandor', socialStatus: 'Közrendű', religion: 'Krónusza', birthplace: 'Répcevis',
    jp: 90, currentFp: 42, stats: [60, 55, 43, 62, 50], magic: { activeEp: 9, shield: 19 },
    equipment: { notes: 'A megőrzendő felszerelés.' }, skills: { Futás: 2, 'Esszenciapajzs-aktivizálás': 2 } },
  { id: 'eldariel', name: 'Eldariel', race: 'Elf', subrace: 'Erdei elf', age: '124', gender: 'Nő',
    playStatus: 'draft', profession: 'Vándormágus', stats: [45, 65, 65, 45, 50], jp: 8000,
    equipment: { notes: 'Örökség' }, magic: { shield: 7 }, skills: { Futás: 1 } },
  { id: 'gorak', name: 'Gorak', race: 'Ork', subrace: 'Hegyi ork', age: '32', gender: 'Férfi',
    profession: 'Zsoldos', stats: [65, 55, 40, 60, 50], jp: 200 },
];
const storageKey = 'kaosz-karakterek';
const report = (message) => process.stdout.write(message + '\n');

async function assertVisible(locator) {
  await locator.waitFor({ state: 'visible' });
}
async function assertLayout(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const images = await page.locator('.kn-screen img, .kn-sheet-intro img').evaluateAll((nodes) =>
    Promise.all(nodes.map(async (img) => { await img.decode(); return img.naturalWidth; })));
  assert.ok(images.every(Boolean));
}
async function screenshot(page, filename) {
  await assertLayout(page);
  await page.screenshot({ path: output + '/' + filename + '.png', fullPage: true, animations: 'disabled' });
}
async function approve(page, race, gender, age) {
  await page.getByLabel('Faj', { exact: true }).selectOption(race);
  await page.getByLabel('Nem', { exact: true }).selectOption(gender);
  await page.getByLabel('Életkor', { exact: true }).selectOption(age);
  await page.getByRole('button', { name: 'Jóváhagyás és tovább' }).click();
}
async function seeded(browser, viewport, isMobile = false) {
  const context = await browser.newContext({ viewport, isMobile, hasTouch: isMobile });
  await context.addInitScript(([key, data]) => {
    if (!localStorage.getItem('test-seeded')) {
      localStorage.setItem(key, JSON.stringify(data));
      localStorage.setItem('test-seeded', '1');
    }
  }, [storageKey, saves]);
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('dialog', (dialog) => dialog.accept());
  await page.goto(url);
  await assertVisible(page.getByRole('heading', { name: 'Főmenü', exact: true }));
  return { context, page, errors };
}
async function scenario(browser) {
  const { context, page, errors } = await seeded(browser, { width: 1366, height: 1000 });
  const heading = (name) => page.getByRole('heading', { name, exact: true });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const open = () => button('Új karakter létrehozása').click();
  const back = () => button('Vissza a főmenübe').click();
  const race = () => page.getByLabel('Faj', { exact: true });
  const gender = () => page.getByLabel('Nem', { exact: true });
  const age = () => page.getByLabel('Életkor', { exact: true });
  const listRow = (name) => page.getByRole('button', { name: new RegExp(name) });
  await screenshot(page, '01-fomenu-asztali');
  await page.getByRole('link', { name: 'Főmenü' }).click();
  await page.getByRole('link', { name: 'Karakterlap' }).click();
  assert.equal(new URL(page.url()).hash, '#kn-preview');
  const search = page.getByRole('searchbox');
  await search.fill('varadi kalandor');
  assert.equal(await page.locator('.kn-row').count(), 1);
  await assertVisible(page.getByText('42 / 60'));
  await page.getByText('Rövid adatok').click();
  assert.equal(await page.locator('.kn-details').getAttribute('open'), null);
  await page.getByText('Rövid adatok').click();
  await search.fill('ismeretlen');
  await assertVisible(page.getByText('Nincs találat.'));
  await button('Keresés törlése').click();
  assert.equal(await page.locator('.kn-row').count(), 3);
  report('PASS főmenü, portrék, navigáció, keresés, aktuális értékek, előnézet');

  await button('Szerkesztés').click();
  const name = page.getByPlaceholder('Karakter neve');
  await assertVisible(heading('Általános'));
  assert.equal(await name.inputValue(), 'Váradi Arthen');
  await name.fill('Váradi Arthen II.');
  await button('KARAKTER MENTÉSE').click();
  let stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey);
  assert.deepEqual(stored[0], { ...saves[0], name: 'Váradi Arthen II.' });
  await back();
  await listRow('Eldariel').click();
  await button('Szerkesztés').click();
  assert.equal(await page.getByLabel('Alfaj').inputValue(), 'Erdei elf');
  assert.equal(await age().inputValue(), '124');
  await button('Felszerelés').click();
  await assertVisible(page.getByText('Örökség', { exact: true }));
  await back();
  await listRow('Eldariel').click();
  await button('Betöltés').click();
  await assertVisible(page.getByText('Karakterlap • 1. oldal'));
  await assertVisible(page.getByText('Eldariel', { exact: true }));
  stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey);
  assert.deepEqual(stored[1], { ...saves[1], playStatus: 'playing' });
  await back();
  await listRow('Gorak').click();
  await button('Törlés').click();
  await button('Mégsem').click();
  await button('Törlés').click();
  await button('Igen, tovább').click();
  await button('Életben marad').click();
  await button('Bezárás').click();
  await assertVisible(listRow('Gorak'));
  await button('Törlés').click();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(), 0);
  await button('Törlés').click();
  await button('Igen, tovább').click();
  await button('Végleges törlés').click();
  await button('Bezárás').click();
  assert.equal(await listRow('Gorak').count(), 0);
  stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey);
  assert.equal(stored.length, 2);
  report('PASS szerkesztés és mezőmegőrzés, draft betöltése, kétlépcsős törlés és megszakítás');

  await button('Karakteralkotás').click();
  await back();
  await open();
  await button('Jóváhagyás és tovább').click();
  await assertVisible(page.getByText('Válassz fajt.'));
  await race().selectOption('Gilf');
  assert.deepEqual(await gender().locator('option').allTextContents(), ['Nincs megadva', 'Nő']);
  assert.equal(await age().locator('option').count(), 1101);
  await race().selectOption('Gennymanó');
  assert.deepEqual(await gender().locator('option').allTextContents(), ['Nincs elkülönült nem']);
  await race().selectOption('Elf');
  await gender().selectOption('Nő');
  await age().selectOption('124');
  await assertVisible(page.getByText('Válassz alfajt.'));
  await page.getByLabel('Alfaj').selectOption('Erdei elf');
  await race().selectOption('Félvér elf');
  assert.ok(await page.getByLabel('Első szülő faja').isDisabled());
  assert.equal(await page.getByLabel('Első szülő faja').inputValue(), 'Elf');
  assert.equal(await page.getByLabel('Második szülő faja').locator('option[value="Ogár"]').count(), 0);
  await page.getByLabel('Második szülő faja').selectOption('Gnóm');
  assert.equal(await age().locator('option').count(), 236);
  await age().selectOption('100');
  await assertVisible(page.getByText('A mágikus eredetet a Mesélőnek jóvá kell hagynia.'));
  await page.getByRole('checkbox', { name: 'A Mesélő jóváhagyta a mágikus eredetet' }).check();
  await button('Jóváhagyás és tovább').click();
  await assertVisible(heading('Általános'));
  await assertVisible(page.getByText('Elf / Gnóm', { exact: true }));
  await button("Karakteradatok szerkesztése").click();
  assert.equal(await age().inputValue(), '100');
  await back();

  await open();
  await race().selectOption('Ember');
  await gender().selectOption('Férfi');
  assert.equal(await age().locator('option').last().getAttribute('value'), '90');
  await age().selectOption('28');
  await screenshot(page, '02-nyitooldal-asztali');
  await button('Jóváhagyás és tovább').click();
  await assertVisible(heading('Általános'));
  await assertVisible(page.locator('.kn-sheet-intro').getByText('Ember · Férfi · 28 év'));
  await assertVisible(page.locator('.kn-sheet-overview').getByText('adultus'));
  await screenshot(page, '03-altalanos-asztali');
  await button("Karakteradatok szerkesztése").click();
  await name.fill('Teszt kalandor');
  await button('KARAKTER MENTÉSE').click();
  await back();
  await assertVisible(listRow('Teszt kalandor'));
  report('PASS új karakter, Gilf/Gennymanó, alfaj, vegyes vérvonal, korhatár, adatátadás és mentés');

  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload({ waitUntil: 'networkidle' });
  await assertVisible(heading('Főmenü'));
  await assertVisible(listRow('Teszt kalandor'));
  await assertLayout(page);
  await listRow('Teszt kalandor').click();
  await button('Betöltés').click();
  await assertVisible(page.getByText('Teszt kalandor', { exact: true }));
  await back();
  await open();
  await approve(page, 'Ember', 'Nő', '28');
  await assertVisible(heading('Általános'));
  assert.deepEqual(errors, []);
  report('PASS hálózat nélküli újratöltés, mentett karakter és karakteralkotás a produkciós buildben');
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.KAOSZ_CHROMIUM_PATH, headless: true });
  try {
    const empty = await browser.newPage({ viewport: { width: 320, height: 740 } });
    await empty.goto(url);
    await assertVisible(empty.getByText('Még nincs mentett karakter.'));
    assert.equal(await empty.getByRole('button', { name: 'Betöltés' }).count(), 0);
    await assertLayout(empty);
    await empty.close();
    report('PASS üres mentéslista, 320 képpontos viewport');
    await scenario(browser);
    const { context, page, errors } = await seeded(browser, { width: 390, height: 844 }, true);
    await screenshot(page, '04-fomenu-mobil');
    await page.getByRole('button', { name: 'Új karakter létrehozása' }).click();
    await page.getByLabel('Faj', { exact: true }).selectOption('Ember');
    await page.getByLabel('Nem', { exact: true }).selectOption('Férfi');
    await page.getByLabel('Életkor', { exact: true }).selectOption('28');
    await screenshot(page, '05-nyitooldal-mobil');
    await page.getByRole('button', { name: 'Jóváhagyás és tovább' }).click();
    await assertVisible(page.getByRole('heading', { name: 'Általános', exact: true }));
    await screenshot(page, '06-altalanos-mobil');
    assert.deepEqual(errors, []);
    await context.close();
    report('PASS 1366×1000 képpontos asztali és 390×844 képpontos mobil viewport, hat Chromium PNG');
  } finally { await browser.close(); }
})().catch((error) => { process.stderr.write(error.stack + '\n'); process.exitCode = 1; });
