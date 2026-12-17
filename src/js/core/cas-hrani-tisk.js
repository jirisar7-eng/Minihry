/* Samovy minihry 0.16.2 — čas hraní pro rodiče a tisk omalovánek.
   Čas se počítá jen v tomto zařízení, jen v rozehrané hře a vidí
   ho jen rodič za PINem. Dítěti se žádný čas, limit ani nátlak
   neukazuje a nic se nikam neposílá ani nezálohuje. */
var PLAY_TIME_KEY = "samovy-minihry-cas";
function playDayId(now) {
  var d = now || new Date();
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" +
    pad(d.getDate());
}
function playTimeToday() {
  var rec = storeGetObj(PLAY_TIME_KEY);
  if (rec.day !== playDayId()) return 0;
  var sec = backupInt(rec.sec, 86400);
  return sec === null ? 0 : sec;
}
function addPlaySeconds(sec) {
  var today = playTimeToday();
  storeSet(PLAY_TIME_KEY,
    { day: playDayId(), sec: Math.min(86400, today + sec) });
}
/* Bez časovače: měří se časová razítka začátku a konce rozehrané
   variace (start hry, Hotovo, odchod, pauza, skrytí stránky).
   Jedna relace se počítá nejvýš 2 hodiny, aby zapomenutá otevřená
   hra čas rodičům nenafoukla. */
var playSessionStartedAt = 0;
function playSessionStart() {
  playSessionStop();
  playSessionStartedAt = Date.now();
}
function playSessionStop() {
  if (!playSessionStartedAt) return;
  var sec = Math.round((Date.now() - playSessionStartedAt) / 1000);
  playSessionStartedAt = 0;
  if (sec > 0) addPlaySeconds(Math.min(sec, 7200));
}
try {
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) playSessionStop();
    else if (screenVisible("game") && currentGame &&
             currentVariation && !paused) playSessionStart();
  });
  window.addEventListener("pagehide", playSessionStop);
} catch (e) {}
/* Minuty profilu za dnešek / posledních 7 dní (vč. dneška)
   z playDays; budoucí dny se nepočítají. Jen pro rodiče. */
function profilePlayMinutes(p, days) {
  var today = playDayId();
  var todayMs = Date.parse(today + "T00:00:00Z");
  var sec = 0;
  (p.data.playDays || []).forEach(function (r) {
    var diff = Math.round(
      (todayMs - Date.parse(r.day + "T00:00:00Z")) / 864e5);
    if (diff >= 0 && diff < days) sec += r.sec;
  });
  if (!sec && p.data.playTime && days > 1) {
    var d0 = Math.round((todayMs -
      Date.parse(p.data.playTime.day + "T00:00:00Z")) / 864e5);
    if (d0 >= 0 && d0 < days) sec = p.data.playTime.sec;
  }
  return Math.round(sec / 60);
}
function profileWeekMinutes(p) {
  return profilePlayMinutes(p, 7);
}
function paintPlayTime() {
  var el = $("p-play-today");
  if (!el) return;
  var active = typeof activeProfile === "function"
    ? activeProfile() : null;
  el.textContent = tf("pPlayToday",
    { n: Math.round(playTimeToday() / 60) }) +
    (active ? " · " + tf("pProfileWeek",
      { n: profileWeekMinutes(active) }) : "");
  /* Čas zvlášť per profil (0.16.4): rodič vidí dnešní minuty
     každého profilu; dítěti se čas dál neukazuje. */
  var host = $("p-play-profiles");
  if (!host || typeof profilesState === "undefined" || !profilesState)
    return;
  host.innerHTML = "";
  profilesState.profiles.forEach(function (p) {
    var row = document.createElement("div");
    row.className = "progress-row";
    var name = document.createElement("span");
    name.textContent = profileDisplayName(p);
    var count = document.createElement("span");
    count.className = "progress-count";
    count.textContent = tf("pProfileToday",
      { n: profileTodayMinutes(p) }) + " · " +
      tf("pProfileWeek", { n: profileWeekMinutes(p) });
    row.appendChild(name);
    row.appendChild(count);
    host.appendChild(row);
  });
}
/* Tisk omalovánek jen za PINem: sestaví tiskovou oblast se všemi
   šablonami (každá na vlastní stránku) a zavolá tisk prohlížeče.
   V APK WebView tisk není, rodičovský text to říká poctivě. */
function buildPrintArea() {
  var area = $("print-area");
  area.innerHTML = "";
  OMALOVANKY.forEach(function (tpl) {
    var page = document.createElement("div");
    page.className = "print-page";
    var title = document.createElement("h2");
    title.textContent = tpl.name[lang];
    var img = document.createElement("img");
    img.src = tpl.img;
    img.alt = tpl.name[lang];
    page.appendChild(title);
    page.appendChild(img);
    area.appendChild(page);
  });
  return area;
}
$("print-coloring").addEventListener("click", function () {
  if (!requireParent()) return;
  buildPrintArea();
  document.body.classList.add("printing-coloring");
  try { window.print(); } catch (e) {}
  document.body.classList.remove("printing-coloring");
});
