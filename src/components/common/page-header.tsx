"use client";

import * as React from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

export interface PageHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
  children?: React.ReactNode;
  showSidebarTrigger?: boolean;
}

export function PageHeader({
  title,
  description,
  children,
  showSidebarTrigger = true,
  className,
  ...props
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "shrink-0 pb-3 border-b border-border-subtle flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-2.5 @2xl/main:gap-4",
        className
      )}
      {...props}
    >
      <div className="flex items-start @2xl/main:items-center gap-2.5 min-w-0">
        {showSidebarTrigger && (
          <SidebarTrigger className="-ml-1 h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground hover:bg-surface flex" />
        )}
        <div className="min-w-0 space-y-0.5">
          <h1 className="text-lg @2xl/main:text-xl font-bold tracking-tight text-foreground leading-snug break-words">
            {title}
          </h1>
          {description && (
            <p className="text-[11px] @2xl/main:text-xs text-muted-foreground leading-relaxed">
              {description}
            </p>
          )}
        </div>
      </div>
      {children && (
        <div className="flex items-center gap-2 flex-wrap @2xl/main:justify-end min-w-0 shrink-0">
          {children}
        </div>
      )}
    </div>
  );
}
