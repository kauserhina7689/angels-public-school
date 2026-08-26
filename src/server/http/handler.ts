import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { connectDB } from "@/server/DB";
import { ApiError, FieldError } from "@/types/api";
import { AppError, HttpStatus } from "./errors";

interface MongoDuplicateKeyError extends Error {
  code: number;
  keyValue: Record<string, unknown>;
}

function isMongoDuplicateKeyError(error: unknown): error is MongoDuplicateKeyError {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

function errorResponse(message: string, status: HttpStatus, errors: FieldError[] = [], code?: string) {
  const body: ApiError = { success: false, message, errors, code };
  return NextResponse.json(body, { status });
}

type RouteHandler<Context = unknown> = (
  req: NextRequest,
  ctx: Context
) => Promise<NextResponse>;

export function route<Context = unknown>(handler: RouteHandler<Context>): RouteHandler<Context> {
  return async (req, ctx) => {
    try {
      await connectDB();
      return await handler(req, ctx);
    } catch (error) {
      if (error instanceof AppError) {
        return errorResponse(error.message, error.status, error.errors, error.code);
      }

      if (error instanceof ZodError) {
        const errors: FieldError[] = error.issues.map((issue) => ({
          field: issue.path.join(".") || "general",
          message: issue.message,
        }));
        return errorResponse("Validation failed", HttpStatus.BAD_REQUEST, errors);
      }

      if (isMongoDuplicateKeyError(error)) {
        const errors: FieldError[] = Object.keys(error.keyValue).map((field) => ({
          field: field.split(".").at(-1) ?? field,
          message: `This ${field.split(".").at(-1) ?? field} is already in use`,
        }));
        return errorResponse("A record with these details already exists", HttpStatus.CONFLICT, errors);
      }

      console.error("[route] Unhandled error:", error);
      return errorResponse("Something went wrong. Please try again.", HttpStatus.INTERNAL_ERROR);
    }
  };
}
