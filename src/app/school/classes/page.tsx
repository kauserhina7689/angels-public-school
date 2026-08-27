import ClassesPage from "@/components/school/pages/Class.page";
import { requireSessions } from "@/server/guards/require-sessions";
import React from "react";

async function ClassesPageServer() {
  await requireSessions();

  return <ClassesPage />;
}

export default ClassesPageServer;
