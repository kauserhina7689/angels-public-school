"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarRail,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  Trophy,
  Calendar,
  FileText,
  Bell,
  ScrollText,
} from "lucide-react";
import Image from "next/image";
import NavLink from "../common/NavBarLink";
import { NavUser } from "../school/nav-user";

export const studentMenuGroups = [
  {
    label: "Academic Menu",
    items: [
      {
        title: "Dashboard",
        href: "/student",
        icon: LayoutDashboard,
      },
      {
        title: "Attendance",
        href: "/student/attendance",
        icon: Calendar,
      },
      {
        title: "Coursework",
        href: "/student/assignments",
        icon: FileText,
      },
      {
        title: "Results & Grades",
        href: "/student/results",
        icon: Trophy,
      },
      {
        title: "Fee Statements",
        href: "/student/fees",
        icon: ScrollText,
      },
      {
        title: "Notifications",
        href: "/student/notifications",
        icon: Bell,
      },
    ],
  },
];

interface StudentSidebarProps {
  user?: {
    name: string;
    email: string;
    avatar?: string;
  };
}

export function StudentSidebar({
  user = {
    name: "Student Portal",
    email: "student@schoolerp.com",
  },
}: StudentSidebarProps) {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon" className="border-r border-border-subtle bg-card">
      <SidebarHeader className="p-3">
        <div className="flex items-center gap-3 px-1 py-1">
          <div className="w-8 h-8 rounded-lg bg-card border border-border-subtle flex items-center justify-center p-0.5 shadow-xs shrink-0">
            <Image
              src="/logo.png"
              alt="Angels Public School"
              width={26}
              height={26}
              className="object-contain"
            />
          </div>
          <div className="flex flex-col overflow-hidden group-data-[collapsible=icon]:hidden">
            <span className="font-bold text-sm text-foreground leading-tight truncate">Student Portal</span>
            <span className="text-[10px] text-primary font-medium truncate">Angels Public School</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {studentMenuGroups.map((group) => (
          <SidebarGroup key={group.label} className="py-1">
            <SidebarGroupLabel className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-2">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.title}
                      >
                        <NavLink
                          href={item.href}
                          activeClassname="text-primary bg-primary-subtle font-semibold border border-primary/20"
                          classname="flex items-center gap-3 w-full px-2.5 py-2 text-muted-foreground hover:text-foreground hover:bg-surface rounded-lg text-sm transition-colors"
                        >
                          <>
                            <item.icon className="h-4 w-4 shrink-0" />
                            <span className="truncate group-data-[collapsible=icon]:hidden">
                              {item.title}
                            </span>
                          </>
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-2 border-t border-border-subtle">
        <NavUser user={user} />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
