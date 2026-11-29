const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");

const url = process.env.EMERALD_URL ?? "http://127.0.0.1:5173/smaragd.html";
const endpoint = process.env.CHROMIUM_DEBUG ?? "http://127.0.0.1:9222";
const directory = path.resolve(__dirname, "../docs/screenshots");

async function run() {
  const response = await fetch(endpoint + "/json/new?about:blank", { method: "PUT" });
  const tab = await response.json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(resolve => ws.addEventListener("open", resolve, { once: true }));
  let sequence = 0;
  const callbacks = new Map();
  ws.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    const callback = callbacks.get(message.id);
    if (!callback) return;
    callbacks.delete(message.id);
    if (message.error) callback.reject(new Error(message.error.message));
    else callback.resolve(message.result);
  });
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      callbacks.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const response = await send("Runtime.evaluate", { expression, returnByValue: true });
    if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description);
    return response.result.value;
  }
  async function until(expression) {
    for (let i = 0; i < 80; i++) {
      if (await evaluate(expression)) return;
      await new Promise(resolve => setTimeout(resolve, 125));
    }
    throw new Error("Chromium assertion timed out: " + expression);
  }
  const click = label => evaluate(`[...document.querySelectorAll('button')].find(button => button.textContent.trim() === ${JSON.stringify(label)}).click()`);
  const change = (selector, value) => evaluate(`(() => {
    const field = document.querySelector(${JSON.stringify(selector)});
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, ${JSON.stringify(value)});
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  try {
    await send("Page.enable");
    await fs.mkdir(directory, { recursive: true });
    for (const [name, width, height] of [["asztali", 1440, 900], ["mobil", 390, 844]]) {
      async function screenshot(state) {
        assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"));
        const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
        await fs.writeFile(path.join(directory, name + "-" + state + ".png"), Buffer.from(data, "base64"));
      }
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      await send("Page.navigate", { url });
      await until("document.querySelectorAll('aside button').length === 63");
      await screenshot("01-kodex");
      if (name === "asztali") {
        for (let index = 0; index < 63; index++) {
          const selected = await evaluate(`(() => {
            const button = document.querySelectorAll('aside button')[${index}];
            button.click();
            return button.lastElementChild.firstChild.textContent;
          })()`);
          await until(`document.querySelector('.spell-title h2').textContent === ${JSON.stringify(selected)}`);
          assert.ok(await evaluate("document.querySelector('.spell-effect').textContent.length > 0"));
          assert.equal(await evaluate("document.querySelectorAll('.facts dd').length"), 8);
          await click("Elvarázsol");
          await until("!!document.querySelector('.cast .cost')");
          await click("Mégsem");
          await until("!document.querySelector('.cast')");
        }
      }
      await change(".search input", "növény");
      await until("document.querySelectorAll('aside button').length === 4");
      await screenshot("02-lista");
      await change(".search input", "Növénykeresés");
      await until("document.querySelectorAll('aside button').length === 1");
      await screenshot("03-adatlap");
      async function cast(value) {
        await click("Elvarázsol");
        await until("!!document.querySelector('[role=dialog]')");
        await evaluate("document.querySelector('.cast input[type=checkbox]').click()");
        await change(".cast select", "manual");
        await change(".cast input[inputmode=numeric]", value);
        await until("!document.querySelector('.cast button[type=submit],.cast button:last-child').disabled");
        return click("Varázslás indítása");
      }
      await click("Elvarázsol");
      await until("!!document.querySelector('[role=dialog]')");
      await screenshot("04-varazslas");
      await click("Mégsem");
      await cast("05");
      await until("document.querySelector('.result')?.textContent.includes('Sikeres varázslás')");
      assert.equal(await evaluate("document.querySelector('.resources dd').textContent"), "145");
      await screenshot("05-siker");
      await cast("00");
      await until("document.querySelector('.result')?.textContent.includes('Fatális rontás')");
      assert.equal(await evaluate("document.querySelector('.resources dd').textContent"), "140");
      await screenshot("06-kudarc");
      await click("Varázskönyv");
      await until("document.querySelectorAll('.log').length === 2");
      await screenshot("08-varazskonyv");
      await click("KM-panel");
      await until("document.querySelectorAll('.log').length === 1");
      await screenshot("07-km-panel");
      await click("Mentés");
      await click("Visszatöltés");
      await until("document.querySelector('.resources dd').textContent === '140'");
      await change("nav select", "sacred");
      await click("Varázslatok");
      await click("Elvarázsol");
      await until("document.querySelector('.cast').textContent.includes('étel- és italáldozat')");
      await evaluate("document.querySelectorAll('.cast input[type=checkbox]').forEach(input => input.click())");
      await click("Kikérés rögzítése");
      await until("document.querySelector('.resources div:nth-child(3) dd').textContent === '145'");
      assert.equal(await evaluate("document.querySelector('.resources dd').textContent"), "150");
      await change(".cast select", "gm");
      await click("Varázslás indítása");
      await until("document.querySelector('.resources dd').textContent === '145'");
      assert.equal(await evaluate("document.querySelector('.resources div:nth-child(3) dd').textContent"), "145");
      await evaluate("localStorage.removeItem('kaosz.smaragd.v1')");
      console.log(name + ": 63 bejegyzés, keresés, kézi siker és fatális rontás, mentés és KM-napló.");
    }
  } finally {
    ws.close();
    await fetch(endpoint + "/json/close/" + tab.id);
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
