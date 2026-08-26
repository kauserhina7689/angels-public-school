import { SchoolSidebar } from "@/components/school/sidebar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { authenticateUser } from "@/server/actions/auth";
import { getSessions } from "@/server/actions/admin/getdata";
import { getCurrentSession } from "@/server/actions/school/session";
import { ModalRenderer } from "@/components/modals/ModalRenderer";
import { redirect } from "next/navigation";
import React from "react";

async function SchoolLayout({ children }: { children: React.ReactNode }) {
  const isAuthenticated = await authenticateUser();
  if (!isAuthenticated) redirect("/login");
  if (isAuthenticated.role === "student") redirect("/student");

  const [sessionsResult, currentSessionResult] = await Promise.all([
    getSessions(),
    getCurrentSession(),
  ]);

  const sessions = sessionsResult?.sessions || [];
  const currentSessionId = currentSessionResult || undefined;

  return (
    <SidebarProvider>
      <SchoolSidebar
        sessions={sessions}
        currentSessionId={currentSessionId}
        user={{
          name: "School Administrator",
          email: "admin@schoolerp.com",
        }}
      />
      <SidebarInset className="min-w-0 max-w-full">
        <div className="flex-1 p-4 md:px-6 md:py-5 lg:px-8 lg:py-6">
          {children}
        </div>
      </SidebarInset>
      <ModalRenderer />
    </SidebarProvider>
  );
}

export default SchoolLayout;
