/* Samovy minihry 0.13.0 — společné pro kreativní hry (modul, skládá scripts/build.js). */
/* ================= Fáze 4: kreativita a svět (0.6) =================
   Kreativita: Nakresli si svět (čisté plátno), Vytvoř si obrázek
   (nálepky na pozadí), Barevná mozaika (podle vzoru i volně).
   Tvoření se nehodnotí (žádné správně/špatně, žádná adaptace).
   Svět: Počasí a roční období + Naše zvířátka — jednoduché správné
   fakty, jednoznačné odpovědi (max. 3), po správné odpovědi
   vysvětlení CZ+SK a klidné tlačítko Další (žádný časový tlak).
   Emoce, bezpečnostní situace a provoz se záměrně nedělají
   (odborný rámec). Výtvory se ukládají jen se souhlasem rodiče
   přes saveCreation (viz výše), jinak po odchodu zmizí. */
var CREATIVE_COLORS=[
  {c:"#D96A4E",cs:"Červená",sk:"Červená"},{c:"#F2994A",cs:"Oranžová",sk:"Oranžová"},
  {c:"#E9A820",cs:"Žlutá",sk:"Žltá"},{c:"#1F7A68",cs:"Zelená",sk:"Zelená"},
  {c:"#9BD17B",cs:"Světle zelená",sk:"Svetlozelená"},{c:"#3E7FB8",cs:"Modrá",sk:"Modrá"},
  {c:"#7FC8E8",cs:"Světle modrá",sk:"Svetlomodrá"},{c:"#7A6FC2",cs:"Fialová",sk:"Fialová"},
  {c:"#E58BB1",cs:"Růžová",sk:"Ružová"},{c:"#8A5A33",cs:"Hnědá",sk:"Hnedá"},
  {c:"#F2C894",cs:"Tělová",sk:"Telová"},{c:"#3A3A3A",cs:"Černá",sk:"Čierna"}
];
function creativePalette(limit){
  return CREATIVE_COLORS.slice(0,limit);
}
function renderPalette(body,palette,color,onPick){
  var pal=document.createElement("div"); pal.className="palette";
  palette.forEach(function(c){
    var b=document.createElement("button");
    b.type="button"; b.className="swatch"+(c.c===color?" on":"");
    b.style.background=c.c;
    b.setAttribute("aria-label",t("omalovankyColor")+c[lang]);
    b.setAttribute("aria-pressed",c.c===color?"true":"false");
    b.dataset.color=c.c;
    b.addEventListener("click",function(){
      onPick(c.c);
      pal.querySelectorAll(".swatch").forEach(function(s){
        s.classList.toggle("on",s.dataset.color===c.c);
        s.setAttribute("aria-pressed",s.dataset.color===c.c?"true":"false");
      });
    });
    pal.appendChild(b);
  });
  body.appendChild(pal);
  return pal;
}
function toolRow(body){
  var tools=document.createElement("div"); tools.className="tool-row";
  body.appendChild(tools);
  return tools;
}
function addToolBtn(tools,label,fn,cls){
  var b=document.createElement("button");
  b.type="button"; b.className="tool-btn"+(cls?" "+cls:""); b.textContent=label;
  b.addEventListener("click",fn); tools.appendChild(b); return b;
}
