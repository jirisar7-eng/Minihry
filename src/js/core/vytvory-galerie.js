/* Samovy minihry 0.16.5 — galerie výtvorů per profil (modul).
   Galerie je jen v rodičovské části za PINem; rodič si vybere
   profil, jehož výtvory vidí, může jeden výtvor stáhnout jako
   obrázek nebo smazat. Dítě galerii ani export nevidí. Data
   drží vytvory-data.js, tady je jen vykreslení a export.
   Všechny texty jdou přes textContent/setAttribute a náhled
   se skládá jen ze sanitizovaných hodnot (XSS obrana). */
var galleryProfileId = null; /* profil zobrazený v galerii */

function galleryProfile() {
  if (!profilesState) return null;
  var p = profilesState.profiles.filter(function (x) {
    return x.id === galleryProfileId;
  })[0];
  if (!p) {
    p = activeProfile();
    galleryProfileId = p ? p.id : null;
  }
  return p;
}
function creationMetaText(rec) {
  var game = catalogGame(rec.game);
  var when = "";
  try {
    var atDate = new Date(rec.at);
    if (!isNaN(atDate.getTime()))
      when = atDate.toLocaleDateString(lang === "sk" ? "sk-SK" : "cs-CZ");
  } catch (e) {}
  return (game ? game.name[lang] : rec.game) +
    (rec.variation ? " · " + variationName(rec.game, rec.variation) : "") +
    (when ? " · " + when : "");
}
function creationPreview(rec) {
  var box = document.createElement("div");
  box.className = "creation-preview";
  box.setAttribute("role", "img");
  box.setAttribute("aria-label",
    tf("pCreationPreview", { x: creationMetaText(rec) }));
  var d = isPlainObject(rec.data) ? rec.data : {};
  if (rec.game === "kresleni" && Array.isArray(d.strokes)) {
    box.innerHTML = creationSvg(rec, true);
  } else if (rec.game === "nalepky" && Array.isArray(d.stickers)) {
    var scene = (typeof STICKER_SCENES !== "undefined" &&
      STICKER_SCENES[rec.variation]) || null;
    if (scene) box.style.background = scene.bg;
    d.stickers.forEach(function (st) {
      if (!isPlainObject(st) || typeof st.e !== "string") return;
      var el = document.createElement("span");
      el.className = "mini-sticker";
      el.setAttribute("aria-hidden", "true");
      el.textContent = st.e;
      el.style.left = Math.min(100, Math.max(0, st.x || 0)) + "%";
      el.style.top = Math.min(100, Math.max(0, st.y || 0)) + "%";
      box.appendChild(el);
    });
  } else if (rec.game === "omalovanky" && typeof d.img === "string" &&
      /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(d.img)) {
    var im = document.createElement("img");
    im.loading = "lazy"; im.decoding = "async";
    im.src = d.img; im.alt = "";
    box.appendChild(im);
  } else if (rec.game === "mozaika" && Array.isArray(d.fills)) {
    var grid = document.createElement("div");
    grid.className = "mini-mosaic";
    grid.setAttribute("aria-hidden", "true");
    var cols = Math.min(12, Math.max(1, d.cols || 8));
    grid.style.gridTemplateColumns = "repeat(" + cols + ",1fr)";
    d.fills.forEach(function (f) {
      var cell = document.createElement("span");
      if (backupHex(f)) cell.style.background = f;
      grid.appendChild(cell);
    });
    box.appendChild(grid);
  }
  return box;
}
function xmlEscape(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
/* SVG podoba výtvoru pro náhled kreslení i stažení (export).
   Jen sanitizované hodnoty: barvy přes backupHex, souřadnice
   oříznuté do rozsahu, text nálepek escapovaný. */
function creationSvg(rec, preview) {
  var d = isPlainObject(rec.data) ? rec.data : {};
  var head = '<svg xmlns="http://www.w3.org/2000/svg" ' +
    'viewBox="0 0 100 67"' +
    (preview ? ' aria-hidden="true"' : ' width="1000" height="670"') + ">";
  if (rec.game === "kresleni" && Array.isArray(d.strokes)) {
    var svg = head + '<rect x="0" y="0" width="100" height="67" fill="' +
      (backupHex(d.bg) || "#FFFFFF") + '"/>';
    d.strokes.forEach(function (st) {
      if (!isPlainObject(st) || !Array.isArray(st.points)) return;
      var pts = st.points.filter(function (p) {
        return Array.isArray(p) && typeof p[0] === "number" &&
          typeof p[1] === "number";
      }).map(function (p) {
        return (Math.min(1, Math.max(0, p[0])) * 100).toFixed(1) + "," +
          (Math.min(1, Math.max(0, p[1])) * 67).toFixed(1);
      }).join(" ");
      if (!pts) return;
      svg += '<polyline points="' + pts + '" fill="none" stroke="' +
        (backupHex(st.color) || "#222222") + '" stroke-width="' +
        Math.max(1, Math.min(80, st.width || 18) / 9) +
        '" stroke-linecap="round" stroke-linejoin="round"/>';
    });
    return svg + "</svg>";
  }
  if (rec.game === "mozaika" && Array.isArray(d.fills)) {
    var cols = Math.min(12, Math.max(1, d.cols || 8));
    var rows = Math.max(1, Math.ceil(d.fills.length / cols));
    var cw = 100 / cols, ch = 67 / rows;
    var out = head + '<rect x="0" y="0" width="100" height="67" ' +
      'fill="#FFFFFF"/>';
    d.fills.forEach(function (f, i) {
      if (!backupHex(f)) return;
      out += '<rect x="' + ((i % cols) * cw).toFixed(2) + '" y="' +
        (Math.floor(i / cols) * ch).toFixed(2) + '" width="' +
        cw.toFixed(2) + '" height="' + ch.toFixed(2) +
        '" fill="' + f + '"/>';
    });
    return out + "</svg>";
  }
  if (rec.game === "nalepky" && Array.isArray(d.stickers)) {
    var nal = head + '<rect x="0" y="0" width="100" height="67" ' +
      'fill="#EEF6F3"/>';
    d.stickers.forEach(function (st) {
      if (!isPlainObject(st) || typeof st.e !== "string") return;
      nal += '<text x="' +
        Math.min(100, Math.max(0, st.x || 0)) + '" y="' +
        Math.min(100, Math.max(0, st.y || 0)) * 0.67 +
        '" font-size="9" text-anchor="middle" ' +
        'dominant-baseline="middle">' + xmlEscape(st.e) + "</text>";
    });
    return nal + "</svg>";
  }
  return head + "</svg>";
}
/* Stažení jednoho výtvoru — jen za PINem (volající i tady).
   Omalovánka jako obrázek, ostatní jako SVG. Nic se neposílá
   ven, soubor vzniká lokálně po ťuknutí rodiče. */
function exportCreation(rec) {
  if (!requireParent()) return false;
  var clean = sanitizeCreation(rec);
  if (!clean) return false;
  try {
    var blob, name = "samovy-minihry-vytvor-" + clean.game;
    if (clean.game === "omalovanky") {
      var m = clean.data.img.match(
        /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/);
      if (!m) return false;
      var bin = atob(m[2]), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      blob = new Blob([bytes], { type: "image/" + m[1] });
      name += m[1] === "png" ? ".png" : ".jpg";
    } else {
      blob = new Blob([creationSvg(clean, false)],
        { type: "image/svg+xml;charset=utf-8" });
      name += ".svg";
    }
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () {
      try { URL.revokeObjectURL(a.href); } catch (e) {}
    }, 1000);
    parentNote(t("pCreationExported"), true);
    return true;
  } catch (e) {
    parentNote(t("pCreationExportFail"), false);
    return false;
  }
}
/* Tisk jednoho výtvoru — jen za PINem, jedna stránka s názvem
   a profilem. V APK WebView tisk není (text u omalovánek to
   říká), rodič může výtvor stáhnout jako obrázek. */
