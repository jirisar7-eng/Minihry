/* Samovy minihry 0.19.5 — Synthesis Updater (modul).
   Společný kontrakt metadat pro aplikace se Samem (návrh 17. 12. 2026):
   metadata i APK jen z vlastního serveru přes HTTPS, nabídka jen při
   vyšším versionCode, SHA-256 musí sedět před systémovým instalátorem.
   Obrazovka jen v rodičích za PINem, dítě nic nespouští, žádná
   vynucená aktualizace a žádné údaje o dítěti v dotazu (prostý GET). */
var UPDATER_PRODUCT = "samovy-minihry";
var UPDATER_VERSION_CODE = 1905;
var UPDATER_METADATA_URL =
  "https://soubory.tatovacesta.cz/samovy-minihry/metadata.json";
var UPDATER_APK_PREFIX =
  "https://soubory.tatovacesta.cz/samovy-minihry/";
/* Stav: klid | kontroluju | aktualni | nova | stahuju | overuju |
   pripraveno | sha-chyba | chyba. Metadata drží jen v paměti. */
var updaterState = { kind: "klid", metadata: null, percent: 0,
  done: 0, total: 0, blobUrl: null };
var updaterAbort = null;

function updaterNotes(value) {
  if (!Array.isArray(value)) return [];
  return value.filter(function (x) {
    return typeof x === "string" && x.trim() !== "";
  }).map(function (x) { return x.trim(); }).slice(0, 5);
}
/* Přísná validace kontraktu; cokoli mimo tvar = žádná nabídka. */
function updaterValidate(data) {
  if (typeof data !== "object" || data === null) return null;
  if (data.productId !== UPDATER_PRODUCT) return null;
  if (typeof data.versionName !== "string" ||
      !/^\d+\.\d+\.\d+$/.test(data.versionName)) return null;
  if (!Number.isInteger(data.versionCode) || data.versionCode <= 0) return null;
  if (typeof data.apkUrl !== "string" ||
      data.apkUrl.indexOf(UPDATER_APK_PREFIX) !== 0 ||
      data.apkUrl.slice(-4) !== ".apk") return null;
  if (typeof data.sha256 !== "string" ||
      !/^[0-9a-fA-F]{64}$/.test(data.sha256)) return null;
  if (!Number.isInteger(data.sizeBytes) || data.sizeBytes <= 0) return null;
  var notes = (typeof data.releaseNotes === "object" &&
    data.releaseNotes !== null) ? data.releaseNotes : {};
  var cs = updaterNotes(notes.cs), sk = updaterNotes(notes.sk);
  return {
    productId: UPDATER_PRODUCT,
    versionName: data.versionName,
    versionCode: data.versionCode,
    apkUrl: data.apkUrl,
    sha256: data.sha256.toLowerCase(),
    sizeBytes: data.sizeBytes,
    waveId: (typeof data.waveId === "string" &&
      /^SYN-VLNA-\d{4}-\d{2}-\d{2}$/.test(data.waveId)) ? data.waveId : null,
    releaseNotes: { cs: cs.length ? cs : sk, sk: sk.length ? sk : cs },
    minSupportedVersionCode:
      (Number.isInteger(data.minSupportedVersionCode) &&
        data.minSupportedVersionCode > 0)
        ? data.minSupportedVersionCode : null
  };
}
function updaterBridge() {
  var b = window.SamovyMinihryAndroid;
  return (b && typeof b.downloadAndInstallUpdate === "function") ? b : null;
}
function updaterMb(bytes) {
  return Math.max(1, Math.round(bytes / 1048576));
}
function updaterSet(kind, extra) {
  updaterState.kind = kind;
  if (extra) Object.keys(extra).forEach(function (k) {
    updaterState[k] = extra[k];
  });
  renderUpdater();
}
async function updaterCheck(fetchFn) {
  updaterSet("kontroluju");
  try {
    var res = await (fetchFn || fetch)(UPDATER_METADATA_URL,
      { cache: "no-store" });
    if (!res.ok) throw new Error("http-" + res.status);
    var metadata = updaterValidate(await res.json());
    if (!metadata) throw new Error("neplatna-metadata");
    updaterSet(metadata.versionCode > UPDATER_VERSION_CODE
      ? "nova" : "aktualni", { metadata: metadata });
  } catch (e) {
    updaterSet("chyba");
  }
  return updaterState.kind;
}
function updaterShaHex(buffer) {
  return Array.prototype.map.call(new Uint8Array(buffer), function (b) {
    return b.toString(16).padStart(2, "0");
  }).join("");
}
/* Web/PWA: stažení s procenty, ověření SHA v prohlížeči a teprve
   pak nabídka souboru; v APK totéž dělá nativní most. */
