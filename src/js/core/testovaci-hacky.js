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
  maxCreationsTotal:MAX_CREATIONS_TOTAL,
  maxCreationsTotalChars:MAX_CREATIONS_TOTAL_CHARS,
  getCreations:loadCreations,getAllCreations:loadAllCreations,
  saveCreation:saveCreation,deleteCreation:deleteCreation,
  exportCreation:exportCreation,creationSvg:creationSvg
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
  profiles:{max:MAX_PROFILES,avatars:PROFILE_AVATARS,
    colors:PROFILE_COLORS,
    state:function(){ return JSON.parse(JSON.stringify(profilesState)); },
    active:function(){ return JSON.parse(JSON.stringify(activeProfile())); },
    switchTo:switchProfile,cleanName:cleanProfileName,
    overview:profileOverviewStats,
    exportOne:makeProfileExport,
    validateExport:validateProfileExport,
    parseExportText:parseProfileExportText,
    applyImport:applyProfileImport,
    weekMinutes:profileWeekMinutes,
    summaryText:progressSummaryText},
  balik:{themes:BALIK_THEMES,makeRound:makeBalikRound,
    engine:balikEngine,simonSeq:function(){ return BALIK_SIMON_SEQ.slice(); }},
  control:{project:CONTROL_PROJECT,config:controlConfig,
    sanitize:sanitizeControl,allowsGame:controlAllowsGame,
    allowsVariation:controlAllowsVariation,allowsAge:controlAllowsAge,
    makePairingCode:makePairingCode,validPairingCode:validPairingCode},
  updater:{validate:updaterValidate,check:updaterCheck,
    state:function(){ return updaterState.kind; },
    versionCode:UPDATER_VERSION_CODE,metadataUrl:UPDATER_METADATA_URL},
  sync:{document:syncDocument,apply:applySyncDocument,
    validUrl:validServerUrl,state:syncServerState},
  synthesisId:{state:function(){ var st=idState();
      return {url:st.url,loggedIn:idLoggedIn(st),email:st.email,
        emailVerified:st.emailVerified,
        mapping:st.mapping,queue:st.queue,unlocks:st.unlocks,
        sharedProfiles:st.sharedProfiles}; },
    login:idLogin,logout:idLogout,me:idMe,sessions:idSessions,
    revokeOthers:idRevokeOthers,changePassword:idChangePassword,
    consents:idConsents,setConsent:idSetConsent,
    consentGranted:idConsentGranted,
    loadSharedProfiles:idLoadSharedProfiles,mapProfile:idMapProfile,
    progressPayload:idProgressPayload,badgesPayload:idBadgesPayload,
    appSettingsPayload:idAppSettingsPayload,
    familySettingsPayload:idFamilySettingsPayload,
    applyProgress:idApplyProgress,mergeProgress:idMergeProgress,
    loadUnlocks:idLoadUnlocks,unlockedGames:idUnlockedGames,
    syncAll:idSyncAll,enqueue:idEnqueue,noteForError:idNoteForError,
    resetRequest:idResetRequest,
    resendVerification:idResendVerification,
    registrationOpen:idRegistrationOpen,
    logoutEverywhere:idLogoutEverywhere,
    exportAccount:idExportAccount,deleteAccount:idDeleteAccount,
    loginFresh:idLoginFresh}
};
