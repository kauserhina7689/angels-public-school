import { NextResponse } from "next/server";
import { ApiSuccess } from "@/types/api";
import { HttpStatus } from "./errors";

export function ok<T>(data: T, message: string, status: HttpStatus = HttpStatus.OK) {
  const body: ApiSuccess<T> = { success: true, message, data };
  return NextResponse.json(body, { status });
}

export function created<T>(data: T, message: string) {
  return ok(data, message, HttpStatus.CREATED);
}
