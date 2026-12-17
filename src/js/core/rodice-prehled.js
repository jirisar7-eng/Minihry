/* Samovy minihry 0.16.5 — rodičovský přehled per profil (modul).
   Jen za PINem: pokrok kategorií a variací, čas dnes a za
   týden, oblíbené hry a počet výtvorů každého profilu zvlášť.
   Žádné žebříčky ani srovnávání dětí, dítěti se přehled
   neukazuje a nic se nikam neposílá. Stažení přehledu jako
   text je v rodice-nastroje.js (progressSummaryText tady). */
function profileOverviewStats(p) {
  var categories = 0, variations = 0, finished = 0;
  GAMES.forEach(function (game) {
    var n = p.data.progress[game.id] || 0;
    finished += n;
    var byVar = p.data.progressByVar[game.id] || {};
    var tried = Object.keys(byVar).filter(function (k) {
      return byVar[k] > 0;
    }).length;
    variations += tried;
    if (n > 0 || tried > 0) categories++;
  });
  return { categories: categories, variations: variations,
    finished: finished,
    today: profileTodayMinutes(p), week: profileWeekMinutes(p),
    favorites: (p.data.favoriteGames || []).map(function (id) {
      var g = catalogGame(id);
      return g ? g.name[lang] : id;
    }),
    creations: loadCreations(p.id).length };
}
function overviewRow(label, value) {
  var row = document.createElement("div");
  row.className = "progress-row";
  var name = document.createElement("span");
  name.textContent = label;
  var count = document.createElement("span");
  count.className = "progress-count";
  count.textContent = value;
  row.appendChild(name);
  row.appendChild(count);
  return row;
}
function renderParentOverview() {
  var host = $("parent-overview");
  if (!host || !profilesState) return;
  $("p-overview-note").textContent = t("pOverviewNote");
  host.innerHTML = "";
  profilesState.profiles.forEach(function (p) {
    var st = profileOverviewStats(p);
    var det = document.createElement("details");
    det.className = "overview-profile prof-color-" + p.color;
    det.dataset.overviewProfile = p.id;
    if (p.id === profilesState.activeId) det.open = true;
    var sum = document.createElement("summary");
    sum.textContent = profileDisplayName(p) + " (" +
      t("ageMain")[p.age] + ") · " +
      tf("pOverviewFinished", { n: st.finished });
    det.appendChild(sum);
    det.appendChild(overviewRow(t("pOverviewCategoriesLabel"),
      tf("pOverviewCategories",
        { n: st.categories, total: GAMES.length })));
    det.appendChild(overviewRow(t("pOverviewVariationsLabel"),
      tf("pOverviewVariations",
        { n: st.variations, total: GAMES.reduce(function (sum, g) {
          return sum + g.variations.length; }, 0) })));
    det.appendChild(overviewRow(t("pPlayTitle"),
      tf("pOverviewTime", { today: st.today, week: st.week })));
    det.appendChild(overviewRow(t("pOverviewFavoritesLabel"),
      st.favorites.length ? st.favorites.join(", ")
        : t("pOverviewNoFavorites")));
    det.appendChild(overviewRow(t("pCreations"),
      tf("pOverviewCreations", { n: st.creations })));
    /* Sdílení pokroku jen tady za PINem (0.17.0): klidný text
       bez jména dítěte a bez srovnávání, nic se neposílá samo. */
    var shareBtn = document.createElement("button");
    shareBtn.type = "button";
    shareBtn.className = "choice balik-tool";
    shareBtn.textContent = t("pShareResult");
    shareBtn.dataset.shareProfile = p.id;
    var shareStatus = document.createElement("p");
    shareStatus.className = "muted";
    shareStatus.setAttribute("role", "status");
    shareBtn.addEventListener("click", function () {
      if (!requireParent()) return;
      var text = tf("pShareText",
        { x: st.finished, y: st.variations });
      function copied() {
        shareStatus.textContent = t("pShareCopied");
      }
      function failed() {
        shareStatus.textContent = t("pShareFailed");
      }
      try {
        if (navigator.share) {
          navigator.share({ title: t("brand"), text: text })
            .then(function () {}, function () {
              if (navigator.clipboard &&
                  navigator.clipboard.writeText)
                navigator.clipboard.writeText(text)
                  .then(copied, failed);
              else failed();
            });
        } else if (navigator.clipboard &&
            navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(copied, failed);
        } else failed();
      } catch (e) { failed(); }
    });
    det.appendChild(shareBtn);
    det.appendChild(shareStatus);
    /* Rozepsané jen hrané kategorie, aby přehled nebyl zeď
       nul; stažený text má všechny kategorie. */
    var played = GAMES.filter(function (game) {
      return (p.data.progress[game.id] || 0) > 0 ||
        Object.keys(p.data.progressByVar[game.id] || {}).length;
    });
    if (!played.length) {
      var none = document.createElement("p");
      none.className = "muted";
      none.textContent = t("pOverviewPlayedNone");
      det.appendChild(none);
    }
    played.forEach(function (game) {
      var tried = Object.keys(
        p.data.progressByVar[game.id] || {}).filter(function (k) {
          return p.data.progressByVar[game.id][k] > 0;
        }).length;
      det.appendChild(overviewRow(game.name[lang],
        (p.data.progress[game.id] || 0) + " " +
        t("pProgressUnit") + " · " +
        tf("pProgressVariations",
          { n: tried, total: game.variations.length })));
    });
    host.appendChild(det);
  });
}
/* Text přehledu ke stažení: každý profil zvlášť, bez PINu,
   bez ID a bez srovnávání; soubor vzniká jen po ťuknutí. */
function progressSummaryText() {
  var lines = [t("pProgressExportTitle") + " (" + VERSION + ")", "",
    t("pOverviewNote"), ""];
  profilesState.profiles.forEach(function (p) {
    var st = profileOverviewStats(p);
    lines.push(profileDisplayName(p) + " (" +
      t("ageMain")[p.age] + "):");
    lines.push("  " + t("pOverviewCategoriesLabel") + ": " +
      tf("pOverviewCategories",
        { n: st.categories, total: GAMES.length }));
    lines.push("  " + t("pOverviewVariationsLabel") + ": " +
      tf("pOverviewVariations",
        { n: st.variations, total: GAMES.reduce(function (sum, g) {
          return sum + g.variations.length; }, 0) }));
    lines.push("  " + t("pPlayTitle") + ": " +
      tf("pOverviewTime", { today: st.today, week: st.week }));
    lines.push("  " + t("pOverviewFavoritesLabel") + ": " +
      (st.favorites.length ? st.favorites.join(", ")
        : t("pOverviewNoFavorites")));
    lines.push("  " + t("pCreations") + ": " +
      tf("pOverviewCreations", { n: st.creations }));
    GAMES.forEach(function (game) {
      var tried = Object.keys(
        p.data.progressByVar[game.id] || {}).filter(function (k) {
          return p.data.progressByVar[game.id][k] > 0;
        }).length;
      lines.push("  " + game.name[lang] + ": " +
        (p.data.progress[game.id] || 0) + " " +
        t("pProgressUnit") + " · " +
        tf("pProgressVariations",
          { n: tried, total: game.variations.length }));
    });
    lines.push("");
  });
  return lines.join("\n");
}
