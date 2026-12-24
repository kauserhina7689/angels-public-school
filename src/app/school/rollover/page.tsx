import React from "react";
import RolloverPage from "@/components/school/pages/rollover.page";
import { requireSessions } from "@/server/guards/require-sessions";

export default async function RolloverPageServer() {
  await requireSessions();
  return <RolloverPage />;
}
