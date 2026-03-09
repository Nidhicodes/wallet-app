// pages/api/wallet/nonce.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { randomBytes } from "crypto";
import prisma from "../../../lib/prisma";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const address = (req.body?.address as string | undefined)?.toLowerCase();

  if (!address || !/^0x[a-f0-9]{40}$/.test(address)) {
    return res.status(400).json({ error: "Invalid wallet address." });
  }

  // Rate limit: prevent requesting a new nonce if one was just issued (55s window)
  const existing = await prisma.nonce.findUnique({ where: { address } });
  if (existing && existing.expiresAt > new Date(Date.now() + 55_000)) {
    return res.status(429).json({
      error: "Too many requests. Please wait before requesting a new nonce.",
    });
  }

  const nonce = randomBytes(16).toString("hex");
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5-minute TTL

  // Upsert — replace any existing nonce for this address
  await prisma.nonce.upsert({
    where: { address },
    update: { nonce, expiresAt },
    create: { address, nonce, expiresAt },
  });

  return res.status(200).json({ nonce });
}