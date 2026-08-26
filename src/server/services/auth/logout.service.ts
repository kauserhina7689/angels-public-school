import { cookies } from "next/headers";

export async function logoutService(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set("token", "", { maxAge: 0 });
}
