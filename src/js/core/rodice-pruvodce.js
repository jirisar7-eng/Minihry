/* Samovy minihry 0.16.3 — rodičovský průvodce (modul).
   Jen za PINem v rodičovské části: jak hrát, věk, přístupnost,
   PIN, oblíbené/nedávné/hledání, čas hraní, tisk, záloha a
   soukromí/bezpečí/offline. Texty jsou v i18n modulech
   cs-pruvodce/sk-pruvodce a popisují jen skutečné chování;
   právní znění je návrh k revizi (viz pGuideDraft).
   Sekce jsou <details>, aby průvodce rodičovskou část
   nenafoukl; nadpisy jdou ovládat klávesnicí i odečítačem. */
var GUIDE_SECTIONS = [
  ["pGuideHowTitle", "pGuideHow"],
  ["pGuideAgeTitle", "pGuideAge"],
  ["pGuideProfilesTitle", "pGuideProfiles"],
  ["pGuideAccessTitle", "pGuideAccess"],
  ["pGuidePinTitle", "pGuidePin"],
  ["pGuideFavTitle", "pGuideFav"],
  ["pGuideTimeTitle", "pGuideTime"],
  ["pGuidePrintTitle", "pGuidePrint"],
  ["pGuideBackupTitle", "pGuideBackup"],
  ["pGuidePrivacyTitle", "pGuidePrivacy"]
];
function renderParentGuide() {
  var box = $("parent-guide");
  if (!box) return;
  $("p-guide-title").textContent = t("pGuideTitle");
  $("p-guide-intro").textContent = t("pGuideIntro");
  $("p-guide-draft").textContent = t("pGuideDraft");
  box.innerHTML = "";
  GUIDE_SECTIONS.forEach(function (sec, i) {
    var det = document.createElement("details");
    det.className = "guide-sec";
    det.dataset.guide = sec[0];
    if (i === 0) det.open = true;
    var sum = document.createElement("summary");
    sum.textContent = t(sec[0]);
    var body = document.createElement("p");
    body.textContent = t(sec[1]);
    det.appendChild(sum);
    det.appendChild(body);
    box.appendChild(det);
  });
}
