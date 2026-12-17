/* Screenshoty 0.16.30 — dětské profily a Domů přes CDP (chrome-headless-shell), bez závislostí.
   Použití: node scripts/screenshoty-0.16.30.js */
"use strict";
const fs = require("fs"), path = require("path"), http = require("http");
const { spawn } = require("child_process");
const ROOT = path.join(__dirname, ".."), DIST = path.join(ROOT, "dist");
const OUT = path.join(ROOT, "nahledy-0.16.30");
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
    "--remote-debugging-port=0", "--user-data-dir=/tmp/chrome-01630",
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
  async function shot(name, width, height, url, actions, media) {
    await S("Emulation.setEmulatedMedia",
      { media: "", features: media || [] });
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
    const today=new Date(); const day=o=>{const d=new Date(today);d.setDate(d.getDate()-o);
      return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
    const data=(prog,fav)=>({progress:prog,progressByVar:{tukni:{'SYN-MINIHY-GAME-TUKNI-ZVIRATA':2,'SYN-MINIHY-GAME-TUKNI-BARVY':1},pexeso:{'SYN-MINIHY-GAME-PEXESO-ZVIRATA':1}},
      lastVariation:{},roundResults:{},favoriteGames:fav,recentGames:['tukni'],
      playTime:{day:day(0),sec:600},playDays:[{day:day(3),sec:1200},{day:day(0),sec:600}]});
    localStorage.setItem('samovy-minihry-profily',JSON.stringify({schema:1,
      activeId:pid(1),profiles:[
      {id:pid(1),name:'Anička',avatar:'hlava',color:'fialova',age:'6-9',data:data({tukni:3,pexeso:1},['pexeso','tukni'])},
      {id:pid(2),name:'Péťa',avatar:'skolni',color:'modra',age:'4-6',data:data({tukni:1},['tukni'])}]}));
    localStorage.setItem('samovy-minihry-nastaveni',JSON.stringify({saveCreations:true,profileLock:true}));
    const cr=(n,game,variation,data)=>({id:'SYN-MINIHY-CREATION-shot-'+n,game,variation,
      at:Date.now()-n*864e5,data});
    localStorage.setItem('samovy-minihry-vytvory-profily',JSON.stringify({schema:1,byProfile:{
      [pid(1)]:[
        cr(1,'kresleni','ZAHRADA',{bg:'#FFF6DE',strokes:[
          {color:'#E94F37',width:18,points:[[0.15,0.8],[0.4,0.3],[0.65,0.8]]},
          {color:'#2E933C',width:14,points:[[0.1,0.9],[0.9,0.9]]},
          {color:'#F6AE2D',width:22,points:[[0.82,0.2],[0.86,0.24]]}]}),
        cr(2,'nalepky','ZAHRADA',{stickers:[{e:'🌻',x:30,y:55},{e:'🦋',x:65,y:35},{e:'🐶',x:55,y:72}]}),
        cr(3,'mozaika','SRDCE',{cols:4,fills:['#E94F37','#F6AE2D',null,'#2E933C','#3A86FF',null,'#8338EC','#FFBE0B',null,'#E94F37','#2E933C',null]})],
      [pid(2)]:[cr(4,'kresleni','LES',{bg:'#DFF2EC',strokes:[
        {color:'#3A86FF',width:16,points:[[0.2,0.2],[0.8,0.8]]}]})]}}));
    return 'seeded';})()`;
  const reload = "location.reload(); 'reloaded'";
  const pinActions = `(async()=>{
     document.getElementById('parent-btn').click();
     const key=d=>[...document.querySelectorAll('#keypad .key')]
       .find(k=>k.textContent===d).click();
     const wait=ms=>new Promise(r=>setTimeout(r,ms));
     for(const d of '1234')key(d); await wait(1600);
     for(const d of '1234')key(d); await wait(1600);
     document.getElementById(window.__shotScroll||'p-creations-title').scrollIntoView();
     await wait(300); return document.body.dataset.screen;})()`;
  const formActions = `(async()=>{
     document.getElementById('profile-add').click();
     document.getElementById('profile-name').value='Nový profil';
     document.getElementById('profile-form').scrollIntoView();
     await new Promise(r=>setTimeout(r,300));
     return document.body.dataset.screen;})()`;
  fs.mkdirSync(OUT, { recursive: true });
  const slysimActions = `(async()=>{
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Obrázková')).click();
    await wait(400);
    const opts=[...document.querySelectorAll('button.choice')];
    for(const b of opts){ if(document.querySelector('.world-why')) break; b.click(); await wait(300); }
    return document.querySelector('.clue-box').className+' | '+(document.querySelector('.world-why')||{}).textContent;})()`;
  await shot("slysim-412.png",412,915,"?hra=slysim&variace=VECER",slysimActions);
  const doneActions = `(async()=>{
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Hotovo')).click();
    await wait(600); return document.body.dataset.screen;})()`;
  await shot("hotovo-412.png",412,915,"?hra=nalepky&variace=ZAHRADA",doneActions);
  const stickerActions = `(async()=>{
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    const tray=[...document.querySelectorAll('.sticker-btn')];
    for(let i=0;i<8;i++){ tray[i%tray.length].click(); await wait(200); }
    return document.querySelector('.sticker-scene').dataset.count;})()`;
  await shot("nalepky-412.png",412,915,"?hra=nalepky&variace=ZAHRADA",stickerActions);
  await shot("rodice-rozcestnik-412.png",412,915,"",[pinSetup,
    "(()=>{const m=document.getElementById('pmenu');return (m?m.className+' items='+m.querySelectorAll('.pmi').length:'no-menu')+' cards='+[...document.querySelectorAll('.parent-card')].filter(c=>!c.classList.contains('hidden')).length;})()"]);
  const guideActions = `(async()=>{
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    document.querySelector('[data-parent-page="0"]').click(); await wait(500);
    return document.querySelectorAll('.guide-menu .pmi').length;})()`;
  await shot("rodice-pruvodce-412.png",412,915,"",[pinSetup,guideActions]);
  ws.close(); chrome.kill(); server.close();
}
main().catch(e => { console.error(e); process.exit(1); });
