import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { ok } from "@/server/http/response";
import { loginSchoolService } from "@/server/services/auth/login-school.service";
import { loginInputSchema } from "@/server/validators/auth.validator";

export const POST = route(async (req: NextRequest) => {
  const body = await req.json();
  const input = loginInputSchema.parse(body);
  const result = await loginSchoolService(input);
  return ok(result, `Logged in successfully as ${result.name}`);
});
