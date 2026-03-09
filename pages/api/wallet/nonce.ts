// pages/api/wallet/nonce.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { randomBytes } from "crypto";
import { nonceStore } from "../../../lib/nonceStore";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const address = (req.body?.address as string | undefined)?.toLowerCase();

  if (!address || !/^0x[a-f0-9]{40}$/.test(address)) {
    return res.status(400).json({ error: "Invalid wallet address." });
  }

  const existing = nonceStore.get(address);
  if (existing && existing.expiresAt > Date.now() + 55_000) {
    return res
      .status(429)
      .json({ error: "Too many requests. Please wait before requesting a new nonce." });
  }

  const nonce = randomBytes(16).toString("hex");
  nonceStore.set(address, {
    nonce,
    expiresAt: Date.now() + 5 * 60 * 1000, // 5-minute TTL
  });

  return res.status(200).json({ nonce });
}