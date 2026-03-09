// pages/api/auth/register.ts
// pages/api/auth/register.ts
import type { NextApiRequest, NextApiResponse } from "next";
import bcrypt from "bcryptjs";
import prisma from "../../../lib/prisma";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const { name, email, password } = req.body ?? {};

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  if (typeof password !== "string" || password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters." });
  }

  const existing = await prisma.user.findUnique({
    where: { email: (email as string).toLowerCase() },
  });

  if (existing) {
    return res.status(409).json({ error: "An account with this email already exists." });
  }

  const hashed = await bcrypt.hash(password as string, 12);

  const user = await prisma.user.create({
    data: {
      name: name ?? null,
      email: (email as string).toLowerCase(),
      password: hashed,
    },
    select: { id: true, email: true, name: true, createdAt: true },
  });

  return res.status(201).json({ success: true, user });
}