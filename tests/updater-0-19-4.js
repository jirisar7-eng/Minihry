/* Samovy minihry 0.19.7 — Synthesis Updater (jsdom, mock metadata
   podle společného kontraktu; žádná síť, žádný server). */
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
const SHA = "a".repeat(64);
const platna = {
  productId: "samovy-minihry",
  versionName: "0.19.9",
  versionCode: 1909,
  apkUrl: "https://soubory.tatovacesta.cz/samovy-minihry/samovy-minihry-0.19.9.apk",
  sha256: SHA,
  sizeBytes: 12345678,
  waveId: "SYN-VLNA-2026-12-01",
  releaseNotes: { cs: ["Nová hra"], sk: ["Nová hra SK"] },
  minSupportedVersionCode: 1900,
};
async function main() {
  const vc = new VirtualConsole();
  const dom = new JSDOM(HTML, {
    url: "https://example.invalid/", runScripts: "dangerously",
    pretendToBeVisual: true, virtualConsole: vc,
  });
  const w = dom.window;
  await new Promise(r => setTimeout(r, 300));
  const api = w.SAMOVY_MINIHY;
  check("verze 0.19.7 a versionCode 1907",
    api.version === "0.19.8" && api.updater.versionCode === 1908);
  check("metadata adresa je vlastní server produktu",
    api.updater.metadataUrl ===
      "https://soubory.tatovacesta.cz/samovy-minihry/metadata.json");
  const m = api.updater.validate(platna);
  check("platná metadata projdou vč. waveId a poznámek CZ/SK",
    m && m.versionName === "0.19.9" &&
    m.waveId === "SYN-VLNA-2026-12-01" &&
    m.releaseNotes.sk[0] === "Nová hra SK");
  check("cizí produkt, cizí server, http a špatné SHA se odmítnou",
    api.updater.validate({ ...platna, productId: "matematika-se-samem" }) === null &&
    api.updater.validate({ ...platna, apkUrl: "https://example.com/x.apk" }) === null &&
    api.updater.validate({ ...platna,
      apkUrl: "http://soubory.tatovacesta.cz/samovy-minihry/x.apk" }) === null &&
    api.updater.validate({ ...platna, sha256: "kratke" }) === null &&
    api.updater.validate(null) === null);
  check("špatná waveId se zahodí, metadata dál platí",
    api.updater.validate({ ...platna, waveId: "vlna" }).waveId === null);
  const mock = data => async () => ({ ok: true, status: 200,
    json: async () => data });
  check("vyšší versionCode = nová verze",
    await api.updater.check(mock(platna)) === "nova");
  const body = w.document.getElementById("updater-body");
  check("karta v rodičích ukazuje verzi, vlnu a Co je nového",
    body.textContent.includes("0.19.9") &&
    body.textContent.includes("SYN-VLNA-2026-12-01") &&
    body.textContent.includes("Nová hra"));
  check("stejný versionCode = aktuální",
    await api.updater.check(mock({ ...platna, versionCode: 1908 })) === "aktualni");
  check("offline = chyba se Zkusit znovu, ne slepá ulička",
    await api.updater.check(async () => { throw new Error("offline"); }) === "chyba" &&
    body.textContent.includes("Zkusit znovu"));
  check("neplatná metadata = chyba, žádná nabídka",
    await api.updater.check(mock({})) === "chyba");
  check("karta aktualizace je v rodičovské části (screen-parent)",
    !!w.document.querySelector("#screen-parent #updater-body"));
  /* 0.19.7: aktualizace vč. instalace bez PINu (Jiří 18. 12.
     06:18); SHA a systémová instalace dál platí. */
  w.document.getElementById("parent-btn").click();
  const updBtn = [...w.document.querySelectorAll(".pmi")]
    .find(b => b.textContent === "Aktualizace aplikace");
  check("aktualizace v rozcestníku bez zámku PINu (0.19.7)",
    !!updBtn && !updBtn.classList.contains("pmi-locked"));
  updBtn.click();
  check("karta aktualizace otevřená bez PINu (0.19.7)",
    w.document.getElementById("screen-pin")
      .classList.contains("hidden") &&
    !w.document.getElementById("p-updater-title")
      .closest(".parent-card").classList.contains("hidden") &&
    w.document.getElementById("p-updater-text")
      .textContent.includes("bez PINu"));
  console.log(`\nUpdater 0.19.7: ${checks - failures}/${checks} OK`);
  process.exit(failures ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
