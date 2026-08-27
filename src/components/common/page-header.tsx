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
        "shrink-0 pb-3 border-b border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4",
        className
      )}
      {...props}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {showSidebarTrigger && (
          <SidebarTrigger className="-ml-1 h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground hover:bg-surface flex" />
        )}
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground truncate">
            {title}
          </h1>
          {description && (
            <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
              {description}
            </p>
          )}
        </div>
      </div>
      {children && (
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {children}
        </div>
      )}
    </div>
  );
}
