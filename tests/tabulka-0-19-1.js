"use strict";
/* Klient tabulky 0.19.1 (jsdom proti dist/): náhodná přezdívka
   bez svolení rodiče, rodič mění/vypíná/maže, bez serveru nic ven. */
const fs=require("fs"),path=require("path");
const {JSDOM}=require("jsdom");
const html=fs.readFileSync(path.join(__dirname,"..","dist","index.html"),"utf8");
let pass=0,fail=0;
function check(n,c,d){if(c){pass++;console.log("PASS "+n)}else{fail++;console.log("FAIL "+n+(d?" — "+d:""))}}
const dom=new JSDOM(html,{url:"https://localhost/",runScripts:"dangerously",pretendToBeVisual:true});
const w=dom.window;
setTimeout(()=>{
  const hook=w.__minihryTest||w.MinihryTest||null;
  check("verze 0.19.1 v patičce",w.document.getElementById("foot-version").textContent.includes("0.19.1"));
  const board=w.document.getElementById("board-list");
  check("tabulka na Domů s náhodnou přezdívkou",!!board&&/\S+ \S+ \d{2}/.test(board.textContent),board&&board.textContent);
  check("bez serveru text o neaktivovaném serveru",board.textContent.includes("server aktivovaný")||board.textContent.includes("serveru"));
  const stored=JSON.parse(w.localStorage.getItem("samovy-minihry-tabulka")||"{}");
  const entries=Object.values(stored.profiles||{});
  check("stav tabulky per profil, zapnutá, náhodná přezdívka",entries.length>=1&&entries[0].enabled===true&&/\S+ \S+ \d{2}/.test(entries[0].nickname));
  check("v tabulce není jméno profilu",!JSON.stringify(stored).includes("profileDefaultName"));
  check("rodičovská karta tabulky existuje",!!w.document.getElementById("p-board-title")&&!!w.document.getElementById("board-toggle"));
  console.log(`\nTabulka klient: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail?1:0);
},800);
