import { cookies } from "next/headers";
import { Types } from "mongoose";
import { Session } from "@/server/DB/models/session";
import { AppError, HttpStatus } from "@/server/http/errors";

const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export async function setCurrentSessionService(sessionId: string): Promise<{ sessionId: string }> {
  if (!Types.ObjectId.isValid(sessionId)) {
    throw new AppError("Invalid session id", HttpStatus.BAD_REQUEST);
  }

  const session = await Session.findById(sessionId).select("_id").lean();
  if (!session) {
    throw new AppError("Session not found", HttpStatus.NOT_FOUND);
  }

  const cookieStore = await cookies();
  cookieStore.set("session", sessionId, { maxAge: SESSION_COOKIE_MAX_AGE_SECONDS });

  return { sessionId };
}

export async function getCurrentSessionService(): Promise<{ sessionId: string | null }> {
  const cookieStore = await cookies();
  return { sessionId: cookieStore.get("session")?.value ?? null };
}
