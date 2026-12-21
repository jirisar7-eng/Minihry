"use strict";
/* Rate limit per IP, pevné okno. Konfigurovatelný přes env
   (MINIHY_RATE_LIMIT / MINIHY_RATE_WINDOW_MS /
   MINIHY_PAIR_RATE_LIMIT) i přes options v testech. */

class RateLimiter {
  constructor(limit, windowMs) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.buckets = new Map(); // ip -> {count, resetAt}
  }

  check(ip, nowMs) {
    let bucket = this.buckets.get(ip);
    if (!bucket || nowMs >= bucket.resetAt) {
      bucket = { count: 0, resetAt: nowMs + this.windowMs };
      this.buckets.set(ip, bucket);
      if (this.buckets.size > 10000) {
        this.prune(nowMs);
        // Strop paměti: při záplavě různých IP (např. IPv6 rotace)
        // v rámci okna prune nic nesmaže; nejstarší kyblíky
        // zahodíme, ať mapa neroste bez omezení.
        while (this.buckets.size > 20000) {
          this.buckets.delete(this.buckets.keys().next().value);
        }
      }
    }
    bucket.count += 1;
    const allowed = bucket.count <= this.limit;
    return {
      allowed,
      limit: this.limit,
      remaining: Math.max(0, this.limit - bucket.count),
      retryAfterSec: allowed
        ? 0
        : Math.max(1, Math.ceil((bucket.resetAt - nowMs) / 1000)),
    };
  }

  prune(nowMs) {
    for (const [ip, bucket] of this.buckets) {
      if (nowMs >= bucket.resetAt) this.buckets.delete(ip);
    }
  }
}

module.exports = { RateLimiter };
