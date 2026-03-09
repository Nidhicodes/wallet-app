// lib/nonceStore.ts
// lib/nonceStore.ts
// Shared singleton — both nonce and verify API routes import from here.
// In production, replace with Redis.

export const nonceStore = new Map<string, { nonce: string; expiresAt: number }>();

// Prune expired entries every minute
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, val] of nonceStore.entries()) {
      if (val.expiresAt < now) nonceStore.delete(key);
    }
  }, 60_000);
}