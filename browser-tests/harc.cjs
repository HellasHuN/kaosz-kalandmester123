const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const [base] = require("../public/test-characters.json");
const url = process.env.PREVIEW_URL || "http://127.0.0.1:4199";
const character = { ...base, playStatus:"playing", currentFp:42,
  magic:{...base.magic,acquisitions:[...base.magic.acquisitions,...["gyorsitas","sebgyogyitas"].map(id=>({spellId:"official:"+id,form:"academic"}))]},
  equipment:{ notes:"",items:[
    { id:"sword", catalogId:"egyenes-kard", quantity:1, values:{ speed:5 }},
    { id:"coat", catalogId:"borvert", quantity:1, equipped:false, values:{ armorLevel:3, massKg:4, speedModifier:2 }}
  ]}
};
async function run(browser,width) {
  const page=await browser.newPage({viewport:{width,height:844}});
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on("pageerror", e=>errors.push(e.message));
  page.on("dialog",e=>e.accept());
  const button=n=>page.getByRole("button",{name:n,exact:true});
  const label=n=>page.getByLabel(n,{exact:true});
  const get=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("kaosz-karakterek"))[0]);
  const expectText=async t=>page.getByText(t,{exact:true}).first().waitFor();
  try{
    await page.goto(url);
    await page.evaluate(c=>localStorage.setItem("kaosz-karakterek",JSON.stringify([c])),character);
    await page.reload();await button("Betöltés").click();await button("Harc").click();
    await expectText("42 / 55 ÉP");
    await label("Sebzés (ÉP)").fill("13");await button("Jóváhagyás").click();
    await expectText("29 / 55 ÉP");
    await button("Életerő növelése").click();await expectText("30 / 55 ÉP");
    await page.getByText("Helyi harci jelenet",{exact:true}).click();
    await button("Helyi jelenet indítása").click();
    await label("Itt tartunk").fill("7");await button("Idővonal léptetése").click();
    await label("Megnevezés (opcionális)").fill("Próba");
    await label("Hány szegmens múlva?").fill("18");await expectText("7 + 18 → 25. szegmens");
    await button("Rögzítés").click();await expectText("7 → 25. szegmens");
    await label("Hány szegmens múlva?").fill("10");await button("Rögzítés").click();await expectText("25 → 35. szegmens");
    await button("Visszavonás").click();assert.equal(await page.getByText("25 → 35. szegmens",{exact:true}).count(),0);
    await label("Időzítés").selectOption("auto");
    await label("Cselekvés").selectOption("defend");
    await label("Kezdeményezés (k6)").fill("3");
    await expectText("25 + 10 → 35. szegmens");
    await label("Időzítés").selectOption("manual");
    await button("+ Új összeállítás").click();
    await label("Összeállítás neve").fill("Kardpróba");await label("Fő kéz").selectOption("sword");
    await button("Összeállítás mentése").click();
    await label("Váltás ideje, szegmens (KM)").fill("3");await button("Váltás ütemezése").click();
    await expectText("7 → 10. szegmens");
    assert.equal(await page.getByText("7 → 25. szegmens",{exact:true}).count(),0);
    await label("Itt tartunk").fill("10");await button("Idővonal léptetése").click();
    await expectText("Kardpróba");
    assert.equal((await get()).fight.active,(await get()).fight.loadouts[0].id);
    await label("Páncél választása").selectOption("coat");
    await label("Viseli a karakter").check();
    await page.getByRole("button",{name:"Mellkas 3",exact:true}).waitFor();
    await button("+ Egyedi páncél").click();
    await label("Egyedi páncél neve").fill("Nyakvédő");await page.getByRole("spinbutton",{name:"Nyak",exact:true}).fill("2");
    await button("Egyedi páncél mentése").click();
    await page.getByRole("button",{name:"Nyak 2",exact:true}).waitFor();
    await button("Általános").click();await expectText("30 / 55 ÉP");
    await button("Harc").click();
    await page.reload();
    await page.getByRole("heading",{name:"Harci szegmensek",exact:true}).waitFor();
    assert.equal((await get()).fight.customArmor[0].levels.neck,2);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors,[]);
    if(width===390)await page.screenshot({path:"/tmp/kaosz-harc-390.png",fullPage:true});
    console.log("Harc",width,"ok");
  }finally{await page.close();}
}
async function magicCombat(browser) {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on("pageerror", e=>errors.push(e.message));
  const b=n=>page.getByRole("button",{name:n,exact:true});
  const l=n=>page.getByLabel(n,{exact:true});
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("kaosz-karakterek"))[0]);
  async function cast(title,n,dice){
    await page.locator(".mw-row").filter({hasText:title}).first().click();
    await b("✧ Varázslás").click();
    await page.getByLabel(/^Mennyiség/).fill(String(n));
    await page.getByLabel("A feltételeket és komponenseket ellenőriztem").check();
    if(dice){
      await page.getByLabel("Az esszenciapajzs nem akadályozta a gyógyítást").check();
      await page.getByLabel("Gyógyító k6-ok (szóközzel)").fill(dice);
    }
    await l("Kézi k100").fill("1");
    await b("Kézi dobás rögzítése").click();
    await page.getByText(/^sikeres létrehozási próba/i).first().waitFor();
  }
  try{
    await page.goto(url);
    await page.evaluate(c=>localStorage.setItem("kaosz-karakterek",JSON.stringify([c])),character);
    await page.reload();await b("Betöltés").click();await b("Harc").click();
    await page.getByText("Helyi harci jelenet",{exact:true}).click();
    await b("Helyi jelenet indítása").click();
    await l("Itt tartunk").fill("10");await b("Idővonal léptetése").click();
    await b("Mágia").click();await cast("Gyorsítás",2);
    let s=await save();assert.deepEqual([s.fight.effects[0].start,s.fight.effects[0].end,s.magic.activeEp],[12,132,80]);
    await b("Harc").click();
    await l("Itt tartunk").fill("12");await b("Idővonal léptetése").click();
    await l("Időzítés").selectOption("auto");await l("Cselekvés").selectOption("defend");
    await l("Kezdeményezés (k6)").fill("3");
    await page.getByText("12 + 6 → 18. szegmens",{exact:true}).waitFor();
    await b("Mágia").click();await cast("Sebgyógyítás",2,"4 5");
    assert.equal((await save()).currentFp,42);
    await b("Harc").click();
    await l("Itt tartunk").fill("16");await b("Idővonal léptetése").click();
    await page.getByText("51 / 55 ÉP",{exact:true}).waitFor();
    await l("Itt tartunk").fill("132");await b("Idővonal léptetése").click();
    await b("Mágia").click();
    await page.getByText("Életerő: 51 / 55 ÉP",{exact:true}).waitFor();
    await page.reload();
    assert.equal((await save()).currentFp,51);
    assert.deepEqual(errors,[]);
    console.log("Mágia és Harc · időzített Gyorsítás, egyszeres Sebgyógyítás, közös ÉP ok");
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || "/usr/bin/chromium",args:["--no-sandbox"]});
  try { for(const w of [320,390,1440])await run(browser,w); await magicCombat(browser); }
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
