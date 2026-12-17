/* Rozcestník rodičů: jedno téma na stránku (Jiří 17. 12.),
   0.19.5 témata seskupená do kategorií (Jiří 17. 12. 22:21)
   a přihlášení Synthesis ID zvýrazněné nahoře (22:22). */
var PARENT_CATEGORIES = [
  ["pCatChild", ["p-profiles-title", "p-age-title",
    "p-games-title", "p-adapt-title", "p-play-title",
    "p-progress-title", "p-creations-title", "p-print-title",
    "p-board-title"]],
  ["pCatSettings", ["p-lang-title", "p-sound-title",
    "p-access-title"]],
  ["pCatAccount", ["p-id-title", "p-sync-title",
    "p-control-title"]],
  ["pCatSecurity", ["p-pin-title", "p-backup-title",
    "p-erase-title"]],
  ["pCatApp", ["p-guide-title", "p-updater-title",
    "p-about-title"]]
];
function parentCategoryOf(card) {
  var id = card.getAttribute("aria-labelledby") || "";
  for (var c = 0; c < PARENT_CATEGORIES.length; c++)
    if (PARENT_CATEGORIES[c][1].indexOf(id) >= 0) return c;
  return PARENT_CATEGORIES.length - 1;
}
function parentMenuButton(cards, i, extraClass, label) {
  var h = cards[i].querySelector("h3");
  var b = document.createElement("button");
  b.type = "button";
  b.className = "pmi" + (extraClass ? " " + extraClass : "");
  b.dataset.parentPage = i;
  b.textContent = label || (h ? h.textContent : String(i + 1));
  b.addEventListener("click", function () {
    if (!requireParent()) return;
    parentPage = i;
    applyParentPages();
    var head = cards[i].querySelector("h3");
    if (head) { head.setAttribute("tabindex", "-1"); head.focus(); }
  });
  return b;
}
var parentPage = null;
var guidePage = null;
function parentCards() {
  return Array.prototype.slice.call(
    document.querySelectorAll("#screen-parent .parent-card"));
}
function applyParentPages() {
  var screen = $("screen-parent");
  if (!screen) return;
  var cards = parentCards();
  var menu = $("pmenu");
  if (!menu) {
    menu = document.createElement("nav");
    menu.id = "pmenu";
    menu.className = "pmenu";
    var note = $("parent-note");
    note.parentNode.insertBefore(menu, note.nextSibling);
  }
  menu.innerHTML = "";
  var back = $("pmb");
  if (!back) {
    back = document.createElement("button");
    back.type = "button";
    back.id = "pmb";
    back.className = "btn secondary pmb";
    back.addEventListener("click", function () {
      parentPage = null;
      if (document.activeElement) document.activeElement.blur();
      applyParentPages();
    });
    menu.parentNode.insertBefore(back, menu.nextSibling);
  }
  back.textContent = t("pMenuBack");
  /* Práce uvnitř karty = zůstat na její stránce. */
  if (parentPage === null) {
    var active = document.activeElement;
    var inCard = active && active.closest ?
      active.closest("#screen-parent .parent-card") : null;
    if (inCard) parentPage = cards.indexOf(inCard);
    else cards.forEach(function (card, i) {
      if (parentPage === null &&
          card.querySelector(".confirm-box:not(.hidden)," +
            ".profile-form:not(.hidden)")) parentPage = i;
    });
  }
  if (parentPage === null || !cards[parentPage]) {
    parentPage = null;
    back.classList.add("hidden");
    menu.classList.remove("hidden");
    var title = document.createElement("h3");
    title.className = "pmt";
    title.textContent = t("pMenuTitle");
    menu.appendChild(title);
    cards.forEach(function (card) {
      card.classList.add("hidden");
    });
    /* Zvýrazněné přihlášení Synthesis ID nahoře (za PINem). */
    var idIndex = -1;
    cards.forEach(function (card, i) {
      if (card.getAttribute("aria-labelledby") === "p-id-title")
        idIndex = i;
    });
    if (idIndex >= 0 && typeof idState === "function") {
      var st = idState();
      var stateText = idLoggedIn(st)
        ? tf("pIdStateOn", { email: st.email })
        : t("pIdStateOff");
      var loginBtn = parentMenuButton(cards, idIndex, "pmi-id",
        t("pIdTitle"));
      var state = document.createElement("span");
      state.className = "pmi-id-state";
      state.textContent = stateText;
      loginBtn.appendChild(state);
      menu.appendChild(loginBtn);
    }
    PARENT_CATEGORIES.forEach(function (cat, ci) {
      var head = document.createElement("h4");
      head.className = "pmc";
      head.textContent = t(cat[0]);
      menu.appendChild(head);
      cards.forEach(function (card, i) {
        if (parentCategoryOf(card) !== ci) return;
        menu.appendChild(parentMenuButton(cards, i,
          i === idIndex ? "pmi-id-item" : ""));
      });
    });
  } else {
    menu.classList.add("hidden");
    back.classList.remove("hidden");
    cards.forEach(function (card, i) {
      card.classList.toggle("hidden", i !== parentPage);
    });
    applyGuidePages();
  }
}
/* Průvodce: vlastní rozcestník témat. */
function applyGuidePages() {
  var box = $("parent-guide");
  if (!box) return;
  var secs = Array.prototype.slice.call(box.querySelectorAll(".guide-sec"));
  if (!secs.length) return;
  var menu = box.querySelector(".guide-menu");
  if (!menu) {
    menu = document.createElement("nav");
    menu.className = "guide-menu pmenu";
    box.insertBefore(menu, box.firstChild);
  }
  menu.innerHTML = "";
  var back = box.querySelector(".guide-back");
  if (!back) {
    back = document.createElement("button");
    back.type = "button";
    back.className = "btn secondary pmb guide-back";
    back.addEventListener("click", function () {
      guidePage = null;
      if (document.activeElement) document.activeElement.blur();
      applyGuidePages();
    });
    box.insertBefore(back, menu.nextSibling);
  }
  back.textContent = t("pMenuBack");
  if (guidePage === null || !secs[guidePage]) {
    guidePage = null;
    back.classList.add("hidden");
    menu.classList.remove("hidden");
    secs.forEach(function (sec, i) {
      sec.classList.add("hidden");
      var sum = sec.querySelector("summary");
      var b = document.createElement("button");
      b.type = "button";
      b.className = "pmi";
      b.dataset.guidePage = i;
      b.textContent = sum ? sum.textContent : String(i + 1);
      b.addEventListener("click", function () {
        guidePage = i;
        applyGuidePages();
      });
      menu.appendChild(b);
    });
  } else {
    menu.classList.add("hidden");
    back.classList.remove("hidden");
    secs.forEach(function (sec, i) {
      sec.classList.toggle("hidden", i !== guidePage);
      if (i === guidePage) sec.open = true;
    });
  }
}
