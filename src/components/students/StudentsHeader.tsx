"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { MobileNavStudent } from "./MobileNav";

const studentPathMap: Record<string, string> = {
  "/student": "Dashboard",
  "/student/results": "My Results",
  "/student/attendance": "Attendance",
  "/student/assignments": "Assignments",
  "/student/notifications": "Notifications",
};

export default function StudentsHeader() {
  const pathname = usePathname();
  const currentTitle = studentPathMap[pathname] || "Portal";

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border-subtle bg-card px-4 sticky top-0 z-20">
      <SidebarTrigger className="-ml-1" />
      <MobileNavStudent />
      <Separator orientation="vertical" className="mr-2 h-4 hidden sm:block bg-border-subtle" />
      <Breadcrumb className="hidden sm:block">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/student" className="text-muted-foreground hover:text-foreground text-xs font-medium">
              Student
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="text-xs font-semibold text-foreground">
              {currentTitle}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  );
}
