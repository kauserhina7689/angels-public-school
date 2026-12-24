import { StudentSidebar } from "@/components/students/sidebar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { authenticateUser } from "@/server/actions/auth";
import { redirect } from "next/navigation";
import type React from "react";

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const isAuthenticated = await authenticateUser();
  if (!isAuthenticated) redirect("/login");
  if (isAuthenticated.role !== "student") redirect("/school");

  return (
    <SidebarProvider>
      <StudentSidebar
        user={{
          name: "Student Account",
          email: "student@schoolerp.com",
        }}
      />
      <SidebarInset className="@container/main min-w-0 max-w-full overflow-x-clip">
        <div className="flex-1 p-3 @md/main:p-4 @2xl/main:px-6 @2xl/main:py-5 @5xl/main:px-8 @5xl/main:py-6">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
