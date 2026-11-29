import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { formulas } from '../src/granit/rules.js';

const address = process.env.GRANIT_URL ?? 'http://127.0.0.1:5173/granit.html';
const screenshots = 'docs/screenshots';
await mkdir(screenshots,{recursive:true});

async function browser(width,height,kind) {
  const profile = await mkdtemp(join(tmpdir(),'granit-chromium-'));
  const chromium = spawn(process.env.CHROMIUM ?? 'chromium', ['--headless','--no-sandbox','--disable-dev-shm-usage',
    '--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:['ignore','ignore','pipe']});
  let socket;
  try {
    const endpoint = await new Promise((resolve,reject) => {
      const timer=setTimeout(()=>reject(new Error('Chromium nem indult el időben')),10000);
      chromium.once('error',reject);
      chromium.stderr.on('data',chunk => {
        const match=String(chunk).match(/DevTools listening on ws:\/\/([^/]+)/);
        if(match){clearTimeout(timer);resolve(match[1]);}
      });
    });
    const [page] = await fetch(`http://${endpoint}/json/list`).then(response=>response.json());
    socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
    const calls = new Map();
    const errors = [];
    let nextId=0;
    socket.onmessage = msg => {
      const event=JSON.parse(msg.data);
      if(event.method==='Runtime.exceptionThrown') errors.push(event.params.exceptionDetails);
      const call=calls.get(event.id);
      if (!call) return;
      calls.delete(event.id);
      if (event.error) call.reject(new Error(event.error.message));
      else call.resolve(event.result);
    };
    const send=(method,params={})=>new Promise((resolve,reject)=>{
      const id=++nextId;calls.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));
    });
    const js=async expression=>{
      const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
      if(result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? expression);
      return result.result.value;
    };
    async function until(expression) {
      for(let attempt=0;attempt<80;attempt++){if(await js(`Boolean(${expression})`))return;await pause(40);}
      throw Error(`${kind}: ${expression}`);
    }
    const click=async selector=>{ await until(`!!document.querySelector(${JSON.stringify(selector)})`);
      await js(`document.querySelector(${JSON.stringify(selector)}).click()`);await pause(65); };
    const byText=async text=>{
      const expression=`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(text)} && !b.disabled)`;
      await until(`!!(${expression})`);await js(`(${expression}).click()`);await pause(60);
    };
    const fill=async (selector,value)=>{
      await js(`(() => {
        const el=document.querySelector(${JSON.stringify(selector)});
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,${JSON.stringify(value)});
        el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
      })()`);await pause(60);
    };
    const capture=async (prefix,selector)=>{
      if(selector && kind==='mobil') await js(`document.querySelector('${selector}').scrollIntoView({block:'start'})`);
      await pause(170);
      assert.equal(await js('document.documentElement.scrollWidth <= innerWidth'),true,`Túlcsordulás: ${kind} ${prefix}`);
      const {data}=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});
      const buffer=Buffer.from(data,'base64');
      assert.equal(buffer.readUInt32BE(16),width);
      assert.equal(buffer.readUInt32BE(20),height);
      await writeFile(join(screenshots,`granit-${kind}-${prefix}.png`),buffer);
    };
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:kind==='mobil'});
    await send('Page.navigate',{url:address});
    await until("document.querySelectorAll('.spell-row').length===15 && [...document.images].every(i=>i.complete && i.naturalWidth)");
    await capture('01-felulet');
    await fill('#spell-type','területre ható');
    assert.equal(await js("document.querySelectorAll('.spell-row').length"),2);
    await fill('[aria-label="Keresés a varázslatok között"]','homokvihar');
    assert.equal(await js("document.querySelectorAll('.spell-row').length"),1);
    await capture('02-lista','.filters');
    await fill('[aria-label="Keresés a varázslatok között"]','');
    await fill('#spell-type','');
    await click('[aria-label="Ismeret szerinti szűrés"]');
    await fill('.knowledge select','unknown');
    assert.equal(await js("document.querySelector('.spell-row span').firstChild.textContent"),'Őstest (Föld)');
    await fill('.knowledge select','');
    await click('[aria-label="Ismeret szerinti szűrés"]');
    for(const [index,spell] of formulas.entries()){
      await click(`.spell-row:nth-child(${index+1})`);
      assert.equal(await js("document.querySelector('.detail h2').textContent"),spell.name);
      assert.equal(await js("document.querySelectorAll('.facts dt').length"),8);
      if(spell.key==='ostest-fold') assert.equal(await js("document.querySelector('.detail button').disabled"),true);
    }
    await click('.spell-row:nth-child(3)');
    await capture('03-adatlap','.detail');
    await click('.spell-row:nth-child(2)');
    await byText('Elvarázsol');
    await capture('04-varazslas');
    await click('input[value="manual"]');
    await fill('fieldset input[inputmode]','02');
    await click('dialog input[type=checkbox]');
    await byText('Varázslás indítása');
    await until("document.querySelector('.result.success')");
    await capture('05-siker','.result');
    await click('.spell-row:nth-child(1)');
    await byText('Elvarázsol');
    await click('input[value="manual"]');
    await fill('fieldset input[inputmode]','99');
    await click('dialog input[type=checkbox]');
    await byText('Varázslás indítása');
    await until("document.querySelector('.result.failure')");
    await capture('06-kudarc','.result');
    await byText('Varázskönyv és KM');
    await click('.book .check input');
    await capture('07-varazskonyv-km','.book');
    await fill('.book select','official:ostest-fold');
    await byText('Varázslatok');
    await click('.spell-row:nth-child(6)');
    await byText('Elvarázsol');
    await click('input[value="adjudicate"]');
    await click('dialog input[type=checkbox]');
    await byText('Varázslás indítása');
    await until("document.querySelector('.result.pending')");
    await byText('Varázskönyv és KM');
    await fill('.ruling select','success');
    await fill('.ruling input','A KM jóváhagyta.');
    await byText('Döntés mentése');
    await until("document.querySelector('.log li').textContent.includes('A KM jóváhagyta.')");
    const saved=await js("localStorage.getItem('kaosz.granit.v1')");
    await send('Page.reload');
    await until("document.querySelector('.resources dd')?.textContent==='99'");
    assert.equal(await js("localStorage.getItem('kaosz.granit.v1')"),saved);
    await click('.spell-row:nth-child(2)');
    await fill('.toolbar select','sacred');
    await byText('Kérő ima');
    await click('dialog input[type=checkbox]');
    await byText('Kikérés rögzítése');
    await byText('Elvarázsol');
    await click('input[value="manual"]');
    await fill('fieldset input[inputmode]','02');
    await click('dialog input[type=checkbox]');
    await byText('Varázslás indítása');
    await until("document.querySelector('.result.success')");
    assert.equal(await js("JSON.parse(localStorage.getItem('kaosz.granit.v1')).reserved.length"),0);
    // Minden formula ugyanarról az erőforrásokról induló tesztkarakterrel fut.
    if (kind === 'asztali') {
      const varied = {
        kobor:['quantity','3',30], acelbor:['quantity','3',60], agyagallatok:['extended',true,50],
        granitokol:['quantity','6',6], hullocsillag:['quantity','2',80], femtaszitas:['object','3',30],
        magnesvarazs:['quantity','22',22], homokvihar:['quantity','42',42], lavabomba:['quantity','2',60],
        'termekenyseg-termeketlenseg':['area','3',60], falerosites:['quantity','3',45],
      };
      const baselines = {foldkozpont:10,'nyomtalan-labak':20,meteoralak:88,'ostest-fold':80};
      for (const [index,spell] of formulas.entries()) {
        const state = {activeEp:120,known:formulas.map(item=>item.id),reserved:[],log:[],specialized:false,sacredAllowed:true};
        await js(`localStorage.setItem('kaosz.granit.v1', ${JSON.stringify(JSON.stringify(state))})`);
        await send('Page.reload');
        await until("document.querySelector('.resources dd')?.textContent === '120'");
        await click(`.spell-row:nth-child(${index+1})`);
        await byText('Elvarázsol');
        const variation = varied[spell.key];
        if (variation) {
          const [kindOfParam,value] = variation;
          if (kindOfParam === 'extended') await click('.parameters input[type=checkbox]');
          else {
            if (kindOfParam !== 'quantity') await fill('.parameters select',kindOfParam);
            await fill('.parameters input[type=number]',value);
          }
        }
        const expected = variation?.[2] ?? baselines[spell.key];
        assert.equal(await js("document.querySelector('.cost strong').textContent"),`${expected} Ep`,spell.name);
        // Az automatikus próba útvonalát ellenőrizzük determinisztikus mintával.
        await js('Math.random = () => 0.011');
        await click('dialog form > .check input');
        await byText('Varázslás indítása');
        await until("document.querySelector('.result.success')");
        const entry = await js("JSON.parse(localStorage.getItem('kaosz.granit.v1')).log[0]");
        assert.equal(entry.spellId,spell.id);
        assert.equal(entry.roll,2);
        assert.equal(entry.ep,expected);
        assert.equal(await js("Number(document.querySelector('.resources dd').textContent)"),120-expected);
      }
      console.log('PASS asztali: mind a 15 formula automatikus próbája és változatos Ep-költsége');
    }
    assert.deepEqual(errors,[]);
    console.log(`PASS ${kind}: 15 adatlap, szűrés, két kimenet, KM, mentés, szakrális elszámolás, 7 PNG`);
  } finally {
    socket?.close();
    const closed = new Promise(resolve=>chromium.once('close',resolve));
    chromium.kill();
    await closed;
    await rm(profile,{recursive:true,force:true});
  }
}

await browser(1440,900,'asztali');
await browser(390,844,'mobil');
