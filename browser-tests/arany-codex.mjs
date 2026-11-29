import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { setTimeout as pause } from "node:timers/promises";

const dir = await mkdtemp(join(tmpdir(), "arany-chromium-"));
const chrome = spawn(process.env.CHROMIUM ?? "chromium", [
  "--headless=new", "--no-sandbox", "--disable-dev-shm-usage", "--remote-debugging-port=0",
  `--user-data-dir=${dir}`, "about:blank",
], { stdio: "ignore" });
const target = process.env.ARANY_URL ?? "http://127.0.0.1:5173/arany-kodex.html";
const screenshots = process.env.ARANY_SCREENSHOTS ?? "docs/screenshots";
await mkdir(screenshots, { recursive: true });
let socket;
let checks = 0;

try {
  let endpoint;
  for (let i = 0; i < 50 && !endpoint; i += 1) {
    await pause(100);
    try { endpoint = (await readFile(join(dir, "DevToolsActivePort"), "utf8")).split("\n")[0]; } catch { /* Startup. */ }
  }
  assert.ok(endpoint, "Chromium DevTools started");
  const tabs = await fetch(`http://127.0.0.1:${endpoint}/json/list`).then(response => response.json());
  socket = new WebSocket(tabs.find(tab => tab.type === "page").webSocketDebuggerUrl);
  await once(socket, "open");
  let sequence = 0;
  const pending = new Map();
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    const callback = pending.get(message.id);
    if (!callback) return;
    pending.delete(message.id);
    if (message.error) callback.reject(new Error(message.error.message));
    else callback.resolve(message.result);
  });
  const cdp = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const run = async expression => {
    const response = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    assert.ok(!response.exceptionDetails, response.exceptionDetails?.exception?.description);
    return response.result.value;
  };
  const wait = async expression => {
    for (let i = 0; i < 60; i += 1) {
      try {
        if (await run(expression)) return;
      } catch (error) {
        if (!/Inspected target navigated|Execution context was destroyed|Cannot find context/u.test(error.message)) throw error;
      }
      await pause(50);
    }
    assert.fail(expression);
  };
  const reload = async () => {
    const start = await run("performance.timeOrigin");
    await cdp("Page.reload");
    await wait(`performance.timeOrigin !== ${start} && document.readyState === 'complete'`);
  };
  const check = async expression => {
    await wait(expression);
    checks += 1;
  };
  const select = (label, value) => run(`(() => {
    const e = document.querySelector('[aria-label="${label}"]');
    e.value = ${JSON.stringify(value)};
    e.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  const fill = (selector, value) => run(`(() => {
    const input = document.querySelector(${JSON.stringify(selector)});
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,${JSON.stringify(String(value))});
    input.dispatchEvent(new Event('input',{bubbles:true}));
  })()`);
  const click = selector => run(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const button = label => run(`[...document.querySelectorAll('button')].find(e => e.textContent.trim() === ${JSON.stringify(label)}).click()`);
  const scroll = selector => run(selector ? `document.querySelector('${selector}').scrollIntoView({block:'start'})` : "window.scrollTo(0,0)");
  const choose = id => click(`[data-spell="${id}"]`);
  const start = async () => {
    await click("dialog .confirm input");
    await button("Varázslás indítása");
    await check("document.body.innerText.includes('megkezdődött')");
  };
  const cast = async roll => {
    await click(".cast");
    await check("document.querySelector('dialog')?.open");
    await button("Igen · kézi");
    await fill('[aria-label="Fizikai k100 eredménye"]', roll);
    await start();
    await button("Próba feloldása");
    await wait("!document.querySelector('dialog')");
  };
  const spells = {
    "tundertuz": "6", "lathatatlansag": "10", "lathatatlansag-erzekelese": "20", "illatorgia": "5",
    "langolo-runa": "10", "buzfal": "5", "fenytores": "18", "illuzio-erzekelese": "25", "orzo-rem": "30", "arnyektolvaj": "40",
  };

  for (const [size, width, height] of [["1440x900", 1440, 900], ["390x844", 390, 844]]) {
    const shot = async (name, selector) => {
      await scroll(selector);
      await pause(120);
      const { data } = await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      const png = Buffer.from(data, "base64");
      assert.equal(png.readUInt32BE(16), width);
      assert.equal(png.readUInt32BE(20), height);
      await writeFile(join(screenshots, `arany-${size}-${name}.png`), png);
    };
    await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 });
    const before = await run("performance.timeOrigin");
    await cdp("Page.navigate", { url: target });
    await wait(`performance.timeOrigin !== ${before} && document.readyState === 'complete'`);
    await check("document.querySelectorAll('[data-spell]').length === 10");
    await run("localStorage.clear()");
    await reload();
    await check("document.querySelectorAll('[data-spell]').length === 10");
    await check("document.documentElement.scrollWidth === document.documentElement.clientWidth");
    await check("[...document.images].every(i => i.complete && i.naturalWidth > 0)");
    await shot("01-kodex");
    await select("Illúzió típusa", "Mentális illúzió");
    await check("document.querySelectorAll('[data-spell]').length === 3");
    await shot("02-lista", ".toolbar");
    await select("Illúzió típusa", "");
    await choose("illuzio-erzekelese");
    await shot("03-adatlap", ".detail");
    await choose("lathatatlansag");
    await click(".cast");
    await check("document.querySelector('dialog')?.open && document.querySelector('.cost strong').textContent === '10 Ep'");
    await shot("04-varazslas");
    await button("Mégsem");
    for (const [id, cost] of Object.entries(spells)) {
      await choose(id);
      await click(".cast");
      await check(`document.querySelector('.cost strong')?.textContent === '${cost} Ep'`);
      await check("document.querySelector('.detail .facts').children.length === 6");
      await button("Mégsem");
    }
    await fill('input[type="search"]', "fenyto");
    await check("document.querySelectorAll('[data-spell]').length === 1 && document.querySelector('[data-spell]').dataset.spell === 'fenytores'");
    await fill('input[type="search"]', "");
    await select("Illúzió típusa", "Mentális illúzió");
    await check("document.querySelectorAll('[data-spell]').length === 3");
    await select("Illúzió típusa", "none");
    await check("document.querySelectorAll('[data-spell]').length === 2");
    await select("Illúzió típusa", "");
    await choose("lathatatlansag");
    await cast("10");
    await check("document.querySelector('.result.success')?.textContent.includes('10 Ep')");
    await shot("05-siker", ".result");
    await cast("98");
    await check("document.querySelector('.result.failure')?.textContent.includes('98')");
    await shot("06-kudarc", ".result");
    await choose("fenytores");
    await select("Mágiaforma", "sacred");
    await button("Kikérem");
    await click("dialog .confirm input");
    await button("Formula kikérése");
    await check("document.querySelector('.resources').innerText.includes('112')");
    await cast("00");
    await check("document.querySelector('.result.failure').textContent.includes('Sorsdobás')");
    await button("Varázskönyv és KM");
    await check("document.querySelector('.ledger').textContent.includes('KM-re vár')");
    await shot("07-konyv-es-km", ".ledger");
    if (width === 390) await shot("08-km-panel", ".ledger > :nth-child(2)");
    await reload();
    await check("document.querySelector('.result.failure')?.textContent.includes('Fatális rontás')");
    await choose("illatorgia");
    await click(".cast");
    await button("Nem · KM");
    await start();
    await button("Próba feloldása");
    await check("document.querySelector('.result.success')?.textContent.includes('Illatorgia')");
    await click(".cast");
    await start();
    await button("Megszakítás");
    await check("document.querySelector('.result.failure')?.textContent.includes('Megszakított')");
    await check("document.documentElement.scrollWidth === document.documentElement.clientWidth");
    await run("Math.random = () => 0.09");
    await click(".cast");
    await start();
    await button("Próba feloldása");
    await check("document.querySelector('.result.success')?.textContent.includes('10 / 99')");
    await check("performance.getEntriesByType('resource').every(entry => new URL(entry.name).origin === location.origin)");
    const saved = await run("localStorage.getItem('kaosz.arany.v1')");
    await button("Varázskönyv és KM");
    await run(`(() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([${JSON.stringify(saved)}], 'arany-kodex-mentes.json', { type:'application/json' }));
      const input = document.querySelector('input[type=file]');
      input.files = transfer.files;
      input.dispatchEvent(new Event('change',{bubbles:true}));
    })()`);
    await check("document.querySelector('.notice')?.textContent.includes('visszatöltve')");
    await check("document.querySelector('.ledger ol').children.length === 6");
    await button("Varázslatok");
    // Isolated spell attempts keep the fixture's active Ep within the normal limits.
    for (const [id, cost] of Object.entries(spells)) {
      await run("localStorage.clear()");
      await reload();
      await check("document.querySelectorAll('[data-spell]').length === 10 && !document.querySelector('.result')");
      await choose(id);
      await cast("10");
      await check(`document.querySelector('.result.success')?.textContent.includes('${cost} Ep')`);
    }
    console.log(`${size}: varázslatok, költségek, keresés, szűrők, próba, szakrális foglalás, napló és visszatöltés rendben`);
  }
  console.log(`${checks} böngészős ellenőrzés sikeres.`);
} finally {
  socket?.close();
  chrome.kill();
  await once(chrome, "exit").catch(() => {});
  await rm(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 });
}
