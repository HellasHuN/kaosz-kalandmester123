const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const [base] = require("../public/test-characters.json");
(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args:["--no-sandbox"]});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    page.setDefaultTimeout(6000);
    await page.goto(process.env.PREVIEW_URL || "http://localhost:4199");
    await page.evaluate(character => localStorage.setItem("kaosz-karakterek",JSON.stringify([character])), {
      ...base, stats:[60,60,60,100,50], skills:{Mágiaelmélet:10,"Mágiahasználat (akadémikus)":10,Esszenciafelszabadítás:10},
      magic:{activeEp:80}, currentFp:58,playStatus:"playing"});
    await page.reload();
    const click = name => page.getByRole("button",{name,exact:true}).click();
    await click("Kalandmester"); await click("Karakterlap megnyitása"); await click("Mágia");
    for (const name of ["Gyorsítás","Sebgyógyítás"]) {
      await page.getByLabel("Varázslat keresése").fill(name);
      await page.locator(".mw-row").first().click();
      await click("✧ Varázslás");
      if(name==="Gyorsítás"){
        await page.getByLabel(/Elmondás kezdőszegmense/).fill("3");
        await page.getByLabel(/Mennyiség/).fill("1");
      } else {
        await page.getByLabel("Létrejött szegmense").fill("9");
        await page.getByLabel("Befektetett Ep").fill("10");
        await page.getByLabel("Gyógyítás tényleges k6 dobásai").fill("4");
      }
      await page.getByLabel(/A feltételeket és komponenseket/).check();
      await page.getByLabel("Kézi k100").fill("01"); await click("Kézi dobás rögzítése");
      await page.getByRole("button",{name:/Új/}).first().waitFor();
    }
    await page.reload();
    const [saved]=await page.evaluate(()=>JSON.parse(localStorage.getItem("kaosz-karakterek")));
    assert.deepEqual(saved.magic.castingLog.map(e=>[e.effect.start,e.effect.end]),[[5,65],[9,9]]);
    assert.equal(saved.currentFp,60); assert.equal(saved.magic.activeEp,50);
    console.log("390 px · Gyorsítás és öncélú Sebgyógyítás · mentés és újratöltés rendben");
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
