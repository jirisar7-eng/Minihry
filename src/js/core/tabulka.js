/* Samovy minihry 0.19.3 — týdenní tabulka soupeření (modul).
   Rozhodnutí Jiřího 17. 12. 2026: bez svolení rodiče se doplní
   náhodná přezdívka. Dítě je v tabulce jen pod náhodnou
   přezdívkou; ukládá se jen přezdívka + věková kategorie + body
   za dohrané hry (ne za rychlost). Rodič za PINem může přezdívku
   změnit, tabulku vypnout a data ze serveru smazat.
   Bez připojení rodiče (výchozí stav, server neaktivovaný) se nic
   neposílá; body se počítají lokálně a čekají na odeslání.
   Stav per profil v klíči samovy-minihry-tabulka, není v záloze. */
var BOARD_KEY = "samovy-minihry-tabulka";
var BOARD_NICKNAMES = {
  cs: {
    first: ["Veselá","Rychlá","Tichá","Zlatá","Modrá","Zelená","Hravá","Statečná","Klidná","Jasná"],
    second: ["liška","sova","veverka","želva","kometa","hvězda","duha","vlna","bříza","ještěrka"]
  },
  sk: {
    first: ["Veselá","Rýchla","Tichá","Zlatá","Modrá","Zelená","Hravá","Statočná","Pokojná","Jasná"],
    second: ["líška","sova","veverička","korytnačka","kométa","hviezda","dúha","vlna","breza","jašterica"]
  }
};
function boardRandomNickname() {
  var words = BOARD_NICKNAMES[lang === "sk" ? "sk" : "cs"];
  return words.first[Math.floor(Math.random() * words.first.length)] + " " +
    words.second[Math.floor(Math.random() * words.second.length)] + " " +
    (10 + Math.floor(Math.random() * 90));
}
function boardWeekKey(ms) {
  var d = new Date(ms || Date.now());
  var date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  var day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  var ys = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  var week = Math.ceil((((date - ys) / 86400000) + 1) / 7);
  return date.getUTCFullYear() + "-W" + String(week).padStart(2, "0");
}
function boardStateAll() {
  var v = storeGetObj(BOARD_KEY);
  return isPlainObject(v.profiles) ? v : { profiles: {} };
}
function boardEntry() {
  var p = activeProfile();
  if (!p) return null;
  var all = boardStateAll();
  var e = all.profiles[p.id];
  if (!isPlainObject(e)) {
    e = { enabled: true, nickname: boardRandomNickname(),
      profileKey: newUuid(), token: "", week: boardWeekKey(),
      points: 0, pending: 0 };
    all.profiles[p.id] = e;
    storeSet(BOARD_KEY, all);
  }
  if (e.week !== boardWeekKey()) {
    e.week = boardWeekKey(); e.points = 0; e.pending = 0;
    all.profiles[p.id] = e; storeSet(BOARD_KEY, all);
  }
  return e;
}
function boardSave(e) {
  var p = activeProfile(); if (!p) return;
  var all = boardStateAll(); all.profiles[p.id] = e;
  storeSet(BOARD_KEY, all);
}
function boardValidNickname(s) {
  return typeof s === "string" && s.trim().length >= 2 &&
    s.trim().length <= 24 && !/\d{4,}/.test(s) &&
    /^[\p{L}\p{N}][\p{L}\p{N} _.-]*$/u.test(s.trim());
}
function boardServerReady() {
  var st = syncServerState();
  return validServerUrl(st.url) ? st : null;
}
function boardFetch(path, options) {
  if (!boardServerReady()) return Promise.reject(new Error("no-server"));
  options = options || {};
  var e0 = boardEntry();
  if (e0 && e0.token) options.boardToken = e0.token;
  return syncFetch(path, options);
}
function boardJoin(e) {
  var p = activeProfile();
  return boardFetch("/v1/leaderboard", { method: "POST",
    body: JSON.stringify({ profileKey: e.profileKey,
      age: p ? p.age : age, nickname: e.nickname, lang: lang }) })
    .then(function (r) {
      if (r && r.token) { e.token = r.token; boardSave(e); }
      return e;
    });
}
function boardFlush(e) {
  if (!e || !e.enabled || !boardServerReady()) return Promise.resolve(e);
  var step = e.token ? Promise.resolve(e) : boardJoin(e);
  return step.then(function () {
    var chain = Promise.resolve();
    var send = function () {
      if (!e.pending) return Promise.resolve();
      return boardFetch("/v1/leaderboard/points", { method: "POST",
        body: JSON.stringify({ profileKey: e.profileKey,
          gameId: e.lastGame || "tukni" }) })
        .then(function (r) {
          /* Server připisuje nejvýš jednou za 20 s a při stropu
             vrací awarded 0. Čekající bod se smí odečíst jen za
             skutečně připsané body, jinak by se offline nasbírané
             body při odeslání zahodily (audit 18. 12. 2026). */
          if (!r || !r.awarded) { boardSave(e); return; }
          e.pending--; boardSave(e); return send();
        });
    };
    return chain.then(send);
  }).then(function () { return e; }).catch(function () { return e; });
}
function boardGameFinished(gameId) {
  var e = boardEntry();
  if (!e || !e.enabled) return;
  e.points = Math.min(1000, (e.points || 0) + 10);
  e.pending = Math.min(100, (e.pending || 0) + 1);
  e.lastGame = gameId;
  boardSave(e);
  boardFlush(e);
}
function renderBoard() {
  var box = $("board-list");
  if (!box) return;
  var e = boardEntry();
  $("board-title").textContent = t("boardTitle");
  $("board-intro").textContent = t("boardIntro");
  box.innerHTML = "";
  if (!e || !e.enabled) {
    box.textContent = t("boardDisabled"); return;
  }
  var mine = document.createElement("div");
  mine.className = "board-row own";
  mine.textContent = e.nickname + " (" + t("boardYou") + ") · " +
    (e.points || 0) + " " + t("boardPoints");
  box.appendChild(mine);
  if (!boardServerReady()) {
    var off = document.createElement("p");
    off.className = "muted"; off.textContent = t("boardOffline");
    box.appendChild(off); return;
  }
  var p = activeProfile();
  boardFlush(e).then(function () {
    return boardFetch("/v1/leaderboard?age=" +
      encodeURIComponent(p ? p.age : age) + "&profileKey=" +
      encodeURIComponent(e.profileKey), { method: "GET" });
  }).then(function (r) {
    box.innerHTML = "";
    var rows = (r.neighborhood && r.neighborhood.length)
      ? r.neighborhood : (r.top || []);
    if (!rows.length) { box.textContent = t("boardEmpty"); return; }
    if (r.own) {
      var head = document.createElement("p");
      head.className = "board-rank";
      head.textContent = t("boardRank") + ": " + r.own.rank + ". · " +
        r.own.points + " " + t("boardPoints");
      box.appendChild(head);
    }
    rows.forEach(function (row) {
      var div = document.createElement("div");
      div.className = "board-row" + (row.own ? " own" : "");
      div.textContent = row.rank + ". " + row.nickname + " · " +
        row.points + " " + t("boardPoints");
      box.appendChild(div);
    });
  }).catch(function () {
    var off = document.createElement("p");
    off.className = "muted"; off.textContent = t("boardOffline");
    box.appendChild(off);
  });
}
function renderParentBoard() {
  var e = boardEntry();
  if (!e) return;
  $("p-board-title").textContent = t("pBoard");
  $("p-board-text").textContent = t("pBoardText");
  var p = activeProfile();
  $("p-board-profile").textContent = t("pBoardProfile") + ": " +
    profileDisplayName(p) + " · " + (p ? p.age : age);
  var toggle = $("board-toggle");
  toggle.textContent = e.enabled ? t("pBoardOn") : t("pBoardOff");
  toggle.className = "toggle" + (e.enabled ? " on" : "");
  toggle.setAttribute("aria-pressed", e.enabled ? "true" : "false");
  $("board-nickname-label").textContent = t("pBoardNickname");
  var input = $("board-nickname");
  if (document.activeElement !== input) input.value = e.nickname;
  $("board-save").textContent = t("pBoardSave");
  $("board-random").textContent = t("pBoardRandom");
  $("board-delete").textContent = t("pBoardDelete");
}
function boardDeleteServer(e) {
  if (!e.token || !boardServerReady()) return Promise.resolve();
  return boardFetch("/v1/leaderboard?profileKey=" +
    encodeURIComponent(e.profileKey), { method: "DELETE" })
    .catch(function () {});
}
function bindBoard() {
  $("board-toggle").addEventListener("click", function () {
    if (!requireParent()) return;
    var e = boardEntry();
    e.enabled = !e.enabled;
    if (!e.enabled) {
      boardDeleteServer(e).then(function () {
        e.token = ""; e.pending = 0; boardSave(e);
        renderParentBoard(); renderBoard();
      });
    }
    boardSave(e); renderParentBoard(); renderBoard();
  });
  $("board-save").addEventListener("click", function () {
    if (!requireParent()) return;
    var e = boardEntry();
    var name = $("board-nickname").value.replace(/\s+/g, " ").trim();
    if (!boardValidNickname(name)) { parentNote(t("pBoardBadNickname")); return; }
    e.nickname = name; boardSave(e);
    var done = function () {
      parentNote(t("pBoardSaved"), true);
      renderParentBoard(); renderBoard();
    };
    if (e.token && boardServerReady()) {
      boardFetch("/v1/leaderboard", { method: "PUT",
        body: JSON.stringify({ profileKey: e.profileKey, nickname: name }) }).then(done).catch(done);
    } else done();
  });
  $("board-random").addEventListener("click", function () {
    if (!requireParent()) return;
    $("board-nickname").value = boardRandomNickname();
    $("board-save").click();
  });
  $("board-delete").addEventListener("click", function () {
    if (!requireParent()) return;
    if (!window.confirm(t("pBoardDeleteConfirm"))) return;
    var e = boardEntry();
    boardDeleteServer(e).then(function () {
      e.token = ""; e.profileKey = newUuid();
      e.nickname = boardRandomNickname(); e.points = 0; e.pending = 0;
      boardSave(e);
      parentNote(t("pBoardDeleted"), true);
      renderParentBoard(); renderBoard();
    });
  });
}
