"use strict";
/* Autorizace zařízení a párovací kódy.
   - deviceToken: náhodný, vrací se jen jednou, ukládá se jen
     jeho SHA-256 hash; váže se na rodinu + zařízení.
   - párovací kód XXXX-XXXX-C: abeceda bez záměnných znaků a
     kontrolní znak shodné s klientským rámcem aplikace
     (src/js/core/control-ramec.js), platnost 10 minut,
     jednorázový, ukládá se jen SHA-256 hash normalizovaného
     kódu. */
const crypto = require("crypto");

const PAIRING_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function sha256Hex(text) {
  return crypto.createHash("sha256").update(String(text), "utf8").digest("hex");
}

function timingSafeEqualText(a, b) {
  // Porovnávají se hashe, takže délka vstupu nic neprozradí.
  const ha = Buffer.from(sha256Hex(a), "hex");
  const hb = Buffer.from(sha256Hex(b), "hex");
  return crypto.timingSafeEqual(ha, hb);
}

function newFamilyId() {
  return "SYN-MINIHY-FAMILY-" + crypto.randomUUID();
}

function newDeviceToken() {
  return "minihy_" + crypto.randomBytes(32).toString("base64url");
}

function pairingChecksum(body) {
  let s = 0;
  for (let i = 0; i < body.length; i++) {
    s = (s * 31 + PAIRING_ALPHABET.indexOf(body[i]) + 7) % 997;
  }
  return PAIRING_ALPHABET[s % PAIRING_ALPHABET.length];
}

function makePairingCode() {
  let body = "";
  for (let i = 0; i < 8; i++) {
    body += PAIRING_ALPHABET[crypto.randomInt(PAIRING_ALPHABET.length)];
  }
  return body.slice(0, 4) + "-" + body.slice(4) + "-" + pairingChecksum(body);
}

/* Vrací normalizovaný kód bez pomlček, nebo null při špatném
   formátu/kontrolním znaku. */
function normalizePairingCode(code) {
  if (typeof code !== "string" || code.length > 32) return null;
  const clean = code.toUpperCase().replace(/[\s-]/g, "");
  if (clean.length !== 9) return null;
  for (const ch of clean) {
    if (!PAIRING_ALPHABET.includes(ch)) return null;
  }
  if (pairingChecksum(clean.slice(0, 8)) !== clean[8]) return null;
  return clean;
}

function pairingCodeHash(normalizedCode) {
  return sha256Hex("minihy-pairing:" + normalizedCode);
}

/* Najde rodinu+zařízení podle Bearer tokenu, jinak null. */
function findDeviceByToken(data, token) {
  if (typeof token !== "string" || token.length === 0 || token.length > 256) {
    return null;
  }
  const hash = sha256Hex(token);
  const hashBuf = Buffer.from(hash, "hex");
  for (const family of Object.values(data.families)) {
    for (const device of Object.values(family.devices || {})) {
      const stored = Buffer.from(String(device.tokenHash || ""), "hex");
      if (stored.length === hashBuf.length && crypto.timingSafeEqual(stored, hashBuf)) {
        return { family, device };
      }
    }
  }
  return null;
}

function findFamilyByDeviceId(data, deviceId) {
  for (const family of Object.values(data.families)) {
    if (family.devices && family.devices[deviceId]) return family;
  }
  return null;
}

module.exports = {
  PAIRING_ALPHABET,
  sha256Hex,
  timingSafeEqualText,
  newFamilyId,
  newDeviceToken,
  pairingChecksum,
  makePairingCode,
  normalizePairingCode,
  pairingCodeHash,
  findDeviceByToken,
  findFamilyByDeviceId,
};
