import React from "react";
import RollNumbersPage from "@/components/school/pages/roll-numbers.page";
import { requireSessions } from "@/server/guards/require-sessions";

export default async function RollNumbersPageServer() {
  await requireSessions();
  return <RollNumbersPage />;
}
