/* Samovy minihry 0.13.0 — obsahové položky jako obrázky ve stylu Sama:
   emoji v textu hry se při vykreslení nahradí obrázkem položky
   (assets/pol-<kódy>.webp). Data her, ID, pokrok i zálohy se nemění;
   emoji zůstává v datech jako klíč položky a pro odečítač. UI symboly
   (✕, ★, 🔊…) a tvary/barvy, které jsou samotnou látkou, se nenahrazují. */
/* Vlastní položky 0.15.0: emoji klíč -> soubor obrázku. Klíč je
   jen vnitřní identifikátor v datech (dítě vidí obrázek, odečítač
   popisek); používá se tam, kde emoji obrázek ukazoval jinou věc,
   než říká popisek (audit obsahu O-03 až O-06). */
var POLOZKY_VLASTNI = {
  "🪵":"pol-zalud.webp","🪭":"pol-xylofon.webp",
  "⭕":"pol-tamburina.webp","🩹":"pol-guma.webp",
  "👑":"pol-celenka.webp","🪓":"pol-hrable.webp",
  "🍮":"pol-jogurt.webp","🧂":"pol-lahev-voda.webp",
  "🦤":"pol-vrana.webp","🐕":"pol-stene.webp",
  "🐈":"pol-kote.webp","🐄":"pol-tele.webp",
  "🐎":"pol-hribe.webp","🐏":"pol-jehne.webp",
  "❤️":"pol-srdicko.webp","🔒":"pol-zamek.webp",
  "⚪":"pol-snehova-koule.webp","🪯":"pol-konev.webp",
  "🦩":"pol-mouka.webp","🦚":"pol-ryze.webp",
  "🪽":"pol-testoviny.webp","🪩":"pol-leporelo.webp",
  "🪪":"pol-omalovanky-kniha.webp","🪬":"pol-atlas.webp",
  "🧇":"pol-kolac.webp","🧉":"pol-mineralka.webp",
  "🧋":"pol-kakao.webp","🫀":"pol-komiks.webp",
  "🫁":"pol-marmelada.webp","🫂":"pol-svacina-box.webp",
  "🫃":"pol-plna-sklenice.webp","🫄":"pol-prazdna-sklenice.webp",
  "🫅":"pol-kratka-tuzka.webp","🫆":"pol-dlouha-tuzka.webp",
  "🫎":"pol-zabi-vajicka.webp","🫏":"pol-pulec.webp",
  "🫒":"pol-seminko.webp","🫓":"pol-semenacek.webp",
  "🫔":"pol-ozdoby.webp","🫕":"pol-jahodovy-kvet.webp",
  "🫘":"pol-otevrena-kniha.webp","🫚":"pol-zavrena-kniha.webp",
  "🫜":"pol-boruvka.webp","🫝":"pol-tresen.webp",
  "🫞":"pol-granule.webp","🫟":"pol-seno.webp",
  "⬭":"pol-oval.webp"
};
var POLOZKY = {};
[POLOZKY_EMOJI_1, POLOZKY_EMOJI_2, POLOZKY_EMOJI_3].forEach(function(s){
  s.split(" ").forEach(function(e){ if(e) POLOZKY[e] = 1; });
});
Object.keys(POLOZKY_VLASTNI).forEach(function(e){ POLOZKY[e] = 1; });
/* Alias duplicitního obrázku (stejný obsah): 🐇 používá soubor 🐰,
   duplicitní pol-1f407.webp build do dist/APK/precache nedává. */
var POLOZKY_ALIAS = { "pol-1f407.webp": "pol-1f430.webp" };
function polozkaSoubor(emoji){
  var vlastni = POLOZKY_VLASTNI[emoji] ||
    POLOZKY_VLASTNI[emoji.replace("\uFE0F","")];
  if (vlastni){
    if (typeof POLOZKY_DATA !== "undefined" && POLOZKY_DATA[vlastni])
      return POLOZKY_DATA[vlastni];
    return "assets/" + vlastni;
  }
  var kody = [];
  for (var i = 0; i < emoji.length; i++){
    var c = emoji.codePointAt(i);
    if (c > 0xFFFF) i++;
    if (c !== 0xFE0F) kody.push(c.toString(16));
  }
  var soubor = "pol-" + kody.join("-") + ".webp";
  soubor = POLOZKY_ALIAS[soubor] || soubor;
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
    img.decoding = "async";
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
  /* Observer zpracuje jen změněné uzly, ne celé body při každé
     změně (výkon při překreslování her). Vlastní náhrady observer
     znovu nespustí do smyčky: obrázky nemají textové emoji. */
  var fronta = [], planovano = false;
  polozkyObserver = new MutationObserver(function(mutations){
    mutations.forEach(function(m){
      m.addedNodes.forEach(function(n){
        if (n.nodeType === 1) fronta.push(n);
        else if (n.nodeType === 3 && n.parentNode) fronta.push(n.parentNode);
      });
    });
    if (planovano) return;
    planovano = true;
    setTimeout(function(){
      planovano = false;
      var uzly = fronta; fronta = [];
      uzly.forEach(function(n){
        if (document.contains(n)) nahradPolozky(n);
      });
    }, 0);
  });
  polozkyObserver.observe(document.body, {childList: true, subtree: true});
}

/* Silueta pro hru Čí je to stín? (0.15.0, nález O-01): předem
   vyříznutý tvar předmětu s průhledným pozadím
   (assets/pol-stin-<kódy>.webp), ne ztmavený celý obrázek. */
function stinSoubor(emoji){
  var kody = [];
  for (var i = 0; i < emoji.length; i++){
    var c = emoji.codePointAt(i);
    if (c > 0xFFFF) i++;
    if (c !== 0xFE0F) kody.push(c.toString(16));
  }
  var soubor = "pol-stin-" + kody.join("-") + ".webp";
  if (typeof POLOZKY_DATA !== "undefined" && POLOZKY_DATA[soubor])
    return POLOZKY_DATA[soubor];
  return "assets/" + soubor;
}
