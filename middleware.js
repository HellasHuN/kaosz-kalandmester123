// Shared access gate for the closed tester preview. No password is stored in Git.
const cookieName = "__Host-kaosz_test";
const lifetime = 12 * 60 * 60;
const encoder = new TextEncoder();
const secureHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
};
function loginPage(failed = false) {
  return new Response(`<!doctype html><html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>KÁOSZ – Zárt teszt</title><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:radial-gradient(ellipse at top,#35201a,#100e0e 70%);color:#f4dfb4;font-family:Georgia,serif}main{box-sizing:border-box;width:min(92vw,400px);padding:30px;border:1px solid #b68b4a;background:#201916;box-shadow:0 0 30px #0008;text-align:center}h1{letter-spacing:.15em;font-size:2rem;color:#e5b961}p{line-height:1.5}label{display:block;text-align:left}input,button{box-sizing:border-box;width:100%;margin-top:10px;padding:12px;font:inherit;border:1px solid #b68b4a}input{background:#100e0e;color:#fff}button{background:#641e1e;color:#f5dbad;cursor:pointer}.error{color:#ffb5a4}</style></head><body><main><h1>KÁOSZ</h1><h2>Zárt teszt</h2><p>A program csak meghívott tesztelők számára érhető el.</p>${failed ? '<p class="error" role="alert">Hibás jelszó.</p>' : ''}<form method="post" action="/__kaosz_login"><label>Tesztelői jelszó<input name="password" type="password" autocomplete="current-password" maxlength="128" required autofocus></label><button type="submit">Belépés</button></form></main></body></html>`, {status:failed ? 401 : 200,headers:{...secureHeaders,"Content-Type":"text/html; charset=utf-8"}});
}
async function keyFor(password) {
  return crypto.subtle.importKey("raw", encoder.encode(password), {name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
}
function hex(bytes) { return Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2,"0")).join(""); }
async function sign(key, message) { return hex(await crypto.subtle.sign("HMAC",key,encoder.encode(message))); }
async function validToken(token,key,host) {
  if (!/^\d{10}\.[0-9a-f]{64}$/.test(token || "")) return false;
  const [expires, signature] = token.split(".");
  const now=Math.floor(Date.now()/1000);
  if (Number(expires)<=now || Number(expires)>now+lifetime) return false;
  const bytes=Uint8Array.from(signature.match(/../g), x=>parseInt(x,16));
  return crypto.subtle.verify("HMAC",key,bytes,encoder.encode("kaosz-test-v1:"+host+":"+expires));
}
export default async function middleware(request) {
  const password=process.env.KAOSZ_TEST_ACCESS_PASSWORD;
  if (!password || password.length<20) return new Response("A zárt teszt hozzáférése még nincs beállítva.",{status:503,headers:secureHeaders});
  const url=new URL(request.url), key=await keyFor(password);
  const token=(request.headers.get("cookie")||"").split(";").map(v=>v.trim()).find(v=>v.startsWith(cookieName+"="))?.slice(cookieName.length+1);
  if(url.pathname==="/__kaosz_login" && request.method==="POST") {
    const origin=request.headers.get("origin");
    // The no-referrer login page may legitimately send Origin: null.
    // Reject explicit cross-site submissions, but allow an opaque or absent origin.
    // A valid shared password remains mandatory; no unauthenticated state changes occur.
    const site=request.headers.get("sec-fetch-site");
    const hostOrigin="https://"+url.host;
    if(site==="cross-site" || (origin && origin!=="null" && origin!==url.origin && origin!==hostOrigin) || !/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(request.headers.get("content-type")||"") || Number(request.headers.get("content-length")||0)>1024) return new Response("Érvénytelen kérés.",{status:403,headers:secureHeaders});
    let supplied;
    try {const body=await request.text(); if(body.length>1024) return new Response("Érvénytelen kérés.",{status:400,headers:secureHeaders}); supplied=new URLSearchParams(body).get("password")||"";}catch{return loginPage(true);}
    const expected=await crypto.subtle.digest("SHA-256",encoder.encode(password)), actual=await crypto.subtle.digest("SHA-256",encoder.encode(supplied));
    let difference=0; const a=new Uint8Array(expected), b=new Uint8Array(actual);
    for(let i=0;i<a.length;i++) difference|=a[i]^b[i];
    if(difference!==0) return loginPage(true);
    const expires=Math.floor(Date.now()/1000)+lifetime;
    const value=expires+"."+await sign(key,"kaosz-test-v1:"+url.host+":"+expires);
    return new Response(null,{status:303,headers:{...secureHeaders,Location:"/","Set-Cookie":cookieName+"="+value+"; Path=/; Max-Age="+lifetime+"; Secure; HttpOnly; SameSite=Lax"}});
  }
  if(await validToken(token,key,url.host)) {
    if(url.pathname==="/__kaosz_login") return new Response(null,{status:303,headers:{...secureHeaders,Location:"/"}});
    // Vercel routing middleware continuation response, before the static asset cache.
    return new Response(null,{headers:{"x-middleware-next":"1","Cache-Control":"private, no-store, max-age=0"}});
  }
  if(request.method!=="GET" && request.method!=="HEAD") return new Response("Belépés szükséges.",{status:401,headers:secureHeaders});
  if(url.pathname!=="/" && url.pathname!=="/__kaosz_login") return new Response("Belépés szükséges.",{status:401,headers:secureHeaders});
  return loginPage();
}
