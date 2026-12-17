"use strict";
/* Vstup serveru Samových miniher 0.18.0.
   Bez MINIHY_ACTIVE=1 běží jen /healthz a veřejné API vrací 404.
   Nasazení ani aktivace se nedělá bez schválení Jiřího (RUNBOOK.md). */
const { fromEnv } = require("./src/config");
const { createServer } = require("./src/app");

const cfg = fromEnv(process.env);
const server = createServer({ config: cfg });

server.listen(cfg.port, cfg.host, () => {
  console.log(
    "Samovy minihry server " +
      cfg.version +
      " poslouchá na " +
      cfg.host +
      ":" +
      cfg.port +
      " (active=" +
      cfg.active +
      ")"
  );
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
