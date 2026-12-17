/* Samovy minihry 0.13.0 — obrázky karet a omalovánek (soubory v assets/) (modul, skládá scripts/build.js). */
/* Obrázky nových karet a puzzle variací (převzaté ze Sama) */
var IMG = {
  hodiny:"assets/hra-hodiny.webp",
  den:"assets/hra-mujden.webp",
  slova:"assets/hra-slova-0.11.webp",
  kresleni:"assets/hra-kresleni.webp",
  nalepky:"assets/hra-nalepky.webp",
  mozaika:"assets/hra-mozaika.webp",
  pocasi:"assets/hra-pocasi.webp",
  zviratka:"assets/hra-zviratka.webp",
  stin:"assets/hra-stin.webp",
  patri:"assets/hra-patri.webp",
  nepatri:"assets/hra-nepatri.webp",
  pribeh:"assets/hra-pribeh.webp",
  schoval:"assets/hra-kamtopatri.webp",
  kvety:"assets/hra-omalovanky.webp",
  pochod:"assets/hra-bludiste.webp",
  leto:"assets/hra-rozdil.webp",
  rada:"assets/hra-vzory.webp",
  rano:"assets/puzzle-rano.webp",
  klidne:"assets/puzzle-klidne.webp",
  slysim:"assets/hra-slysim.webp",
  nastroj:"assets/hra-nastroj.webp",
  kamtopatri:"assets/hra-kamtopatri-0.11.webp",
  bludiste:"assets/hra-bludiste-0.11.webp",
  tecky:"assets/hra-tecky-0.11.webp",
  sifry:"assets/hra-sifry-0.11.webp",
  tvarovy:"assets/hra-tvarovy-0.11.webp",
  codela:"assets/hra-codela-0.11.webp",
  opak:"assets/hra-opak-0.11.webp",
  velkymaly:"assets/hra-velkymaly-0.11.webp",
  hymna:"assets/puzzle-hymna.webp"
};
/* Omalovánky: předlohy ze Sama, vložené v souboru; nové předlohy 0.9
   jsou vlastní obrysové kresby kódem (SVG), vybarvují se stejně. */
function svgTpl(inner){
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" '+
    'viewBox="0 0 900 600"><rect width="900" height="600" fill="#FFFFFF"/>'+
    '<g fill="#FFFFFF" stroke="#222222" stroke-width="10" '+
    'stroke-linecap="round" stroke-linejoin="round">'+inner+"</g></svg>";
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
}
var OMALOVANKY = [
  {id:"SAM-MICEK", img:"assets/omalovanka-sam-micek.png", name:{cs:"Sam s míčkem",sk:"Sam s loptou"}},
  {id:"SAM-BOUDA", img:"assets/omalovanka-sam-bouda.png", name:{cs:"Sam u boudy",sk:"Sam pri búde"}},
  {id:"SAM-PROCHAZKA", img:"assets/omalovanka-sam-cely.png", name:{cs:"Sam na procházce",sk:"Sam na prechádzke"}},
  {id:"SAM-HLAVA", img:"assets/omalovanka-sam-hlava.png", name:{cs:"Sam zblízka",sk:"Sam zblízka"}},
  {id:"KOCKA", img:"assets/omalovanka-kocka.png", name:{cs:"Kočička",sk:"Mačička"}},
  {id:"DOMECEK", img:svgTpl('<circle cx="770" cy="105" r="62"/><path d="M770 15v-2M680 105h-18M860 105h18M706 42l-14-14M834 42l14-14"/><polygon points="450,95 720,300 180,300"/><rect x="255" y="300" width="390" height="245"/><rect x="405" y="405" width="95" height="140"/><circle cx="478" cy="478" r="9" fill="#222222"/><rect x="300" y="345" width="72" height="72"/><path d="M336 345v72M300 381h72"/><rect x="535" y="345" width="72" height="72"/><path d="M571 345v72M535 381h72"/><path d="M95 545h710"/><circle cx="130" cy="430" r="62"/><rect x="118" y="480" width="24" height="65"/>'),
   name:{cs:"Domeček",sk:"Domček"}},
  {id:"RYBICKA", img:svgTpl('<polygon points="610,300 790,175 790,425"/><ellipse cx="430" cy="300" rx="250" ry="145"/><path d="M300 175q70 125 0 250"/><circle cx="285" cy="262" r="17" fill="#222222"/><path d="M205 330q45 28 90 0"/><path d="M430 205q55-70 130-62q-18 62-72 92M430 395q55 70 130 62q-18-62-72-92"/><circle cx="150" cy="140" r="30"/><circle cx="225" cy="92" r="20"/><circle cx="105" cy="225" r="17"/><path d="M120 560q28-70 0-140M190 560q-28-70 0-140M760 560q28-70 0-140"/>'),
   name:{cs:"Rybička",sk:"Rybička"}},
  {id:"AUTICKO", img:svgTpl('<circle cx="785" cy="100" r="55"/><ellipse cx="180" cy="110" rx="105" ry="42"/><path d="M120 430h660M120 475h660"/><path d="M205 430v-72q0-38 48-44l70-92q14-20 44-20h190q32 0 52 24l58 88q62 8 62 52v64"/><path d="M205 360h524"/><path d="M350 314l58-84h92v84M525 314v-84h35q18 0 30 16l52 68"/><circle cx="320" cy="432" r="56"/><circle cx="320" cy="432" r="22"/><circle cx="610" cy="432" r="56"/><circle cx="610" cy="432" r="22"/><circle cx="700" cy="385" r="16"/>'),
   name:{cs:"Autíčko",sk:"Autíčko"}},
  {id:"SLUNCE-KVET", img:svgTpl('<circle cx="170" cy="135" r="72"/><path d="M170 25v-8M170 253v-8M60 135h-14M294 135h-14M92 57l-10-10M258 223l-10-10M248 57l10-10M82 223l10-10"/><circle cx="560" cy="150" r="58"/><circle cx="640" cy="205" r="58"/><circle cx="615" cy="300" r="58"/><circle cx="505" cy="300" r="58"/><circle cx="480" cy="205" r="58"/><circle cx="560" cy="232" r="52"/><path d="M560 355v190"/><path d="M560 455q-95-8-125-78q92-12 125 78M560 485q95-8 125-78q-92-12-125 78"/><path d="M80 545h740"/><path d="M150 545q8-42 28-58M205 545q-4-38-24-54M760 545q8-42 28-58"/>'),
   name:{cs:"Slunce a květina",sk:"Slnko a kvet"}},
  {id:"MOTYL", img:"assets/omalovanka-motyl.png", name:{cs:"Motýl a květiny",sk:"Motýľ a kvety"}},
  {id:"SNEHULAK", img:svgTpl('<circle cx="450" cy="420" r="130"/><circle cx="450" cy="220" r="95"/><circle cx="415" cy="200" r="10" fill="#222222"/><circle cx="485" cy="200" r="10" fill="#222222"/><polygon points="450,220 540,240 450,255"/><path d="M340 380l-110-60M560 380l110-60M80 560h740"/>'),
   name:{cs:"Sněhulák",sk:"Snehuliak"}},
  {id:"JABLKO", img:svgTpl('<path d="M450 180q-160-70-230 90q-60 140 60 250q70 65 170 25q100 40 170-25q120-110 60-250q-70-160-230-90z"/><path d="M450 180q0-70 40-110"/><ellipse cx="560" cy="95" rx="75" ry="35"/><path d="M80 560h740"/>'),
   name:{cs:"Jablko",sk:"Jablko"}}
];
