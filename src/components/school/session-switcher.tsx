"use client";

import * as React from "react";
import { ChevronsUpDown, Check, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useSessionStore } from "@/stores/session.store";
import { useSessions, useSetCurrentSession } from "@/features/session";

export function SessionSwitcher() {
  const { isMobile, setOpenMobile } = useSidebar();
  const { data: querySessions } = useSessions();
  const storeSessions = useSessionStore((s) => s.sessions);
  const currentSessionId = useSessionStore((s) => s.sessionId);
  const setCurrentSession = useSetCurrentSession();

  const sessions = querySessions && querySessions.length > 0 ? querySessions : storeSessions;

  const activeSession =
    sessions.find((s) => s._id === currentSessionId) || sessions.at(-1);

  function handleSelectSession(id: string) {
    if (isMobile) setOpenMobile(false);
    if (id === currentSessionId) return;
    setCurrentSession.mutate(id);
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-surface data-[state=open]:text-foreground hover:bg-surface"
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-card border border-border-subtle shrink-0 p-0.5 shadow-xs">
                <Image
                  src="/logo.png"
                  alt="Angels Public School"
                  width={28}
                  height={28}
                  className="object-contain"
                />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                <span className="truncate font-bold text-foreground tracking-tight">
                  Angels Public School
                </span>
                <span className="truncate text-xs text-primary font-medium">
                  Session {activeSession?.name || "2025-26"}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto size-4 text-muted-foreground group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-xl"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            <DropdownMenuLabel className="text-xs text-muted-foreground font-semibold px-2 py-1.5">
              Switch Academic Session
            </DropdownMenuLabel>
            {sessions.map((session) => {
              const isSelected = session._id === activeSession?._id;
              return (
                <DropdownMenuItem
                  key={session._id}
                  onClick={() => handleSelectSession(session._id)}
                  className="gap-2 p-2 cursor-pointer rounded-lg"
                >
                  <div className="flex size-6 items-center justify-center rounded-md border border-border-subtle bg-card text-primary shrink-0 p-0.5">
                    <Image
                      src="/logo.png"
                      alt="APS"
                      width={18}
                      height={18}
                      className="object-contain"
                    />
                  </div>
                  <span className="font-medium text-xs text-foreground flex-1">
                    {session.name}
                  </span>
                  {isSelected && (
                    <Check className="size-4 text-primary shrink-0 ml-auto" />
                  )}
                </DropdownMenuItem>
              );
            })}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="gap-2 p-2 cursor-pointer rounded-lg">
              <Link
                href="/school/sessions"
                className="flex items-center gap-2"
                onClick={() => {
                  if (isMobile) setOpenMobile(false);
                }}
              >
                <div className="flex size-6 items-center justify-center rounded-md border border-border-subtle bg-surface text-muted-foreground shrink-0">
                  <Plus className="size-3.5" />
                </div>
                <div className="font-medium text-xs text-muted-foreground">
                  Manage / Add Sessions
                </div>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