function printCreation(rec, profile) {
  if (!requireParent()) return false;
  var clean = sanitizeCreation(rec);
  if (!clean) return false;
  var area = $("print-area");
  area.innerHTML = "";
  var page = document.createElement("div");
  page.className = "print-page";
  var title = document.createElement("h2");
  title.textContent = creationMetaText(clean) +
    (profile ? " · " + profileDisplayName(profile) : "");
  page.appendChild(title);
  if (clean.game === "omalovanky") {
    var im = document.createElement("img");
    im.src = clean.data.img;
    im.alt = title.textContent;
    page.appendChild(im);
  } else {
    var holder = document.createElement("div");
    holder.className = "print-creation-svg";
    holder.innerHTML = creationSvg(clean, false);
    page.appendChild(holder);
  }
  area.appendChild(page);
  document.body.classList.add("printing-coloring");
  try { window.print(); } catch (e) {}
  document.body.classList.remove("printing-coloring");
  return true;
}
function renderCreations() {
  return withFocusRestore(function () { renderCreationsInner(); },
    $("p-creations-title"));
}
function renderCreationsInner() {
  var host = $("parent-gallery");
  if (!host || !profilesState) return;
  var profile = galleryProfile();
  var list = loadCreations(profile.id);
  var total = creationsMapCount(loadAllCreations());
  /* Výběr profilu galerie (jen rodiče za PINem). */
  var picker = $("gallery-profiles");
  picker.innerHTML = "";
  picker.setAttribute("aria-label", t("pCreationsProfile"));
  profilesState.profiles.forEach(function (p) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "gallery-profile-btn prof-color-" + p.color +
      (p.id === profile.id ? " on" : "");
    b.dataset.galleryProfile = p.id;
    b.dataset.focusKey = "gallery-profile:" + p.id;
    b.setAttribute("aria-pressed", p.id === profile.id ? "true" : "false");
    b.textContent = profileDisplayName(p) + " (" +
      loadCreations(p.id).length + ")";
    b.addEventListener("click", function () {
      if (!requireParent()) return;
      galleryProfileId = p.id;
      renderCreations();
    });
    picker.appendChild(b);
  });
  $("p-creations-count").textContent = tf("pCreationsCount", {
    name: profileDisplayName(profile), n: list.length,
    max: MAX_CREATIONS, total: total, totalMax: MAX_CREATIONS_TOTAL });
  $("p-creations-count").setAttribute("role", "status");
  $("creations-delete-all").classList.toggle("hidden", list.length === 0);
  host.innerHTML = "";
  if (!list.length) {
    var empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = tf("galleryEmpty",
      { name: profileDisplayName(profile) });
    host.appendChild(empty);
    return;
  }
  var gallery = document.createElement("div");
  gallery.className = "gallery";
  gallery.setAttribute("role", "list");
  gallery.setAttribute("aria-label",
    tf("pGalleryLabel", { name: profileDisplayName(profile) }));
  list.slice().reverse().forEach(function (rec) {
    var card = document.createElement("article");
    card.className = "creation";
    card.setAttribute("role", "listitem");
    card.dataset.creation = rec.id;
    card.appendChild(creationPreview(rec));
    var meta = document.createElement("div");
    meta.className = "creation-meta";
    meta.textContent = creationMetaText(rec);
    card.appendChild(meta);
    var actions = document.createElement("div");
    actions.className = "creation-actions";
    var exp = document.createElement("button");
    exp.type = "button"; exp.className = "btn secondary";
    exp.dataset.creationExport = rec.id;
    exp.dataset.focusKey = "creation-export:" + rec.id;
    exp.setAttribute("aria-label",
      t("pCreationExport") + ": " + meta.textContent);
    exp.textContent = t("pCreationExport");
    exp.addEventListener("click", function () {
      exportCreation(rec);
    });
    var del = document.createElement("button");
    del.type = "button"; del.className = "btn danger";
    del.dataset.creationDelete = rec.id;
    del.dataset.focusKey = "creation:" + rec.id;
    del.setAttribute("aria-label",
      t("creationDelete") + ": " + meta.textContent);
    del.textContent = t("creationDelete");
    del.addEventListener("click", function () {
      if (!requireParent()) return;
      if (deleteCreation(rec.id, profile.id)) {
        renderCreations();
        parentNote(t("creationDeleted"), true);
      } else {
        parentNote(t("pCreationDeleteFail"), false);
      }
    });
    var prn = document.createElement("button");
    prn.type = "button"; prn.className = "btn secondary";
    prn.dataset.creationPrint = rec.id;
    prn.dataset.focusKey = "creation-print:" + rec.id;
    prn.setAttribute("aria-label",
      t("pCreationPrint") + ": " + meta.textContent);
    prn.textContent = t("pCreationPrint");
    prn.addEventListener("click", function () {
      printCreation(rec, profile);
    });
    actions.appendChild(exp);
    actions.appendChild(prn);
    actions.appendChild(del);
    card.appendChild(actions);
    gallery.appendChild(card);
  });
  host.appendChild(gallery);
}
