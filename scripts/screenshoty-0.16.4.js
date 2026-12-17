/* Screenshoty 0.16.4 — dětské profily a Domů přes CDP (chrome-headless-shell), bez závislostí.
   Použití: node scripts/screenshoty-0.16.4.js */
"use strict";
const fs = require("fs"), path = require("path"), http = require("http");
const { spawn } = require("child_process");
const ROOT = path.join(__dirname, ".."), DIST = path.join(ROOT, "dist");
const OUT = path.join(ROOT, "nahledy-0.16.4");
const CHROME = process.env.CHROME ||
  path.join(process.env.HOME,
    ".cache/ms-playwright/chromium_headless_shell-1259/" +
    "chrome-headless-shell-linux64/chrome-headless-shell");
const mime = { ".html": "text/html", ".webp": "image/webp",
  ".png": "image/png", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".js": "text/javascript" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/") p = "/index.html";
  const file = path.join(DIST, p);
  if (!file.startsWith(DIST) || !fs.existsSync(file)) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function main() {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  const chrome = spawn(CHROME, ["--headless", "--disable-gpu", "--no-sandbox",
    "--remote-debugging-port=0", "--user-data-dir=/tmp/chrome-0164",
    "about:blank"], { stdio: ["ignore", "pipe", "pipe"] });
  let wsUrl = null;
  chrome.stderr.on("data", d => {
    const m = String(d).match(/ws:\/\/[^\s]+/);
    if (m) wsUrl = m[0];
  });
  for (let i = 0; i < 50 && !wsUrl; i++) await sleep(200);
  if (!wsUrl) throw new Error("chrome CDP nenaběhl");
  // browser-level ws -> create target via HTTP? Use Target via browser ws
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map();
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg); pending.delete(msg.id);
    }
  };
  const send = (method, params, sessionId) => new Promise(res => {
    const mid = ++id; pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params: params || {}, sessionId }));
  });
  const target = await send("Target.createTarget", { url: "about:blank" });
  const targetId = target.result.targetId;
  const att = await send("Target.attachToTarget", { targetId, flatten: true });
  const sid = att.result.sessionId;
  const S = (m, p) => send(m, p, sid);
  await S("Page.enable"); await S("Runtime.enable");
  async function shot(name, width, height, url, actions) {
    await S("Emulation.setDeviceMetricsOverride",
      { width, height, deviceScaleFactor: 2, mobile: width < 600 });
    await S("Page.navigate", { url: `http://127.0.0.1:${port}/${url}` });
    await sleep(900);
    /* Čistý stav pro každý snímek (jinak PIN/jazyk z předchozího). */
    await S("Runtime.evaluate", { expression:
      "localStorage.clear(); location.reload();" });
    await sleep(1400);
    if (actions) {
      for (const act of [].concat(actions)) {
        const ar = await S("Runtime.evaluate", { expression: act,
          awaitPromise: true, returnByValue: true });
        console.log(name, "akce ->",
          ar.result && ar.result.result && ar.result.result.value);
        await sleep(700);
      }
    }
    const ov = await S("Runtime.evaluate", { expression:
      "document.documentElement.scrollWidth + '/' + innerWidth",
      returnByValue: true });
    console.log(name, "scrollWidth/innerWidth =",
      ov.result && ov.result.result && ov.result.result.value);
    const r = await S("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(OUT, name),
      Buffer.from(r.result.data, "base64"));
    console.log(name);
  }
  const pinSetup = `(async()=>{document.getElementById('parent-btn').click();
    const key=d=>[...document.querySelectorAll('#keypad .key')]
      .find(k=>k.textContent===d).click();
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    for(const d of '1234')key(d); await wait(900);
    for(const d of '1234')key(d); await wait(900);})()`;
  const seedProfiles = `(async()=>{
    const pid=n=>'SYN-MINIHY-PROFILE-00000000-0000-4000-8000-'+String(n).padStart(12,'0');
    const data=()=>({progress:{tukni:3},progressByVar:{},lastVariation:{},
      roundResults:{},favoriteGames:['pexeso'],recentGames:['tukni'],playTime:null});
    localStorage.setItem('samovy-minihry-profily',JSON.stringify({schema:1,
      activeId:pid(2),profiles:[
      {id:pid(1),name:'Anička',avatar:'hlava',color:'fialova',age:'6-9',data:data()},
      {id:pid(2),name:'Péťa',avatar:'skolni',color:'modra',age:'4-6',data:data()},
      {id:pid(3),name:'',avatar:'predskolni',color:'zluta',age:'2-4',data:data()}]}));
    return 'seeded';})()`;
  const reload = "location.reload(); 'reloaded'";
  const pinActions = `(async()=>{
     document.getElementById('parent-btn').click();
     const key=d=>[...document.querySelectorAll('#keypad .key')]
       .find(k=>k.textContent===d).click();
     const wait=ms=>new Promise(r=>setTimeout(r,ms));
     for(const d of '1234')key(d); await wait(1600);
     for(const d of '1234')key(d); await wait(1600);
     document.getElementById('p-profiles-title').scrollIntoView();
     await wait(300); return document.body.dataset.screen;})()`;
  const formActions = `(async()=>{
     document.getElementById('profile-add').click();
     document.getElementById('profile-name').value='Nový profil';
     document.getElementById('profile-form').scrollIntoView();
     await new Promise(r=>setTimeout(r,300));
     return document.body.dataset.screen;})()`;
  const homeActions = [seedProfiles, reload];
  const parentActions = [seedProfiles, reload, pinActions];
  const formAll = [seedProfiles, reload, pinActions, formActions];
  fs.mkdirSync(OUT, { recursive: true });
  await shot("domu-profily-mobil-412.png", 412, 915, "", homeActions);
  await shot("domu-profily-uzky-320.png", 320, 720, "", homeActions);
  await shot("domu-profily-tablet-820.png", 820, 1180, "", homeActions);
  await shot("domu-profily-sk-412.png", 412, 915, "?lang=sk", homeActions);
  await shot("rodice-profily-mobil-412.png", 412, 915, "", parentActions);
  await shot("rodice-profil-formular-412.png", 412, 915, "", formAll);
  await shot("rodice-profily-320.png", 320, 720, "", parentActions);
  ws.close(); chrome.kill(); server.close();
}
main().catch(e => { console.error(e); process.exit(1); });
