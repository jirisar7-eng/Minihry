/* Screenshoty všech 36 her (první variace) mobil 412 + vzorek
   320/tablet 820 přes CDP (chrome-headless-shell), bez závislostí.
   Použití: node scripts/screenshoty-vsech-her.js [vystupni-adresar]
   Zároveň hlásí vodorovné přetečení stránky (scrollWidth > šířka). */
"use strict";
const fs = require("fs"), path = require("path"), http = require("http");
const { spawn } = require("child_process");
const ROOT = path.join(__dirname, ".."), DIST = path.join(ROOT, "dist");
const OUT = path.resolve(ROOT, process.argv[2] || "nahledy-vsech-her");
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
  fs.mkdirSync(OUT, { recursive: true });
  const catalog = JSON.parse(
    fs.readFileSync(path.join(ROOT, "catalog.json"), "utf8"));
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  const chrome = spawn(CHROME, ["--headless", "--disable-gpu", "--no-sandbox",
    "--remote-debugging-port=0", "--user-data-dir=/tmp/chrome-vsech-her",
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
    ws.send(JSON.stringify({ id: mid, method, params: params || {}, sessionId }));
  });
  const target = await send("Target.createTarget", { url: "about:blank" });
  const att = await send("Target.attachToTarget",
    { targetId: target.result.targetId, flatten: true });
  const sid = att.result.sessionId;
  const S = (m, p) => send(m, p, sid);
  await S("Page.enable"); await S("Runtime.enable");
  const problems = [];
  async function shot(name, width, height, url) {
    await S("Emulation.setDeviceMetricsOverride",
      { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await S("Page.navigate", { url: `http://127.0.0.1:${port}/${url}` });
    await sleep(650);
    const ev = await S("Runtime.evaluate", { returnByValue: true,
      expression: `(()=>{const de=document.documentElement;
        const over=[];
        document.querySelectorAll('#game-body *, .game-card, .var-card')
          .forEach(el=>{const r=el.getBoundingClientRect();
            if(r.width&& (r.right>innerWidth+1||r.left<-1))
              over.push(el.className+' '+Math.round(r.left)+'..'+Math.round(r.right));});
        return {sw:de.scrollWidth, iw:innerWidth,
          task:(document.getElementById('task-text')||{}).textContent||'',
          over:over.slice(0,4)};})()` });
    const v = ev.result && ev.result.result && ev.result.result.value;
    if (v && (v.sw > v.iw + 1 || v.over.length))
      problems.push(name + " scrollWidth=" + v.sw + "/" + v.iw +
        " přetečení: " + v.over.join("; "));
    const r = await S("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(OUT, name),
      Buffer.from(r.result.data, "base64"));
    console.log(name + (v ? "  [" + v.task.slice(0, 60) + "]" : ""));
  }
  for (const cat of catalog.categories) {
    const varId = cat.variations[0].id;
    await shot("hra-" + cat.id + "-412.png", 412, 915,
      "?hra=" + cat.id + "&variace=" + varId + "&vek=4-6");
  }
  for (const cat of catalog.categories.filter((c, i) => i % 6 === 0)) {
    const varId = cat.variations[0].id;
    await shot("hra-" + cat.id + "-320.png", 320, 720,
      "?hra=" + cat.id + "&variace=" + varId + "&vek=4-6");
    await shot("hra-" + cat.id + "-820.png", 820, 1180,
      "?hra=" + cat.id + "&variace=" + varId + "&vek=4-6");
  }
  await shot("domu-412.png", 412, 915, "");
  await shot("domu-320.png", 320, 720, "");
  await shot("domu-820.png", 820, 1180, "");
  console.log(problems.length
    ? "PŘETEČENÍ:\n" + problems.join("\n") : "Bez vodorovného přetečení.");
  ws.close(); chrome.kill(); server.close();
}
main().catch(e => { console.error(e); process.exit(1); });
