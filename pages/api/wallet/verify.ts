// pages/api/wallet/verify.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { verifyMessage } from "ethers";
import { nonceStore } from "../../../lib/nonceStore";

interface WalletRecord {
  address: string;
  chainId: number;
  userId: string;
  verifiedAt: string;
  registeredAt: string;
}

const walletRegistry = new Map<string, WalletRecord>();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // ── GET /api/wallet/verify?address=0x... ─────────────────────────────────
  if (req.method === "GET") {
    const address = (req.query.address as string | undefined)?.toLowerCase();
    if (!address || !/^0x[a-f0-9]{40}$/.test(address)) {
      return res.status(400).json({ error: "Invalid or missing address." });
    }
    const record = walletRegistry.get(address);
    if (!record) return res.status(200).json({ registered: false });
    return res.status(200).json({
      registered: true,
      userId: record.userId,
      chainId: record.chainId,
      registeredAt: record.registeredAt,
      verifiedAt: record.verifiedAt,
    });
  }

  // ── POST /api/wallet/verify ───────────────────────────────────────────────
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const { address, signature, message, chainId } = req.body ?? {};

  // 1. Input validation
  if (!address || !signature || !message || !chainId) {
    return res.status(400).json({
      error: "Missing required fields: address, signature, message, chainId.",
    });
  }

  const normalizedAddress = (address as string).toLowerCase();

  if (!/^0x[a-f0-9]{40}$/.test(normalizedAddress)) {
    return res.status(400).json({ error: "Invalid wallet address format." });
  }

  // 2. Validate nonce
  const stored = nonceStore.get(normalizedAddress);
  if (!stored) {
    return res.status(400).json({
      error: "No nonce found for this address. Please request a new nonce.",
    });
  }
  if (stored.expiresAt < Date.now()) {
    nonceStore.delete(normalizedAddress);
    return res.status(400).json({ error: "Nonce has expired. Please request a new one." });
  }
  if (!(message as string).includes(stored.nonce)) {
    return res.status(400).json({ error: "Nonce mismatch. Possible replay attack detected." });
  }

  // 3. Cryptographic verification
  let recoveredAddress: string;
  try {
    recoveredAddress = verifyMessage(message as string, signature as string).toLowerCase();
  } catch {
    return res.status(400).json({ error: "Invalid signature format." });
  }

  if (recoveredAddress !== normalizedAddress) {
    return res.status(401).json({ error: "Signature verification failed. Address mismatch." });
  }

  // 4. Consume nonce immediately (prevent replay)
  nonceStore.delete(normalizedAddress);

  // 5. Register or update wallet record
  const now = new Date().toISOString();
  const existing = walletRegistry.get(normalizedAddress);
  let userId: string;

  // Ensure chainId is a number
  const numericChainId = Number(chainId);

  if (existing) {
    // Update existing record with new verification timestamp and potentially new chain
    walletRegistry.set(normalizedAddress, {
      ...existing,
      chainId: numericChainId,
      verifiedAt: now
    });
    userId = existing.userId;
  } else {
    // Derive a userId — in a real production app, you would pull this from
    // an existing Web2 session (e.g., via NextAuth.js) to link the accounts.
    // For this demo, we'll derive a stable ID from the address.
    userId = `user_${normalizedAddress.slice(2, 10)}`;

    walletRegistry.set(normalizedAddress, {
      address: normalizedAddress,
      chainId: numericChainId,
      userId,
      verifiedAt: now,
      registeredAt: now,
    });
  }

  return res.status(200).json({
    success: true,
    userId,
    address: normalizedAddress,
    registeredAt: existing?.registeredAt ?? now,
    verifiedAt: now,
  });
}