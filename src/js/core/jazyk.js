/* Samovy minihry 0.13.0 — jazyk CZ/SK a texty obrazovek (modul, skládá scripts/build.js). */
/* ================= Jazyk ================= */
function applyLang(){
  document.documentElement.lang = lang;
  /* Přechodná rodičovská hláška je v předchozím jazyce: po přepnutí
     jazyka se maže, jinak by zůstala česky ve slovenštině (A3-L11). */
  parentNote("");
  document.title = t("title");
  $("skip-link").textContent = t("skipLink");
  $("brand-name").textContent = t("brand");
  $("brand-sub").textContent = t("brandSub");
  $("parent-btn").textContent = t("parentBtn");
  $("hero-title").textContent = t("heroTitle");
  $("hero-text").textContent = t("heroText");
  $("age-label").textContent = t("ageLabel");
  $("foot-ads").textContent = t("footAds");
  $("foot-offline").textContent = t("footOffline");
  $("foot-sam").textContent = t("footSam");
  $("exit-btn").textContent = t("exit");
  $("done-title").textContent = t("doneTitle");
  $("done-sam").alt = t("doneAlt");
  $("again-btn").textContent = t("again");
  $("home-btn").textContent = t("home");
  $("pin-top-title").textContent = t("parentTitle");
  $("pin-back").textContent = t("back");
  $("pin-forgot").textContent = t("pinForgot");
  $("pin-reset-text").textContent = t("pinResetText");
  $("pin-reset-yes").textContent = t("pinResetYes");
  $("pin-reset-no").textContent = t("cancel");
  if(typeof pinWipeResetStep==="function") pinWipeResetStep();
  $("pin-recover-text").textContent = t("pIdPinRecoverText");
  $("pin-recover-email-label").textContent = t("pIdEmail");
  $("pin-recover-password-label").textContent = t("pIdPassword");
  $("pin-recover-btn").textContent = t("pIdPinRecoverBtn");
  $("pin-wipe-btn").textContent = t("pIdPinWipeBtn");
  $("parent-title").textContent = t("parentTitle");
  $("parent-back").textContent = t("back");
  $("p-profiles-title").textContent = t("pProfiles");
  $("profile-delete-yes").textContent = t("pProfileDeleteYes");
  $("profile-delete-no").textContent = t("cancel");
  $("p-lang-title").textContent = t("pLang");
  $("p-age-title").textContent = t("pAge");
  $("p-games-title").textContent = t("pGames");
  $("p-games-note").textContent = t("pGamesNote");
  $("p-progress-title").textContent = t("pProgress");
  $("progress-reset").textContent = t("pProgressReset");
  $("progress-reset-text").textContent = t("pProgressResetText");
  $("progress-reset-yes").textContent = t("pProgressResetYes");
  $("progress-reset-no").textContent = t("cancel");
  $("p-pin-title").textContent = t("pPin");
  $("p-pin-note").textContent = t("pPinNote");
  $("pin-change").textContent = t("pPinChange");
  $("p-backup-title").textContent = t("pBackup");
  $("p-backup-text").textContent = t("pBackupText");
  $("backup-export").textContent = t("pBackupExport");
  $("backup-import").textContent = t("pBackupImport");
  $("backup-import-yes").textContent = t("pBackupImportYes");
  $("backup-import-no").textContent = t("cancel");
  if(typeof pendingBackup!=="undefined" && pendingBackup)
    $("backup-import-text").textContent =
      tf("pBackupImportText",{date:backupDateText(pendingBackup.exportedAt)});
  $("p-sync-title").textContent = t("pSync");
  $("p-sync-text").textContent = t("pSyncText");
  $("sync-create").textContent = t("pSyncCreate");
  $("sync-family-label").textContent = t("pSyncFamily");
  $("sync-device-label").textContent = t("pSyncDevice");
  $("sync-copy-family").textContent = t("pSyncCopyFamily");
  $("sync-copy-device").textContent = t("pSyncCopyDevice");
  $("p-sync-note").textContent = t("pSyncNote");
  $("server-sync").textContent = t("pServerConnect");
  $("server-export").textContent = t("pServerExport");
  $("server-delete").textContent = t("pServerDelete");
  renderSyncIds();
  renderSyncServer();
  $("p-id-title").textContent = t("pIdTitle");
  $("p-id-text").textContent = t("pIdText");
  $("p-id-parent-note").textContent = t("pIdParentNote");
  $("id-back").textContent = t("back");
  $("id-email-label").textContent = t("pIdEmail");
  $("id-password-label").textContent = t("pIdPassword");
  $("id-login").textContent = t("pIdLogin");
  $("id-logout").textContent = t("pIdLogout");
  $("id-sync-now").textContent = t("pIdSyncNow");
  $("id-consents-title").textContent = t("pIdConsents");
  $("id-consent-shared-label").textContent = t("pIdConsentShared");
  $("id-consent-sync-label").textContent = t("pIdConsentSync");
  $("id-consent-unlock-label").textContent = t("pIdConsentUnlock");
  $("id-guardian-label").textContent = t("pIdConsentGuardian");
  $("id-profiles-title").textContent = t("pIdProfiles");
  $("id-profiles-text").textContent = t("pIdProfilesText");
  $("id-profiles-load").textContent = t("pIdProfilesLoad");
  $("id-sessions-title").textContent = t("pIdSessions");
  $("id-sessions-load").textContent = t("pIdSessionsLoad");
  $("id-password2-label").textContent = t("pIdCurrentPassword");
  $("id-revoke-others").textContent = t("pIdRevokeOthers");
  $("id-new-password-label").textContent = t("pIdNewPassword");
  $("id-change-password").textContent = t("pIdChangePasswordBtn");
  $("id-forgot").textContent = t("pIdForgotPassword");
  $("id-resend").textContent = t("pIdResendVerification");
  $("id-resend-account").textContent = t("pIdResendVerification");
  $("id-registration").textContent = t("pIdRegistrationClosed");
  $("id-sync-title").textContent = t("pIdSyncTitle");
  $("id-logout-all").textContent = t("pIdLogoutAll");
  $("id-password-title").textContent = t("pIdChangePassword");
  $("id-data-title").textContent = t("pIdDataTitle");
  $("id-export-note").textContent = t("pIdExportNote");
  $("id-data-password-label").textContent = t("pIdAccountPassword");
  $("id-export").textContent = t("pIdExport");
  $("id-delete-note").textContent = t("pIdDeleteNote");
  $("id-delete-email-label").textContent = t("pIdDeleteConfirmEmail");
  $("id-delete-account").textContent = t("pIdDeleteAccount");
  $("id-delete-yes").textContent = t("pIdDeleteYes");
  $("id-delete-no").textContent = t("cancel");
  if (typeof renderParentId === "function") renderParentId();
  $("p-control-title").textContent = t("pControl");
  $("p-control-text").textContent = t("pControlText");
  $("control-project-label").textContent = t("pControlProject");
  $("control-consent-sync-label").textContent = t("pConsentSync");
  $("control-consent-stats-label").textContent = t("pConsentStats");
  $("p-pairing-title").textContent = t("pPairing");
  $("p-pairing-text").textContent = t("pPairingText");
  $("pairing-code-label").textContent = t("pPairingCode");
  $("pairing-create").textContent = t("pPairingCreate");
  $("pairing-check").textContent = t("pPairingCheck");
  $("pwa-install").textContent = t("pInstall");
  if (typeof renderUpdater === "function") renderUpdater();
  $("p-about-title").textContent = t("pAbout");
  $("p-about-text").textContent = t("pAboutText");
  $("p-privacy-text").textContent = t("pPrivacy");
  $("p-future-text").textContent = t("pFuture");
  $("p-sam-link").textContent = t("pSamLink");
  $("p-search-label").textContent = t("pSearchLabel");
  $("p-search").placeholder = t("pSearchPlaceholder");
  $("p-search").setAttribute("aria-label",t("pSearchLabel"));
  $("progress-export").textContent = t("pProgressExport");
  $("p-changelog").textContent = t("pChangelog");
  $("p-play-title").textContent = t("pPlayTitle");
  $("p-play-note").textContent = t("pPlayNote");
  paintPlayTime();
  $("p-print-title").textContent = t("pPrintTitle");
  $("p-print-note").textContent = t("pPrintNote");
  $("print-coloring").textContent = t("pPrintBtn");
  paintOfflineState();
  $("p-version").textContent =
    t("pVersion") + VERSION + " (" + t("localWord") + ")";
  $("foot-version").textContent = VERSION + " · " + t("localWord");
  $("repeat-btn").textContent = t("repeatBtn");
  $("hint-btn").textContent = t("hintBtn");
  $("pause-btn").textContent = t("pauseBtn");
  $("pause-title").textContent = t("pauseTitle");
  $("pause-text").textContent = t("pauseText");
  $("pause-resume").textContent = t("resumeBtn");
  $("pause-home").textContent = t("home");
  $("p-sound-title").textContent = t("pSound");
  $("p-sound-note").textContent = t("pSoundNote");
  $("p-access-title").textContent = t("pAccess");
  $("p-access-note").textContent = t("pAccessNote")+" "+t("pAccessCanvas");
  $("p-adapt-title").textContent = t("pAdapt");
  $("p-adapt-note").textContent = t("pAdaptNote");
  $("p-creations-title").textContent = t("pCreations");
  $("p-creations-note").textContent = t("pCreationsNote");
  $("creations-delete-all").textContent = t("creationsDeleteAll");
  $("creations-delete-text").textContent = t("creationsDeleteText");
  $("creations-delete-yes").textContent = t("pinResetYes");
  $("p-erase-title").textContent = t("pEraseTitle");
  $("p-erase-note").textContent = t("pEraseNote");
  $("erase-all").textContent = t("pEraseBtn");
  $("erase-all-text").textContent = t("pEraseText");
  $("erase-all-yes").textContent = t("pEraseYes");
  $("erase-all-no").textContent = t("cancel");
  $("creations-delete-no").textContent = t("cancel");
  applySettings();
  document.querySelectorAll("#lang-seg button").forEach(function(b){
    b.classList.toggle("on", b.dataset.lang===lang);
    b.setAttribute("aria-pressed", b.dataset.lang===lang?"true":"false");
  });
  $("pairing-input-label").textContent=t("pairingLabel");
  $("pairing-input").setAttribute("aria-label",t("pairingLabel"));
  $("keypad").setAttribute("aria-label",t("pinKeypad"));
  renderHome();
  /* Rodiče se překreslí hned jen když jsou vidět; jinak až při
     otevření (odložený renderParent, výkon při startu). */
  if(screenVisible("parent")) renderParent(); else parentDirty=true;
  updatePinTexts();
  /* Přepnutí jazyka uprostřed hry nesmí nechat smíšený jazyk:
     rozehraná hra se restartuje v novém jazyce (A3-L12). Přes UI se
     jazyk mění jen v rodičích, tam hra vidět není a nerestartuje se. */
  if(screenVisible("game") && currentGame){
    startGame(currentGame,currentVariation);
  }else if(screenVisible("done")){
    renderHome(); show("home");
  }
}
function setLang(next){
  lang = next==="sk" ? "sk" : "cs";
  storeSet("samovy-minihry-lang",lang);
  applyLang();
}
