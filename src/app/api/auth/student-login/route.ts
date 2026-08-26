import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { ok } from "@/server/http/response";
import { loginStudentService } from "@/server/services/auth/login-student.service";
import { loginInputSchema } from "@/server/validators/auth.validator";

export const POST = route(async (req: NextRequest) => {
  const body = await req.json();
  const input = loginInputSchema.parse(body);
  const result = await loginStudentService(input);
  return ok(result, `Logged in successfully as ${result.name}`);
});
