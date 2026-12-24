import { SchoolSidebar } from "@/components/school/sidebar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { authenticateUser } from "@/server/actions/auth";
import { connectDB } from "@/server/DB";
import { listSessionsService } from "@/server/services/session/list-sessions.service";
import { getCurrentSession } from "@/server/actions/school/session";
import { ModalRenderer } from "@/components/modals/ModalRenderer";
import { redirect } from "next/navigation";
import React from "react";

async function SchoolLayout({ children }: { children: React.ReactNode }) {
  const isAuthenticated = await authenticateUser();
  if (!isAuthenticated) redirect("/login");
  if (isAuthenticated.role === "student") redirect("/student");

  await connectDB();
  const [sessions, currentSessionResult] = await Promise.all([
    listSessionsService(),
    getCurrentSession(),
  ]);

  const currentSessionId = currentSessionResult || undefined;

  return (
    <SidebarProvider className="h-svh max-h-svh overflow-hidden">
      <SchoolSidebar
        sessions={sessions}
        currentSessionId={currentSessionId}
        user={{
          name: "School User",
          email: `${isAuthenticated.role}@schoolerp.com`,
          role: isAuthenticated.role,
        }}
      />
      <SidebarInset className="@container/main min-w-0 max-w-full h-svh max-h-svh overflow-hidden flex flex-col bg-background">
        <div className="flex-1 flex flex-col min-h-0 p-3 @md/main:p-4 @2xl/main:px-5 @2xl/main:py-3.5 @5xl/main:px-6 @5xl/main:py-4 overflow-hidden">
          {children}
        </div>
      </SidebarInset>
      <ModalRenderer />
    </SidebarProvider>
  );
}

export default SchoolLayout;
