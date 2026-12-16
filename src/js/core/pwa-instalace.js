/* Samovy minihry 0.14.0 — instalace PWA (modul, skládá build).
   Tlačítko se ukáže jen tehdy, když prohlížeč nabídne instalaci
   (beforeinstallprompt) a jen v rodičovské části za PINem.
   Bez nasazení přes https se nabídka neobjeví a nic se neděje. */
var deferredInstallPrompt = null;
function bindInstallPrompt() {
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredInstallPrompt = e;
    var b = $("pwa-install");
    if (b) b.classList.remove("hidden");
  });
  window.addEventListener("appinstalled", function () {
    deferredInstallPrompt = null;
    var b = $("pwa-install");
    if (b) b.classList.add("hidden");
  });
  $("pwa-install").addEventListener("click", function () {
    if (!requireParent() || !deferredInstallPrompt) return;
    var promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    promptEvent.prompt();
    if (promptEvent.userChoice) promptEvent.userChoice.then(function () {
      $("pwa-install").classList.add("hidden");
    });
  });
}
