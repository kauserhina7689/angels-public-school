"use server";
import { verifyToken } from "@/server/utils/token";
import { cookies } from "next/headers";

// Server-side read used by layout/page guards as defence-in-depth alongside
// middleware.ts. Login/logout mutations go through /api/auth/* — see
// src/features/auth.
export async function authenticateUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  return payload;
}
