/* Screenshoty 0.19.8: kontrakt Účtu rodiče — přihlášení bez
   PINu (zapomenuté heslo, ověření znovu, věta o registraci)
   a správa účtu za PINem (stav s e-mailem, souhlasy, zařízení,
   data účtu). Mobil 412, CDP. Hlavní výstup minihry.png =
   účtová obrazovka za PINem. */
"use strict";
const fs = require("fs"), path = require("path"), http = require("http");
const { spawn } = require("child_process");
const ROOT = path.join(__dirname, ".."), DIST = path.join(ROOT, "dist");
const OUT = path.resolve(ROOT, process.argv[2] || "nahledy-0.19.8");
const MAIN = process.argv[3] || path.join(OUT, "minihry.png");
const CHROME = process.env.CHROME || path.join(process.env.HOME,
  ".cache/ms-playwright/chromium_headless_shell-1259/" +
  "chrome-headless-shell-linux64/chrome-headless-shell");
const mime = { ".html": "text/html", ".webp": "image/webp",
  ".png": "image/png", ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".js": "text/javascript" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/") p = "/index.html";
  const file = path.join(DIST, p);
  if (!file.startsWith(DIST) || !fs.existsSync(file)) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { "Content-Type":
    mime[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(path.dirname(MAIN), { recursive: true });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  const chrome = spawn(CHROME, ["--headless", "--disable-gpu",
    "--no-sandbox", "--remote-debugging-port=0",
    "--user-data-dir=/tmp/chrome-0-19-8-" + Date.now(),
    "about:blank"], { stdio: ["ignore", "pipe", "pipe"] });
  let wsUrl = null;
  chrome.stderr.on("data", d => {
    const m = String(d).match(/ws:\/\/[^\s]+/);
    if (m) wsUrl = m[0];
  });
  for (let i = 0; i < 50 && !wsUrl; i++) await sleep(200);
  if (!wsUrl) throw new Error("chrome CDP nenaběhl");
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
    ws.send(JSON.stringify({ id: mid, method,
      params: params || {}, sessionId }));
  });
  const target = await send("Target.createTarget",
    { url: "about:blank" });
  const att = await send("Target.attachToTarget",
    { targetId: target.result.targetId, flatten: true });
  const sid = att.result.sessionId;
  const S = (m, p) => send(m, p, sid);
  await S("Page.enable"); await S("Runtime.enable");
  await S("Emulation.setDeviceMetricsOverride",
    { width: 412, height: 915, deviceScaleFactor: 1, mobile: true });
  const ev = async expr => {
    const r = await S("Runtime.evaluate",
      { expression: expr, awaitPromise: true,
        returnByValue: true });
    return r.result && r.result.result && r.result.result.value;
  };
  async function shot(file) {
    const fh = await ev("document.documentElement.scrollHeight");
    if (fh && fh > 915)
      await S("Emulation.setDeviceMetricsOverride",
        { width: 412, height: Math.min(fh, 4200),
          deviceScaleFactor: 1, mobile: true });
    await ev("window.scrollTo(0,0)");
    await sleep(250);
    const r = await S("Page.captureScreenshot",
      { format: "png", captureBeyondViewport: false });
    fs.writeFileSync(file, Buffer.from(r.result.data, "base64"));
    await S("Emulation.setDeviceMetricsOverride",
      { width: 412, height: 915, deviceScaleFactor: 1,
        mobile: true });
    console.log("uloženo", file);
  }
  await S("Page.navigate",
    { url: `http://127.0.0.1:${port}/index.html?shot=0-19-8` });
  await sleep(800);
  /* Přihlašovací obrazovka bez PINu. */
  await ev("document.getElementById('id-home-btn').click()");
  await sleep(600);
  console.log("prihlaseni", JSON.stringify(await ev(`(()=>{
    const de=document.documentElement;
    return {sw:de.scrollWidth,iw:innerWidth,
      state:document.getElementById('id-state').textContent,
      forgot:document.getElementById('id-forgot').textContent,
      resend:document.getElementById('id-resend').textContent,
      registration:document.getElementById('id-registration')
        .textContent};})()`)));
  await shot(path.join(OUT, "prihlaseni-412.png"));
  /* PIN 1234 přes UI, seed přihlášeného účtu, znovu načíst. */
  await ev("document.getElementById('id-back').click()");
  await ev("document.getElementById('parent-btn').click()");
  await sleep(300);
  await ev("document.querySelector('.pmi-locked').click()");
  await sleep(300);
  const pin = async digits => {
    for (const d of digits) {
      await ev(`[...document.querySelectorAll('#keypad .key')]
        .find(k=>k.textContent==='${d}').click()`);
      await sleep(120);
    }
    await sleep(700);
  };
  await pin("1234");
  await pin("1234");
  await ev(`localStorage.setItem('samovy-minihry-synthesis-id',
    JSON.stringify({token:'screenshot-token',
      expiresAt:'2999-01-01T00:00:00.000Z',
      email:'rodic@example.cz',emailVerified:false,
      mapping:{},versions:{},queue:[],unlocks:{},
      consents:{sharedProfiles:{granted:true},
        crossAppUnlock:{granted:false},
        projects:{'samovy-minihry':{sync:true}}},
      flags:null,sharedProfiles:[]}))`);
  await S("Page.navigate",
    { url: `http://127.0.0.1:${port}/index.html?shot=ucet` });
  await sleep(800);
  console.log("domu-bez-pinu", JSON.stringify(await ev(
    "document.getElementById('id-home-state').textContent")));
  await ev("document.getElementById('parent-btn').click()");
  await sleep(300);
  await ev(`[...document.querySelectorAll('.pmi')]
    .find(b=>b.textContent.startsWith('Účet rodiče')).click()`);
  await sleep(300);
  await pin("1234");
  await sleep(500);
  console.log("ucet-za-pinem", JSON.stringify(await ev(`(()=>{
    const de=document.documentElement;
    return {sw:de.scrollWidth,iw:innerWidth,
      state:document.getElementById('id-account-state')
        .textContent,
      resend:!document.getElementById('id-resend-account')
        .classList.contains('hidden'),
      exportBtn:document.getElementById('id-export').textContent,
      deleteBtn:document.getElementById('id-delete-account')
        .textContent,
      logoutAll:document.getElementById('id-logout-all')
        .textContent};})()`)));
  await shot(MAIN);
  ws.close(); chrome.kill(); server.close();
}
main().catch(e => { console.error(e); process.exit(1); });
