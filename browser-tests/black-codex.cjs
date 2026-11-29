const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const base = process.env.CODEX_PREVIEW_URL || 'http://127.0.0.1:4175';
const destination = path.join(__dirname, '../docs/screenshots');

async function run() {
  const { formulas } = await import('../src/fekete-kodex/catalog.js');
  const { fpLabel, freshCharacter, parameterDefaults, parameterFields, quote } = await import('../src/fekete-kodex/rules.js');
  const systemChromium = process.env.CHROMIUM_PATH || '/usr/bin/chromium';
  const executablePath = await fs.access(systemChromium).then(() => systemChromium, () => undefined);
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox'],
  });
  const errors = [];
  let checks = 0;
  try {
    await fs.mkdir(destination, { recursive: true });
    for (const [device, viewport] of [['asztali', { width: 1440, height: 900 }], ['mobil', { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport, deviceScaleFactor: 1, acceptDownloads: true });
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
      await page.goto(base + '/fekete-kodex.html', { waitUntil: 'networkidle' });
      const screen = async name => {
        await page.screenshot({ path: path.join(destination, device + '-' + name + '.png') });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, name + ' túlcsordulás');
      };
      const tab = name => page.getByRole('navigation').getByRole('button', { name, exact: true });
      const search = page.getByRole('textbox', { name: 'Keresés név szerint' });
      const group = page.getByLabel('Varázslatcsoport');
      const row = name => page.getByRole('button', { name: new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first();
      const choose = async name => {
        if (await page.getByRole('button', { name: '← Varázslatlista' }).isVisible()) await page.getByRole('button', { name: '← Varázslatlista' }).click();
        await search.fill(name);
        await row(name).click();
      };
      const showCaster = async () => {
        await page.getByRole('button', { name: 'Elvarázsol' }).click();
        return page.getByRole('dialog');
      };
      async function manual(face) {
        const dialog = await showCaster();
        await dialog.getByLabel('Kézi dobás').check();
        await dialog.getByLabel('Dobás (01–99, 00)').fill(face);
        await dialog.getByLabel('A formula leírásában szereplő feltételeket ellenőriztem.').check();
        await dialog.getByRole('button', { name: 'Varázslás indítása' }).click();
      }
      await page.getByRole('heading', { name: 'Fekete kódex', exact: true }).waitFor();
      assert.equal(await page.locator('.spell-row').count(), 86);
      await screen('01-teljes-kodex');
      for (const [key, count] of [['diabolika', 13], ['rontásmágia', 14], ['vérmágia', 16], ['méregmágia', 8], ['nekromancia', 35]]) {
        await group.selectOption(key);
        assert.equal(await page.locator('.spell-row').count(), count);
        checks++;
      }
      await screen('02-varazslatlista');
      await group.selectOption('');
      await search.fill('lelek elhivasa');
      assert.equal(await page.locator('.spell-row').count(), 1);
      if (device === 'asztali') {
        for (const spell of formulas) {
          await choose(spell.name);
          assert.equal(await page.locator('.detail h2').textContent(), spell.name);
          assert.equal(await page.locator('.description').textContent(), spell.description);
          if (!spell.evilPrayer) {
            const dialog = await showCaster();
            assert.equal(await dialog.getByRole('heading', { name: 'Varázslás – ' + spell.name }).count(), 1);
            const values = parameterDefaults(spell);
            const character = freshCharacter();
            const assertCosts = async () => {
              const expected = quote(spell, values, character);
              assert.deepEqual(await dialog.locator('.cost-panel b').allTextContents(),
                [expected.ep + ' Ep', fpLabel(expected.fp) + ' Fp'], spell.name);
            };
            await assertCosts();
            const field = parameterFields(spell)[0];
            if (field) {
              const value = field.options?.at(1)?.[0] ?? field.min + 1;
              values[field.key] = value;
              const control = dialog.getByLabel(field.label, { exact: true });
              if (field.options) await control.selectOption(String(value));
              else await control.fill(String(value));
              await assertCosts();
            }
            await dialog.getByRole('button', { name: 'Mégsem' }).click();
          }
          checks++;
        }
      }
      await choose('Lélek elhívása');
      await screen('03-adatlap');
      const dialog = await showCaster();
      assert.match(await dialog.locator('.cost-panel').innerText(), /10 Ep/);
      await screen('04-varazslasi-panel');
      await dialog.getByRole('button', { name: 'Mégsem' }).click();
      assert.match(await page.locator('.resources').innerText(), /170/);
      await manual('02');
      assert.match(await page.locator('.result').innerText(), /Sikeres varázslás/);
      await screen('05-sikeres-varazslas');
      await page.getByRole('button', { name: 'Eredmény bezárása' }).click();
      await manual('00');
      assert.match(await page.locator('.result').innerText(), /Fatális rontás/);
      await screen('06-sikertelen-varazslas');
      await page.getByRole('button', { name: 'Eredmény bezárása' }).click();
      await tab('Varázskönyv').click();
      assert.equal(await page.locator('.journal-entry').count(), 2);
      await screen('07-varazskonyv');
      await tab('Szabályok').click();
      await page.getByLabel('Helyi KM szerepkör').check();
      await tab('KM-panel').click();
      assert.equal(await page.locator('.journal-entry').count(), 2);
      await screen('08-km-panel');
      await page.getByLabel('Sorsdobás (01–99, 00)').fill('45');
      await page.getByLabel('Indoklás és következmény').first().fill('A sorsdobás eredménye rögzítve.');
      await page.getByRole('button', { name: 'Elbírálás mentése' }).first().click();
      assert.equal(await page.locator('.journal-entry').count(), 1);
      await tab('Szabályok').click();
      const savePromise = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Mentés exportálása' }).click();
      const save = await savePromise;
      const savePath = await save.path();
      await page.getByRole('button', { name: 'Tesztkarakter visszaállítása' }).click();
      await page.locator('input[type=file]').setInputFiles(savePath);
      await page.getByText('Mentés betöltve.', { exact: false }).waitFor();
      await page.reload({ waitUntil: 'networkidle' });
      await tab('Varázskönyv').click();
      assert.equal(await page.locator('.journal-entry').count(), 2);
      await tab('Szabályok').click();
      await page.getByLabel('Mágiaút').selectOption('sacred');
      await tab('Varázslatok').click();
      await choose('Lélek elhívása');
      const sacred = await showCaster();
      await sacred.getByRole('button', { name: 'Varázslatkérő ima' }).click();
      await sacred.getByLabel('Kézi dobás').check();
      await sacred.getByLabel('Dobás (01–99, 00)').fill('02');
      await sacred.getByLabel('A formula leírásában szereplő feltételeket ellenőriztem.').check();
      await sacred.getByRole('button', { name: 'Varázslás indítása' }).click();
      assert.match(await page.locator('.result').innerText(), /Célszám 96/);
      await page.getByRole('button', { name: 'Eredmény bezárása' }).click();
      await choose('Könyörgés gonosz istenekhez');
      const prayer = await showCaster();
      assert.match(await prayer.locator('.cost-panel').innerText(), /0 Ep/);
      await prayer.getByRole('button', { name: 'Mégsem' }).click();
      await tab('Szabályok').click();
      await page.getByLabel('Mágiaút').selectOption('academic');
      await page.getByLabel('Helyi KM szerepkör').check();
      await tab('Varázslatok').click();
      await choose('Lélek megkötése');
      const bind = await showCaster();
      await bind.getByLabel('A kötés hatóideje').selectOption('8');
      assert.match(await bind.locator('.cost-panel').innerText(), /80 Ep[\s\S]*80 Fp/);
      await bind.getByLabel('Dobás nélkül').check();
      await bind.getByLabel('A formula leírásában szereplő feltételeket ellenőriztem.').check();
      await bind.getByRole('button', { name: 'Varázslás indítása' }).click();
      assert.match(await page.locator('.result').innerText(), /100 év/);
      await page.getByRole('button', { name: 'Eredmény bezárása' }).click();
      await choose('Lélek elhívása');
      const interrupted = await showCaster();
      await interrupted.getByLabel('A formula leírásában szereplő feltételeket ellenőriztem.').check();
      await interrupted.getByRole('button', { name: 'Elmondás megkezdése, majd megszakítása' }).click();
      assert.match(await page.locator('.result').innerText(), /Megszakított varázslás/);
      await page.getByRole('button', { name: 'Eredmény bezárása' }).click();
      await page.evaluate(() => { Math.random = () => 0.01; });
      const automatic = await showCaster();
      await automatic.getByLabel('A formula leírásában szereplő feltételeket ellenőriztem.').check();
      await automatic.getByRole('button', { name: 'Varázslás indítása' }).click();
      assert.match(await page.locator('.result').innerText(), /Dobás 02/);
      checks += 16;
      console.log(device + ': keresés, listák, varázslás, mentés, KM és ' + (device === 'asztali' ? '86 adatlap' : 'mobil elrendezés') + ' rendben');
      await page.close();
    }
    assert.deepEqual(errors, []);
    console.log(checks + ' Chromium-ellenőrzés, 0 hiba, 16 PNG');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
