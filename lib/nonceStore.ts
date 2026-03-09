export const nonceStore = new Map<string, { nonce: string; expiresAt: number }>();

if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, val] of nonceStore.entries()) {
      if (val.expiresAt < now) nonceStore.delete(key);
    }
  }, 60_000);
}