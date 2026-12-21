/* Screenshoty 0.19.7: jednotná rodičovská sekce — rozcestník
   v pěti kategoriích (celá stránka), Domů, přihlášení účtu
   rodiče bez pole adresy. Mobil 412 + tablet 820, CDP. */
"use strict";
const fs = require("fs"), path = require("path"), http = require("http");
const { spawn } = require("child_process");
const ROOT = path.join(__dirname, ".."), DIST = path.join(ROOT, "dist");
const OUT = path.resolve(ROOT, process.argv[2] || "nahledy-0.19.7");
const CHROME = process.env.CHROME || path.join(process.env.HOME,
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
  res.writeHead(200, { "Content-Type":
    mime[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  const chrome = spawn(CHROME, ["--headless", "--disable-gpu",
    "--no-sandbox", "--remote-debugging-port=0",
    "--user-data-dir=/tmp/chrome-0-19-5-" + Date.now() + "", "about:blank"],
    { stdio: ["ignore", "pipe", "pipe"] });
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
    ws.send(JSON.stringify({ id: mid, method, params: params || {},
      sessionId }));
  });
  const target = await send("Target.createTarget", { url: "about:blank" });
  const att = await send("Target.attachToTarget",
    { targetId: target.result.targetId, flatten: true });
  const sid = att.result.sessionId;
  const S = (m, p) => send(m, p, sid);
  await S("Page.enable"); await S("Runtime.enable");
  const problems = [];
  async function shot(name, width, height, expr) {
    await S("Emulation.setDeviceMetricsOverride",
      { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await S("Page.navigate",
      { url: `http://127.0.0.1:${port}/index.html?shot=${name}` });
    await sleep(700);
    if (expr) {
      await S("Runtime.evaluate", { expression: expr,
        awaitPromise: true });
      await S("Runtime.evaluate", { awaitPromise: true,
        expression: "new Promise(r=>requestAnimationFrame(" +
          "()=>requestAnimationFrame(r)))" });
      await sleep(900);
    }
    const ev = await S("Runtime.evaluate", { returnByValue: true,
      expression: `(()=>{const de=document.documentElement;
        return {sw:de.scrollWidth,iw:innerWidth,
          idUrl:!!document.getElementById('id-url'),
          cats:[...document.querySelectorAll('.pmc')].map(h=>h.textContent),
          account:[...document.querySelectorAll('.pmi')].filter(b=>b.textContent.startsWith('Účet rodiče')).length};})()` });
    const v = ev.result && ev.result.result && ev.result.result.value;
    if (v && v.sw > v.iw + 1)
      problems.push(name + " přetečení " + v.sw + "/" + v.iw);
    console.log(name, JSON.stringify(v));
    const full = await S("Runtime.evaluate", { returnByValue: true,
      expression: "document.documentElement.scrollHeight" });
    const fh = full.result && full.result.result &&
      full.result.result.value;
    if (fh && fh > height)
      await S("Emulation.setDeviceMetricsOverride",
        { width, height: Math.min(fh, 4000),
          deviceScaleFactor: 1, mobile: width < 600 });
    const r = await S("Runtime.evaluate",
      { expression: "window.scrollTo(0,0)" });
    await sleep(200);
    const r2 = await S("Page.captureScreenshot",
      { format: "png", captureBeyondViewport: false });
    fs.writeFileSync(path.join(OUT, name + ".png"),
      Buffer.from(r2.result.data, "base64"));
  }
  for (const [tag, w, h] of [["412", 412, 915], ["820", 820, 1180]]) {
    await shot("domu-" + tag, w, h, "");
    await shot("prihlaseni-" + tag, w, h,
      "document.getElementById('id-home-btn').click()");
    await shot("rozcestnik-" + tag, w, h,
      "document.getElementById('parent-btn').click();" +
      "window.scrollTo(0,0)");
    await shot("aktualizace-bez-pinu-" + tag, w, h,
      "document.getElementById('parent-btn').click();" +
      "[...document.querySelectorAll('.pmi')].find(b=>b.textContent==='Aktualizace aplikace').click();" +
      "window.scrollTo(0,0)");
  }
  console.log(problems.length ? "PROBLÉMY: " + problems.join("; ")
    : "bez vodorovného přetečení");
  ws.close(); chrome.kill(); server.close();
  process.exit(problems.length ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
