// pages/api/wallet/verify.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { verifyMessage } from "ethers";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../lib/auth";
import prisma from "../../../lib/prisma";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // ── GET /api/wallet/verify?address=0x... — check registration status ──────
  if (req.method === "GET") {
    const address = (req.query.address as string | undefined)?.toLowerCase();

    if (!address || !/^0x[a-f0-9]{40}$/.test(address)) {
      return res.status(400).json({ error: "Invalid or missing address." });
    }

    const record = await prisma.walletAddress.findUnique({
      where: { address },
      include: { user: { select: { id: true, email: true, name: true } } },
    });

    if (!record) return res.status(200).json({ registered: false });

    return res.status(200).json({
      registered: true,
      userId: record.userId,
      chainId: record.chainId,
      registeredAt: record.registeredAt,
      verifiedAt: record.verifiedAt,
      linkedAccount: record.user ?? null,
    });
  }

  // ── POST /api/wallet/verify — verify signature + register wallet ──────────
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const { address, signature, message, chainId } = req.body ?? {};

  if (!address || !signature || !message || !chainId) {
    return res.status(400).json({
      error: "Missing required fields: address, signature, message, chainId.",
    });
  }

  const normalizedAddress = (address as string).toLowerCase();

  if (!/^0x[a-f0-9]{40}$/.test(normalizedAddress)) {
    return res.status(400).json({ error: "Invalid wallet address format." });
  }

  // Validate nonce from DB
  const storedNonce = await prisma.nonce.findUnique({
    where: { address: normalizedAddress },
  });

  if (!storedNonce) {
    return res.status(400).json({
      error: "No nonce found for this address. Please request a new nonce.",
    });
  }

  if (storedNonce.expiresAt < new Date()) {
    await prisma.nonce.delete({ where: { address: normalizedAddress } });
    return res.status(400).json({ error: "Nonce has expired. Please request a new one." });
  }

  if (!(message as string).includes(storedNonce.nonce)) {
    return res.status(400).json({ error: "Nonce mismatch. Possible replay attack detected." });
  }

  // Cryptographic signature verification
  let recoveredAddress: string;
  try {
    recoveredAddress = verifyMessage(message as string, signature as string).toLowerCase();
  } catch {
    return res.status(400).json({ error: "Invalid signature format." });
  }

  if (recoveredAddress !== normalizedAddress) {
    return res.status(401).json({ error: "Signature verification failed. Address mismatch." });
  }

  // Consume nonce immediately — prevents replay attacks
  await prisma.nonce.delete({ where: { address: normalizedAddress } });

  const now = new Date();

  // Check for active Web2 session — link wallet to logged-in user if present
  const session = await getServerSession(req, res, authOptions);
  const sessionUserId = (session?.user as any)?.id ?? null;

  const existingWallet = await prisma.walletAddress.findUnique({
    where: { address: normalizedAddress },
  });

  let userId: string;

  if (existingWallet) {
    const updateData: any = { chainId: Number(chainId), verifiedAt: now };
    if (sessionUserId && !existingWallet.userId) {
      updateData.userId = sessionUserId;
    }
    await prisma.walletAddress.update({
      where: { address: normalizedAddress },
      data: updateData,
    });
    userId = existingWallet.userId ?? sessionUserId ?? `wallet_${normalizedAddress.slice(2, 10)}`;
  } else {
    const newWallet = await prisma.walletAddress.create({
      data: {
        address: normalizedAddress,
        chainId: Number(chainId),
        verifiedAt: now,
        userId: sessionUserId ?? null,
      },
    });
    userId = newWallet.userId ?? `wallet_${normalizedAddress.slice(2, 10)}`;
  }

  return res.status(200).json({
    success: true,
    userId,
    address: normalizedAddress,
    linkedToAccount: !!sessionUserId,
    registeredAt: existingWallet?.registeredAt ?? now,
    verifiedAt: now,
  });
}