async function updaterDownloadWeb(metadata) {
  updaterAbort = (typeof AbortController !== "undefined")
    ? new AbortController() : null;
  try {
    var res = await fetch(metadata.apkUrl, updaterAbort
      ? { signal: updaterAbort.signal } : {});
    if (!res.ok || !res.body) throw new Error("http");
    var reader = res.body.getReader();
    var chunks = [], done = 0;
    for (;;) {
      var part = await reader.read();
      if (part.done) break;
      chunks.push(part.value);
      done += part.value.length;
      updaterSet("stahuju", { done: done, total: metadata.sizeBytes,
        percent: Math.min(100, Math.round(done / metadata.sizeBytes * 100)) });
    }
    updaterSet("overuju");
    var blob = new Blob(chunks,
      { type: "application/vnd.android.package-archive" });
    if (blob.size !== metadata.sizeBytes) {
      updaterSet("sha-chyba"); return;
    }
    var digest = await crypto.subtle.digest("SHA-256",
      await blob.arrayBuffer());
    if (updaterShaHex(digest) !== metadata.sha256) {
      updaterSet("sha-chyba"); return;
    }
    if (updaterState.blobUrl) URL.revokeObjectURL(updaterState.blobUrl);
    updaterSet("pripraveno", { blobUrl: URL.createObjectURL(blob) });
  } catch (e) {
    updaterSet(e && e.name === "AbortError" ? "nova" : "chyba");
  } finally {
    updaterAbort = null;
  }
}
function updaterDownload() {
  var metadata = updaterState.metadata;
  if (!metadata || !requireParent()) return;
  updaterSet("stahuju", { percent: 0, done: 0, total: metadata.sizeBytes });
  var bridge = updaterBridge();
  if (bridge) {
    var ok = false;
    try {
      ok = bridge.downloadAndInstallUpdate(metadata.apkUrl,
        metadata.sha256, metadata.versionCode, lang) === true;
    } catch (e) { ok = false; }
    if (!ok) updaterSet("chyba");
  } else {
    updaterDownloadWeb(metadata);
  }
}
function updaterCancel() {
  var bridge = updaterBridge();
  if (bridge && typeof bridge.cancelUpdate === "function") {
    try { bridge.cancelUpdate(); } catch (e) { /* už doběhlo */ }
  }
  if (updaterAbort) updaterAbort.abort();
}
function updaterInstall() {
  if (!requireParent()) return;
  var bridge = updaterBridge();
  if (bridge && typeof bridge.installPreparedUpdate === "function") {
    var ok = false;
    try { ok = bridge.installPreparedUpdate() === true; } catch (e) {}
    if (!ok) updaterSet("chyba");
    return;
  }
  if (updaterState.blobUrl && updaterState.metadata) {
    var a = document.createElement("a");
    a.href = updaterState.blobUrl;
    a.download = "samovy-minihry-" +
      updaterState.metadata.versionName + ".apk";
    a.click();
  }
}
/* Události z nativního mostu APK: sam-updater {state,percent,done,total}. */
function bindUpdater() {
  window.addEventListener("sam-updater", function (e) {
    var d = e.detail || {};
    if (d.state === "downloading") {
      updaterSet("stahuju", { percent: d.percent || 0,
        done: d.done || 0, total: d.total || 0 });
    } else if (d.state === "verifying") updaterSet("overuju");
    else if (d.state === "ready") updaterSet("pripraveno");
    else if (d.state === "sha-mismatch") updaterSet("sha-chyba");
    else if (d.state === "cancelled") updaterSet("nova");
    else if (d.state === "error") updaterSet("chyba");
  });
  var check = $("updater-check");
  if (check) check.addEventListener("click", function () {
    if (requireParent()) updaterCheck();
  });
}
function updaterButton(label, primary, onClick) {
  var b = document.createElement("button");
  b.type = "button";
  b.className = primary ? "btn" : "btn secondary";
  b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}
