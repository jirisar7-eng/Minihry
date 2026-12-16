/* Samovy minihry 0.13.0 — testovací háčky window.SAMOVY_MINIHY (modul, skládá scripts/build.js). */
var PHASE8={
  shapePictures:SHAPE_PICTURES,makeShapeRound:makeShapeRound,
  codelaSets:CODELA_SETS,makeCodelaRound:makeCodelaRound,
  opakSets:OPAK_SETS,makeOpakRound:makeOpakRound,
  velkySets:VELKY_SETS,makeVelkyRound:makeVelkyRound
};

var PHASE7={
  teckyShapes:TECKY_SHAPES,teckyLabels:teckyLabels,
  makeTeckyRound:makeTeckyRound,
  bublinySets:BUBLINY_SETS,bublinyColors:BUBLINY_COLORS,
  makeBublinyRound:makeBublinyRound,
  shopSets:SHOP_SETS,shopCoins:shopCoins,shopCurrency:shopCurrency,
  makeShopRound:makeShopRound,
  sifryThemes:SIFRY_THEMES,makeCipherRound:makeCipherRound
};

var PHASE6={
  clockPool:clockPool,clockHands:clockHands,clockSvg:clockSvg,
  makeClockRound:makeClockRound,clockWhy:clockWhy,
  words:WORD_SETS,wordParts:wordParts,makeWordRound:makeWordRound,
  daySequences:DAY_SEQUENCES,dayQuestions:DAY_QUESTIONS,
  makeDaySequence:makeDaySequence,
  sortSets:SORT_SETS,makeSortRound:makeSortRound,sortWhy:sortWhy
};

var PHASE5={
  notes:XYLO_NOTES,songs:XYLO_SONGS,xyloSequence:xyloSequence,
  rhythmPads:RHYTHM_PADS,makeRhythmPattern:makeRhythmPattern,
  envSounds:ENV_SOUNDS,envPools:ENV_POOLS,
  instruments:INSTRUMENTS,instrumentPools:INSTRUMENT_POOLS,
  makeSoundRound:makeSoundRound,playTimbre:playTimbre,
  playEnvSound:playEnvSound,stopSounds:stopSounds
};


var PHASE4={
  world:WORLD_SETS,makeWorldRound:makeWorldRound,
  mosaicPatterns:MOSAIC_PATTERNS,stickerScenes:STICKER_SCENES,
  maxCreations:MAX_CREATIONS,
  getCreations:loadCreations,saveCreation:saveCreation
};

var PHASE3 = {
  shadow:SHADOW_SETS,pairs:PAIR_SETS,odd:ODD_SETS,
  stories:STORY_SETS,hide:HIDE_SCENES,
  makeShadowRound:makeShadowRound,makePairRound:makePairRound,
  makeOddRound:makeOddRound,makeStoryRound:makeStoryRound,
  makeHideRound:makeHideRound
};


/* Testovací háčky (katalog, generátor bludiště, fáze 3) */
window.SAMOVY_MINIHY={
  version:VERSION,games:GAMES,variations:VARIATIONS,catalog:CATALOG,
  strings:STR,
  getSettings:function(){ return settings; },
  speak:speak,
  gameCatalogId:gameCatalogId,variationCatalogId:variationCatalogId,
  generateMaze:generateMaze,solveMaze:solveMaze,phase3:PHASE3,phase4:PHASE4,
  phase5:PHASE5,phase6:PHASE6,phase7:PHASE7,phase8:PHASE8,
  backup:{format:BACKUP_FORMAT,formatVersion:BACKUP_FORMAT_VERSION,
          make:makeBackup,validate:validateBackup,
          parseText:parseBackupText,apply:applyBackup},
  pin:{pbkdf2Iter:PIN_PBKDF2_ITER,pbkdf2Fallback:pbkdf2Fallback,
       recordValid:pinRecordValid},
  control:{project:CONTROL_PROJECT,config:controlConfig,
    sanitize:sanitizeControl,allowsGame:controlAllowsGame,
    allowsVariation:controlAllowsVariation,allowsAge:controlAllowsAge,
    makePairingCode:makePairingCode,validPairingCode:validPairingCode}
};
