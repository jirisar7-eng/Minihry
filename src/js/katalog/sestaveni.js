/* Samovy minihry 0.12.0 — katalog: sestavení CATALOG/GAMES/VARIATIONS a Sam podle věku (modul, skládá scripts/build.js). */
function gameCatalogId(gameId){ return "SYN-MINIHY-GAME-"+gameId.toUpperCase(); }
function variationCatalogId(gameId,varId){ return gameCatalogId(gameId)+"-"+varId; }


/* Kategorie: mechanika + věk + variace jako datové záznamy.
   Z nich se níže skládá jediný katalog CATALOG; GAMES a VARIATIONS
   jsou z něj odvozené pohledy pro zbytek aplikace (jeden zdroj pravdy). */
var CATALOG = CATEGORY_RECORDS.map(function(g){
  return {
    catalogId:gameCatalogId(g.id), id:g.id, mechanic:g.mechanic,
    minAge:g.minAge, maxAge:g.maxAge, name:g.name, desc:g.desc, age:g.age,
    img:g.img, pos:g.pos, chip:g.chip,
    variations:g.variations.map(function(v){
      return { catalogId:variationCatalogId(g.id,v.id), id:v.id,
               emoji:v.emoji, name:v.name, isNew:!!v.isNew,
               difficultyProfiles:[
                 {id:"easier",offset:-1},{id:"base",offset:0},{id:"harder",offset:1}
               ] };
    })
  };
});
var GAMES = CATALOG;
var VARIATIONS = {};
CATALOG.forEach(function(g){ VARIATIONS[g.id]=g.variations; });
function catalogGame(id){
  return CATALOG.filter(function(g){ return g.id===id; })[0] || null;
}
var SAM_BY_AGE = {"2-4":"assets/sam-predskolni.webp","4-6":"assets/sam-skolni.webp","6-9":"assets/sam-cely.webp"};
var SAM_HEAD = "assets/sam-hlava.webp";
