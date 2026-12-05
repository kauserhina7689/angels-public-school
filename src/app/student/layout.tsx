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
      <SidebarInset className="min-w-0 max-w-full">
        <div className="flex-1 p-4 md:px-6 md:py-5 lg:px-8 lg:py-6">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
