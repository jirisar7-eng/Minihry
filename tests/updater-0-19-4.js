/* Samovy minihry 0.19.5 — Synthesis Updater (jsdom, mock metadata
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
  versionName: "0.19.5",
  versionCode: 1906,
  apkUrl: "https://soubory.tatovacesta.cz/samovy-minihry/samovy-minihry-0.19.5.apk",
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
  check("verze 0.19.5 a versionCode 1905",
    api.version === "0.19.5" && api.updater.versionCode === 1905);
  check("metadata adresa je vlastní server produktu",
    api.updater.metadataUrl ===
      "https://soubory.tatovacesta.cz/samovy-minihry/metadata.json");
  const m = api.updater.validate(platna);
  check("platná metadata projdou vč. waveId a poznámek CZ/SK",
    m && m.versionName === "0.19.5" &&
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
    body.textContent.includes("0.19.5") &&
    body.textContent.includes("SYN-VLNA-2026-12-01") &&
    body.textContent.includes("Nová hra"));
  check("stejný versionCode = aktuální",
    await api.updater.check(mock({ ...platna, versionCode: 1905 })) === "aktualni");
  check("offline = chyba se Zkusit znovu, ne slepá ulička",
    await api.updater.check(async () => { throw new Error("offline"); }) === "chyba" &&
    body.textContent.includes("Zkusit znovu"));
  check("neplatná metadata = chyba, žádná nabídka",
    await api.updater.check(mock({})) === "chyba");
  check("karta aktualizace je v rodičovské části (screen-parent)",
    !!w.document.querySelector("#screen-parent #updater-body"));
  console.log(`\nUpdater 0.19.5: ${checks - failures}/${checks} OK`);
  process.exit(failures ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(1); });
