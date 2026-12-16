/* Samovy minihry 0.12.0 — překladové pomocné funkce t/tf (modul, skládá scripts/build.js). */
function t(key){
  var v=(STR[lang]&&STR[lang][key])||STR.cs[key]||key;
  return v;
}
function tf(key,vars){
  var v=t(key);
  Object.keys(vars||{}).forEach(function(k){ v=v.split("{"+k+"}").join(vars[k]); });
  return v;
}
