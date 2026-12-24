"use client";

import * as React from "react";
import { useEffect } from "react";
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
  Calendar,
  FileText,
  Users,
  BookOpen,
  NotebookPen,
  ClipboardCheck,
  Calendar1Icon,
  ScrollText,
  ArrowRightLeft,
  ListOrdered,
  SlidersHorizontal,
} from "lucide-react";
import NavLink from "../common/NavBarLink";
import { SessionSwitcher } from "./session-switcher";
import { NavUser } from "./nav-user";
import { useSessionStore } from "@/stores/session.store";

export const getMenuGroups = (role?: string) => [
  {
    label: "Main Menu",
    items: [
      {
        title: "Dashboard",
        href: "/school",
        icon: LayoutDashboard,
      },
      ...(role === "admin"
        ? [
            {
              title: "Sessions",
              href: "/school/sessions",
              icon: Calendar,
            },
          ]
        : []),
    ],
  },
  {
    label: "Management",
    items: [
      ...(role === "admin"
        ? [
            {
              title: "Staff",
              href: "/school/users",
              icon: Users,
            },
          ]
        : []),
      {
        title: "Students",
        href: "/school/students",
        icon: Users,
      },
      ...(role === "admin"
        ? [
            {
              title: "Classes",
              href: "/school/classes",
              icon: NotebookPen,
            },
          ]
        : []),
      {
        title: "Attendance",
        href: "/school/attendance",
        icon: ClipboardCheck,
      },
      ...(role === "admin"
        ? [
            {
              title: "Roll Numbers",
              href: "/school/roll-numbers",
              icon: ListOrdered,
            },
            {
              title: "Rollover & Promotion",
              href: "/school/rollover",
              icon: ArrowRightLeft,
            },
            {
              title: "Holidays",
              href: "/school/holidays",
              icon: Calendar1Icon,
            },
          ]
        : []),
    ],
  },
  {
    label: "Academics",
    items: [
      {
        title: "Marks",
        href: "/school/marks",
        icon: BookOpen,
      },
      {
        title: "Assignments",
        href: "/school/assignments",
        icon: FileText,
      },
      {
        title: "Results",
        href: "/school/result",
        icon: FileText,
      },
      {
        title: "Tabulation",
        href: "/school/tabulation",
        icon: ScrollText,
      },
      ...(role === "admin"
        ? [
            {
              title: "Result Formats",
              href: "/school/result-templates",
              icon: SlidersHorizontal,
            },
          ]
        : []),
    ],
  },
  ...(role === "admin" || role === "accountant"
    ? [
        {
          label: "Finance & Fees",
          items: [
            {
              title: "Fee Dues Register",
              href: "/school/fees",
              icon: ListOrdered,
            },
            {
              title: "Collect Fee (POS)",
              href: "/school/fees/collect",
              icon: ArrowRightLeft,
            },
            ...(role === "admin"
              ? [
                  {
                    title: "Fee Structures",
                    href: "/school/fees/structures",
                    icon: BookOpen,
                  },
                ]
              : []),
            {
              title: "Transactions Ledger",
              href: "/school/fees/transactions",
              icon: ScrollText,
            },
          ],
        },
      ]
    : []),
];

interface SchoolSidebarProps {
  sessions?: {
    _id: string;
    name: string;
    startDate: string;
    endDate: string;
  }[];
  currentSessionId?: string;
  user?: {
    name: string;
    email: string;
    avatar?: string;
    role?: string;
  };
}

export function SchoolSidebar({
  sessions = [],
  currentSessionId,
  user = {
    name: "School Administrator",
    email: "admin@schoolerp.com",
    role: "admin",
  },
}: SchoolSidebarProps) {
  const pathname = usePathname();
  const hydrate = useSessionStore((s) => s.hydrate);

  useEffect(() => {
    hydrate(sessions, currentSessionId);
  }, [hydrate, sessions, currentSessionId]);

  const menuGroups = getMenuGroups(user?.role);

  return (
    <Sidebar collapsible="icon" className="border-r border-border-subtle bg-card">
      <SidebarHeader className="p-2">
        <SessionSwitcher />
      </SidebarHeader>

      <SidebarContent className="px-2">
        {menuGroups.map((group) => (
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
