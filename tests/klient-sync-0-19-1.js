/* Samovy minihry 0.19.3 — klient synchronizace (jsdom proti dist/).
   Spuštění: node scripts/build.js && node tests/klient-sync-0-18.js */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const HTML = fs.readFileSync(
  path.join(__dirname, "..", "dist", "index.html"), "utf8");
let checks = 0, failures = 0;
function check(name, cond) {
  checks++;
  console.log((cond ? "  OK   " : "  FAIL ") + name);
  if (!cond) failures++;
}
const dom = new JSDOM(HTML, {
  url: "https://example.test/index.html",
  runScripts: "dangerously",
  pretendToBeVisual: true,
  virtualConsole: new VirtualConsole(),
  beforeParse(window) {
    window.setTimeout = fn => { fn(); return 1; };
    window.clearTimeout = () => {};
    window.scrollTo = () => {};
    Object.defineProperty(window, "crypto",
      { value: require("crypto").webcrypto, configurable: true });
    window.localStorage.setItem("samovy-minihry-pokrok",
      JSON.stringify({ tukni: 3 }));
    window.localStorage.setItem("samovy-minihry-server",
      JSON.stringify({ url: "", token: "tajny-token", familyId: "" }));
  }
});
const w = dom.window, d = w.document, api = w.SAMOVY_MINIHY;
check("verze 0.19.7", api.version === "0.19.8");
check("39 kategorií / 582 variací",
  api.catalog.length === 39 &&
  api.catalog.reduce((n, g) => n + g.variations.length, 0) === 582);
check("server UI za PINem existuje, adresa se neukazuje (0.19.7)",
  !d.getElementById("server-url") &&
  !d.getElementById("id-url") &&
  !!d.getElementById("server-sync") &&
  !!d.getElementById("server-export") &&
  !!d.getElementById("server-delete"));
check("výchozí stav: nic se neposílá",
  d.getElementById("server-state").textContent.length > 0 &&
  api.sync.state().url === "");
check("validace adresy https/localhost",
  api.sync.validUrl("https://minihry.example.cz") &&
  api.sync.validUrl("http://localhost:8787") &&
  !api.sync.validUrl("http://example.cz") &&
  !api.sync.validUrl("javascript:alert(1)"));
const doc = api.sync.document();
const text = JSON.stringify(doc);
check("sync dokument bez PINu/tokenu/hesla",
  !/pin|token|password|heslo|session/i.test(text) &&
  text.indexOf("tajny-token") < 0);
check("sync dokument nese pokrok/jazyk/věk/hry",
  doc.schema === 1 && doc.progress.tukni.done === 3 &&
  (doc.language === "cs" || doc.language === "sk") &&
  Array.isArray(doc.enabledGames) && doc.enabledGames.length > 0);
check("záloha nenese token serveru",
  JSON.stringify(api.backup.make()).indexOf("tajny-token") < 0);
const merged = api.sync.apply({ schema: 1, progress: {
  tukni: { done: 1, variations: {} },
  pexeso: { done: 5, variations: {} } } });
const doc2 = api.sync.document();
check("merge je monotónní (pokrok neklesá)",
  merged && doc2.progress.tukni.done === 3 &&
  doc2.progress.pexeso.done === 5);
check("i18n parita sync klíčů CZ/SK",
  Object.keys(api.strings.cs).length ===
  Object.keys(api.strings.sk).length &&
  !!api.strings.cs.pServerConnect && !!api.strings.sk.pServerConnect);
console.log("\nPASS " + (checks - failures) + " / FAIL " + failures);
process.exit(failures ? 1 : 0);
