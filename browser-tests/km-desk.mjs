import assert from "node:assert/strict";
import {chromium} from "playwright-core";

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
const base=process.env.KM_BASE_URL||"http://127.0.0.1:4188";
try{
for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:844}});
  const failures=[];
  page.on("pageerror",err=>failures.push(err.message));
  await page.goto(base+"/km-preview.html");
  await page.getByRole("heading",{name:"Kalandmesteri irányítópult"}).waitFor();
  const nav=page.getByRole("navigation",{name:"Kalandmesteri eszközök"});
  const tab=name=>nav.getByRole("button",{name,exact:true}).click();
  async function noOverflow(){
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1), "page overflows at "+width+" "+await page.locator("nav [aria-pressed=true]").innerText());
  }
  await noOverflow();
  assert.equal(await page.getByRole("button",{name:"Játékos mód",exact:true}).count(),0);
  assert.equal(await page.getByRole("heading",{name:"Világtérkép"}).count(),0);
  await page.getByRole("button",{name:"Jelenet szerkesztése"}).click();
  await page.getByLabel("Kaland címe").fill("Éjféli próbakaland");
  await page.getByLabel("Helyszín").fill("Folyópart");
  await page.getByRole("button",{name:"Jelenet mentése"}).click();
  await page.getByRole("heading",{name:"Éjféli próbakaland"}).waitFor();
  await tab("Bestiárium");
  await page.getByRole("status").filter({hasText:"15 találat"}).waitFor();
  await page.getByRole("button",{name:"Saját lény hozzáadása"}).click();
  await page.getByLabel("Név",{exact:true}).fill("Árnymacska");
  await page.getByLabel("Faj vagy típus").fill("Mágikus vadállat");
  await page.getByLabel("Erősség (1–10)").fill("4");
  await page.getByRole("button",{name:"Saját lény mentése"}).click();
  await page.getByLabel("Forrás szűrése").selectOption("own");
  await page.getByRole("status").filter({hasText:"1 találat"}).waitFor();
  await page.getByText("Árnymacska",{exact:true}).click();
  await page.getByRole("button",{name:"Kedvenc"}).click();
  await page.getByRole("button",{name:"Jelenethez adás"}).click();
  await page.getByText("Árnymacska",{exact:true}).waitFor();
  await page.getByRole("button",{name:"Szerkesztés",exact:true}).click();
  await page.getByLabel("Következő szegmens").fill("10");
  await page.getByRole("button",{name:"Szereplő mentése"}).click();
  await tab("Harci szegmensek");
  await page.getByRole("heading",{name:"Harci idővonal"}).waitFor();
  await page.getByText("10. szegmens · Csak KM-nézet").waitFor();
  await noOverflow();
  await tab("Világtérkép");
  await page.getByText("Próbanézet.",{exact:false}).waitFor();
  await noOverflow();
  await tab("Üzenetek");
  await page.getByLabel("Üzenet",{exact:true}).fill("Tesztüzenet");
  await page.getByRole("button",{name:"Küldés"}).click();
  await page.getByText("Tesztüzenet",{exact:true}).waitFor();
  await tab("KM-jegyzetek");
  await page.getByLabel("KM-jegyzet",{exact:true}).fill("Csak a mesélőnek.");
  await page.reload();
  await page.getByRole("heading",{name:"Éjféli próbakaland"}).waitFor();
  await tab("Bestiárium");
  await page.getByText("Árnymacska",{exact:true}).waitFor();
  assert.deepEqual(failures,[]);
  await page.close();
  console.log("KM külön tesztnézet: "+width+" px OK");
}
const page=await browser.newPage({viewport:{width:390,height:844}});
await page.goto(base+"/");
await page.getByRole("button",{name:"Kalandmester",exact:true}).click();
const nav=page.getByRole("navigation",{name:"Kalandmesteri eszközök"});
await nav.getByRole("button",{name:"Beállítások",exact:true}).click();
page.once("dialog", dialog=>dialog.accept());
await page.getByRole("button",{name:"Vissza a főmenübe"}).click();
await page.getByRole("button",{name:"Kalandmester",exact:true}).waitFor();
console.log("Teljes alkalmazás: elkülönített KM-belépés és megerősített kilépés OK");
}finally{await browser.close();}
