/* Samovy minihry 0.12.0 — hra Kdo sem nepatří? (modul, skládá scripts/build.js). */
function makeOddRound(varId,level){
  var pool=ODD_SETS[varId]||ODD_SETS.ZVIRATA;
  var fit=pool.filter(function(g){ return g.level<=level; });
  var group=pick(fit.length?fit:pool);
  var items=sample(group.items,2);
  /* Vysvětlení smí zmiňovat jen zobrazené obrázky: ze skupiny se
     ukazují dva ze tří, původní text jmenoval všechny tři
     (např. pandu mimo obrazovku, etapa C-49). Druhá věta původního
     vysvětlení (o nepatřícím obrázku) zůstává. */
  function whyFor(langKey){
    var names=items.map(function(a){ return a[langKey==="sk"?2:1]; });
    var second=names[1].charAt(0).toLowerCase()+names[1].slice(1);
    var parts=group.why[langKey].split(". ");
    var oddSentence=parts[parts.length-1].trim();
    if(oddSentence.charAt(oddSentence.length-1)!==".")
      oddSentence+=".";
    return langKey==="sk"
      ? names[0]+" a "+second+" patria k sebe. "+oddSentence
      : names[0]+" a "+second+" patří k sobě. "+oddSentence;
  }
  return {options:items.concat([group.odd]),odd:group.odd,
          why:{cs:whyFor("cs"),sk:whyFor("sk")}};
}
function gameNepatri(){
  var baseLevel=age==="2-4"?1:(age==="4-6"?2:3);
  var level=Math.max(1,Math.min(3,
    baseLevel+diffLevel()-(settings.fewerObjects?1:0)));
  var round=0,total=5;
  function next(){
    if(round>=total){ finish(t("doneNepatri")); return; }
    setDots(round,total); feedback("");
    setTask(t("nepatriTask"));
    var r=makeOddRound(currentVariation,level);
    renderChoices(r.options.map(function(a){
      return {html:a[0],label:itemName(a),correct:a===r.odd};
    }),function(){
      feedback(r.why[lang]||r.why.cs,true);
      if(settings.autoRead) speak(r.why[lang]||r.why.cs);
      setTimeout(function(){ round++; next(); },1700);
    });
  }
  next();
}
