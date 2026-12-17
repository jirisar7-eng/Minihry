"use strict";
/* Úložiště: jeden JSON soubor (cesta z MINIHY_DATA), atomický
   zápis přes dočasný soubor + rename ve stejném adresáři.
   Rozbitý soubor = chyba při startu (fail closed), nikdy tiché
   přepsání prázdnými daty. Tokeny a párovací kódy se ukládají
   jen jako SHA-256 hashe (viz auth.js). */
const fs = require("fs");
const path = require("path");

function emptyData() {
  return { schema: 1, families: {}, pairingCodes: {}, stats: { games: {} }, leaderboard: { entries: {} } };
}

class Store {
  constructor(dataFile) {
    this.dataFile = dataFile;
    this.data = this.load();
  }

  load() {
    let raw;
    try {
      raw = fs.readFileSync(this.dataFile, "utf8");
    } catch (err) {
      if (err.code === "ENOENT") return emptyData();
      throw err;
    }
    const data = JSON.parse(raw); // rozbitý JSON záměrně shodí start
    if (
      !data ||
      typeof data !== "object" ||
      !data.families ||
      typeof data.families !== "object" ||
      !data.pairingCodes ||
      typeof data.pairingCodes !== "object"
    ) {
      throw new Error("Datový soubor má neočekávaný tvar: " + this.dataFile);
    }
    if (!data.stats || typeof data.stats !== "object" || !data.stats.games) {
      data.stats = { games: {} };
    }
    if (!data.leaderboard || typeof data.leaderboard !== "object" ||
        !data.leaderboard.entries || typeof data.leaderboard.entries !== "object") {
      data.leaderboard = { entries: {} };
    }
    data.schema = 1;
    return data;
  }

  save() {
    const dir = path.dirname(this.dataFile);
    fs.mkdirSync(dir, { recursive: true });
    const tmp =
      this.dataFile + ".tmp-" + process.pid + "-" + Date.now().toString(36);
    const body = JSON.stringify(this.data, null, 2) + "\n";
    const fd = fs.openSync(tmp, "w", 0o600);
    try {
      fs.writeSync(fd, body);
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    fs.renameSync(tmp, this.dataFile);
  }
}

module.exports = { Store, emptyData };
