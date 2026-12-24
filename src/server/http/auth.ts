import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { verifyToken } from "@/server/utils/token";
import { Session } from "@/server/DB/models/session";
import { AppError, HttpStatus } from "./errors";

export interface AuthUser {
  _id: string;
  number: number;
  role: "admin" | "teacher" | "accountant" | "student";
}

type Handler<Context, Extra> = (
  req: NextRequest,
  ctx: Context,
  extra: Extra
) => Promise<NextResponse>;

export function withAuth<Context = unknown>(
  handler: Handler<Context, { user: AuthUser }>
): (req: NextRequest, ctx: Context) => Promise<NextResponse> {
  return async (req, ctx) => {
    const token = req.cookies.get("token")?.value;
    if (!token) {
      throw new AppError("Unauthorized", HttpStatus.UNAUTHORIZED);
    }
    const payload = verifyToken(token);
    if (!payload) {
      throw new AppError("Unauthorized", HttpStatus.UNAUTHORIZED);
    }
    return handler(req, ctx, { user: payload });
  };
}

export function withSession<Context = unknown>(
  handler: Handler<Context, { user: AuthUser; sessionId: string }>
): (req: NextRequest, ctx: Context) => Promise<NextResponse> {
  return withAuth<Context>(async (req, ctx, { user }) => {
    const sessionId = req.headers.get("x-session-id") ?? req.cookies.get("session")?.value;
    if (!sessionId || !Types.ObjectId.isValid(sessionId)) {
      throw new AppError("No active academic session selected", HttpStatus.BAD_REQUEST);
    }
    const session = await Session.findById(sessionId).select("_id").lean();
    if (!session) {
      throw new AppError("The selected academic session no longer exists", HttpStatus.NOT_FOUND);
    }
    return handler(req, ctx, { user, sessionId });
  });
}
