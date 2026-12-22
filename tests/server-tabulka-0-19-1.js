"use strict";
/* Tabulka 0.19.3: náhodná přezdívka bez svolení rodiče (Jiří
   17. 12. 2026), jen přezdívka+věk+body, anti-cheat stropy. */
const fs=require("fs"),os=require("os"),path=require("path"),crypto=require("crypto");
const {createServer}=require("../server/src/app");
const tabulka=require("../server/src/tabulka");
let pass=0,fail=0;
function check(n,c,d){if(c){pass++;console.log("PASS "+n)}else{fail++;console.log("FAIL "+n+(d?" — "+d:""))}}
async function req(base,method,p,body,token){
  const headers={};let b;
  if(body!==undefined){b=JSON.stringify(body);headers["Content-Type"]="application/json"}
  if(token)headers.Authorization="Bearer "+token;
  const r=await fetch(base+p,{method,headers,body:b});
  const t=await r.text();let j=null;try{j=JSON.parse(t)}catch(e){}
  return{status:r.status,json:j};
}
async function main(){
  check("náhodná přezdívka má tvar slov+číslo",/^\S+ \S+ \d{2}$/.test(tabulka.randomNickname()));
  check("regrese CI #21: slovenská náhodná přezdívka bez českých tvarů",
    tabulka.randomNickname(()=>0.75,"sk")==="Statočná vlna 77" &&
    !/[řěů]/.test(tabulka.randomNickname(()=>0.55,"sk")),
    tabulka.randomNickname(()=>0.75,"sk"));
  check("přezdívka: dlouhé číslo odmítnuto",(()=>{try{tabulka.cleanNickname("Dite 123456");return false}catch(e){return true}})());
  check("přezdívka: zakázané slovo odmítnuto",(()=>{try{tabulka.cleanNickname("admin x");return false}catch(e){return true}})());
  check("týden: 17.12.2026 je 2026-W51",tabulka.weekKey(Date.parse("2026-12-17T12:00:00Z"))==="2026-W51",tabulka.weekKey(Date.parse("2026-12-17T12:00:00Z")));
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"minihy-tabulka-"));
  let nowMs=Date.parse("2026-12-17T12:00:00Z");
  const mk=async(control)=>{
    const cf=path.join(tmp,"c"+Math.random()+".json");
    fs.writeFileSync(cf,JSON.stringify(control));
    const s=createServer({active:true,dataFile:path.join(tmp,"d"+Math.random()+".json"),controlFile:cf,now:()=>nowMs});
    await new Promise(r=>s.listen(0,"127.0.0.1",r));
    return{s,base:"http://127.0.0.1:"+s.address().port};
  };
  const off=await mk({leaderboard:false});
  let r=await req(off.base,"GET","/v1/leaderboard?age=4-6");
  check("vypnutý přepínač Controlu: tabulka 403",r.status===403);
  off.s.close();
  const {s,base}=await mk({leaderboard:true});
  const pk=()=>crypto.randomUUID();
  const me=pk();
  r=await req(base,"POST","/v1/leaderboard",{profileKey:me,age:"4-6"});
  check("join bez přezdívky: náhodná přezdívka + token",r.status===201&&/^\S+ \S+ \d{2}$/.test(r.json.entry.nickname)&&!!r.json.token,JSON.stringify(r.json));
  const token=r.json.token;
  check("join: jen přezdívka+věk+body",JSON.stringify(Object.keys(r.json.entry).sort())===JSON.stringify(["age","nickname","points"]));
  r=await req(base,"POST","/v1/leaderboard",{profileKey:pk(),age:"4-6",lang:"sk"});
  check("join SK bez přezdívky: slovenská náhodná přezdívka",
    r.status===201&&!/[řěů]/.test(r.json.entry.nickname),JSON.stringify(r.json));
  r=await req(base,"POST","/v1/leaderboard",{profileKey:pk(),age:"4-6",lang:"de"});
  check("join: nepodporovaný jazyk odmítnut",r.status>=400);
  r=await req(base,"POST","/v1/leaderboard",{profileKey:pk(),age:"4-6",name:"Jirka"});
  check("join: jméno jako pole odmítnuto",r.status>=400);
  r=await req(base,"POST","/v1/leaderboard/points",{profileKey:me,gameId:"tukni"},token);
  check("body: +10 za dohrání",r.status===200&&r.json.awarded===10&&r.json.entry.points===10);
  r=await req(base,"POST","/v1/leaderboard/points",{profileKey:me,gameId:"tukni"},token);
  check("anti-cheat: hned další připsání 0",r.json.awarded===0);
  nowMs+=21000;
  r=await req(base,"POST","/v1/leaderboard/points",{profileKey:me,gameId:"tukni"},"spatny");
  check("body: špatný token 401",r.status===401);
  r=await req(base,"POST","/v1/leaderboard/points",{profileKey:me,gameId:"tukni"},token);
  check("body: po 20 s dalších +10",r.json.awarded===10&&r.json.entry.points===20);
  // další děti pro okolí
  for(let i=0;i<6;i++){const k=pk();const j=await req(base,"POST","/v1/leaderboard",{profileKey:k,age:"4-6"});
    nowMs+=21000;await req(base,"POST","/v1/leaderboard/points",{profileKey:k,gameId:"pexeso"},j.json.token);}
  r=await req(base,"GET","/v1/leaderboard?age=4-6&profileKey="+me);
  check("tabulka: vlastní pořadí a okolí",r.json.own&&r.json.own.rank===1&&r.json.neighborhood.length>=2&&r.json.neighborhood[0].own===true);
  check("tabulka: bez osobních údajů",!JSON.stringify(r.json).includes(me)&&!JSON.stringify(r.json).includes(token));
  r=await req(base,"GET","/v1/leaderboard?age=6-9");
  check("tabulka: jiná věková kategorie prázdná",r.json.total===0);
  r=await req(base,"POST","/v1/leaderboard",{profileKey:me,age:"6-9",nickname:"Cizi jmeno 1"});
  check("GPT P1: opakovaný POST bez tokenu 409 a nic nemění",r.status===409);
  r=await req(base,"POST","/v1/leaderboard",{profileKey:me,age:"6-9",nickname:"Cizi jmeno 1"},"spatny");
  check("GPT P1: opakovaný POST s cizím tokenem 409",r.status===409);
  r=await req(base,"GET","/v1/leaderboard?age=4-6&profileKey="+me);
  check("GPT P1: záznam po cizích pokusech beze změny",r.json.own&&r.json.own.age==="4-6"&&r.json.own.nickname!=="Cizi jmeno 1");
  r=await req(base,"POST","/v1/leaderboard",{profileKey:me,age:"4-6"},token);
  check("opakovaný POST s tokenem vlastníka projde",r.status===200&&r.json.created===false);
  r=await req(base,"PUT","/v1/leaderboard",{profileKey:me,nickname:"Statečná sova 7"},token);
  check("rodič změní přezdívku",r.status===200&&r.json.entry.nickname==="Statečná sova 7");
  r=await req(base,"PUT","/v1/leaderboard",{profileKey:me,nickname:"x"},token);
  check("krátká přezdívka odmítnuta",r.status>=400);
  r=await req(base,"DELETE","/v1/leaderboard?profileKey="+me,undefined,token);
  check("smazání dat tabulky",r.status===200&&r.json.deleted===true);
  r=await req(base,"GET","/v1/leaderboard?age=4-6&profileKey="+me);
  check("po smazání záznam není",r.json.own===null);
  s.close();
  const capped=await (async()=>{const cf=path.join(tmp,"cap.json");
    fs.writeFileSync(cf,JSON.stringify({leaderboard:true}));
    const srv=createServer({active:true,boardMaxEntries:1,
      dataFile:path.join(tmp,"cap-data.json"),controlFile:cf,now:()=>nowMs});
    await new Promise(r2=>srv.listen(0,"127.0.0.1",r2));
    return{s:srv,base:"http://127.0.0.1:"+srv.address().port};})();
  r=await req(capped.base,"POST","/v1/leaderboard",{profileKey:pk(),age:"4-6"});
  check("strop tabulky: první záznam projde",r.status===201);
  r=await req(capped.base,"POST","/v1/leaderboard",{profileKey:pk(),age:"4-6"});
  check("strop tabulky: další záznam 429 board_full",r.status===429&&r.json.error==="board_full");
  capped.s.close();
  // Vlastní limit založení záznamu (audit směny 18. 12. 2026):
  // POST bez přihlášení nesmí jít použít k zaplnění tabulky.
  const limited=await (async()=>{const cf=path.join(tmp,"lim.json");
    fs.writeFileSync(cf,JSON.stringify({leaderboard:true}));
    const srv=createServer({active:true,boardJoinRateLimit:2,boardJoinWindowMs:3600000,
      dataFile:path.join(tmp,"lim-data.json"),controlFile:cf,now:()=>nowMs});
    await new Promise(r2=>srv.listen(0,"127.0.0.1",r2));
    return{s:srv,base:"http://127.0.0.1:"+srv.address().port};})();
  r=await req(limited.base,"POST","/v1/leaderboard",{profileKey:pk(),age:"4-6"});
  check("limit joinu: první záznam projde",r.status===201);
  r=await req(limited.base,"POST","/v1/leaderboard",{profileKey:pk(),age:"4-6"});
  check("limit joinu: druhý záznam projde",r.status===201);
  r=await req(limited.base,"POST","/v1/leaderboard",{profileKey:pk(),age:"4-6"});
  check("limit joinu: třetí záznam 429 rate_limited",r.status===429&&r.json.error==="rate_limited",JSON.stringify(r.json));
  r=await req(limited.base,"GET","/v1/leaderboard?age=4-6");
  check("limit joinu: čtení tabulky dál funguje",r.status===200&&r.json.total===2);
  limited.s.close();
  console.log(`\nTabulka server: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail?1:0);
}
main().catch(e=>{console.error(e);process.exit(1)});
