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

const pathMap: Record<string, string> = {
  "/school": "Dashboard",
  "/school/sessions": "Sessions",
  "/school/students": "Students",
  "/school/classes": "Classes",
  "/school/attendance": "Attendance",
  "/school/holidays": "Holidays",
  "/school/marks": "Marks",
  "/school/assignments": "Assignments",
  "/school/result": "Results",
  "/school/tabulation": "Tabulation",
};

export default function SchoolHeader() {
  const pathname = usePathname();
  const currentTitle = pathMap[pathname] || "Overview";

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border-subtle bg-card px-4 sticky top-0 z-20">
      <SidebarTrigger className="-ml-1 hidden sm:flex" />
      <MobileNavStudent />
      <Separator orientation="vertical" className="mr-2 h-4 hidden sm:block bg-border-subtle" />
      <Breadcrumb className="hidden sm:block">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/school" className="text-muted-foreground hover:text-foreground text-xs font-medium">
              Angels Public School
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
