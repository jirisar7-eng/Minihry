/* Samovy minihry 0.13.0 — obsahové položky jako obrázky ve stylu Sama:
   emoji v textu hry se při vykreslení nahradí obrázkem položky
   (assets/pol-<kódy>.webp). Data her, ID, pokrok i zálohy se nemění;
   emoji zůstává v datech jako klíč položky a pro odečítač. UI symboly
   (✕, ★, 🔊…) a tvary/barvy, které jsou samotnou látkou, se nenahrazují. */
var POLOZKY = {};
[POLOZKY_EMOJI_1, POLOZKY_EMOJI_2, POLOZKY_EMOJI_3].forEach(function(s){
  s.split(" ").forEach(function(e){ if(e) POLOZKY[e] = 1; });
});
function polozkaSoubor(emoji){
  var kody = [];
  for (var i = 0; i < emoji.length; i++){
    var c = emoji.codePointAt(i);
    if (c > 0xFFFF) i++;
    if (c !== 0xFE0F) kody.push(c.toString(16));
  }
  var soubor = "pol-" + kody.join("-") + ".webp";
  if (typeof POLOZKY_DATA !== "undefined" && POLOZKY_DATA[soubor])
    return POLOZKY_DATA[soubor];
  return "assets/" + soubor;
}
var POLOZKA_RE = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF]\uFE0F?/gu;
function nahradPolozkyVTextu(node){
  var text = node.nodeValue, m, kusy = [], pos = 0, zmena = false;
  POLOZKA_RE.lastIndex = 0;
  while ((m = POLOZKA_RE.exec(text))){
    var e = m[0];
    if (!POLOZKY[e] && !POLOZKY[e.replace("\uFE0F","")]) continue;
    zmena = true;
    if (m.index > pos) kusy.push(document.createTextNode(text.slice(pos, m.index)));
    var img = document.createElement("img");
    img.className = "polozka-obrazek";
    img.src = polozkaSoubor(e);
    img.alt = e;
    img.setAttribute("aria-hidden", "true");
    kusy.push(img);
    pos = m.index + e.length;
  }
  if (!zmena) return;
  if (pos < text.length) kusy.push(document.createTextNode(text.slice(pos)));
  var rodic = node.parentNode;
  kusy.forEach(function(k){ rodic.insertBefore(k, node); });
  rodic.removeChild(node);
}
function nahradPolozky(koren){
  if (!koren || koren.nodeType !== 1) return;
  var walker = document.createTreeWalker(koren, NodeFilter.SHOW_TEXT, {
    acceptNode: function(n){
      var p = n.parentNode;
      if (!p || /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(p.nodeName))
        return NodeFilter.FILTER_REJECT;
      if (p.closest && p.closest("[data-emoji-keep]"))
        return NodeFilter.FILTER_REJECT;
      return /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF]/u.test(n.nodeValue)
        ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  });
  var uzly = [];
  while (walker.nextNode()) uzly.push(walker.currentNode);
  uzly.forEach(nahradPolozkyVTextu);
}
var polozkyObserver = null;
function spustNahraduPolozek(){
  nahradPolozky(document.body);
  if (polozkyObserver || typeof MutationObserver === "undefined") return;
  var planovano = false;
  polozkyObserver = new MutationObserver(function(){
    if (planovano) return;
    planovano = true;
    setTimeout(function(){
      planovano = false;
      nahradPolozky(document.body);
    }, 0);
  });
  polozkyObserver.observe(document.body, {childList: true, subtree: true});
}