function renderUpdater() {
  var box = $("updater-body");
  if (!box) return;
  $("p-updater-title").textContent = t("pUpdater");
  $("p-updater-text").textContent = t("pUpdaterText");
  box.innerHTML = "";
  var st = updaterState, m = st.metadata;
  var p = document.createElement("p");
  p.className = "muted";
  p.setAttribute("role", "status");
  var actions = document.createElement("div");
  actions.className = "parent-actions";
  if (st.kind === "klid" || st.kind === "aktualni") {
    p.textContent = tf("pUpdaterCurrent", { version: VERSION });
    actions.appendChild(updaterButton(t("pUpdaterCheck"), false,
      function () { if (requireParent()) updaterCheck(); }));
  } else if (st.kind === "kontroluju") {
    p.textContent = t("pUpdaterChecking");
  } else if (st.kind === "nova" && m) {
    p.textContent = tf("pUpdaterNew",
      { version: m.versionName, mb: updaterMb(m.sizeBytes) });
    box.appendChild(p);
    if (m.waveId) {
      var wave = document.createElement("p");
      wave.className = "muted";
      wave.textContent = tf("pUpdaterWave", { wave: m.waveId });
      box.appendChild(wave);
    }
    var notes = m.releaseNotes[lang] || [];
    if (notes.length) {
      var head = document.createElement("p");
      head.className = "updater-notes-head";
      head.textContent = t("pUpdaterWhatsNew");
      box.appendChild(head);
      var list = document.createElement("ul");
      list.className = "updater-notes";
      notes.forEach(function (note) {
        var li = document.createElement("li");
        li.textContent = note;
        list.appendChild(li);
      });
      box.appendChild(list);
    }
    if (m.minSupportedVersionCode &&
        UPDATER_VERSION_CODE < m.minSupportedVersionCode) {
      var un = document.createElement("p");
      un.className = "muted";
      un.textContent = t("pUpdaterUnsupported");
      box.appendChild(un);
    }
    if (!updaterBridge()) {
      var web = document.createElement("p");
      web.className = "muted";
      web.textContent = t("pUpdaterWeb");
      box.appendChild(web);
    }
    actions.appendChild(updaterButton(t("pUpdaterDownload"), true,
      updaterDownload));
    actions.appendChild(updaterButton(t("pUpdaterLater"), false,
      function () { updaterSet("klid"); }));
    box.appendChild(actions);
    return;
  } else if (st.kind === "stahuju") {
    p.textContent = tf("pUpdaterDownloading", { percent: st.percent,
      done: updaterMb(st.done), total: updaterMb(st.total) });
    box.appendChild(p);
    var bar = document.createElement("div");
    bar.className = "updater-bar";
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-valuenow", String(st.percent));
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", "100");
    var fill = document.createElement("div");
    fill.className = "updater-bar-fill";
    fill.style.width = st.percent + "%";
    bar.appendChild(fill);
    box.appendChild(bar);
    actions.appendChild(updaterButton(t("pUpdaterCancel"), false,
      updaterCancel));
    box.appendChild(actions);
    return;
  } else if (st.kind === "overuju") {
    p.textContent = t("pUpdaterVerifying");
  } else if (st.kind === "pripraveno") {
    p.textContent = t("pUpdaterReady");
    actions.appendChild(updaterButton(t("pUpdaterInstall"), true,
      updaterInstall));
    actions.appendChild(updaterButton(t("pUpdaterLater"), false,
      function () { updaterSet("klid"); }));
  } else if (st.kind === "sha-chyba") {
    p.textContent = t("pUpdaterShaError");
    actions.appendChild(updaterButton(t("pUpdaterRetry"), false,
      function () { if (requireParent()) updaterCheck(); }));
  } else {
    p.textContent = t("pUpdaterError");
    actions.appendChild(updaterButton(t("pUpdaterRetry"), false,
      function () { if (requireParent()) updaterCheck(); }));
  }
  box.appendChild(p);
  if (actions.children.length) box.appendChild(actions);
}
