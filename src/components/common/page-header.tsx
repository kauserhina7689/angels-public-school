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
        "sticky top-0 z-30 bg-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/85 -mt-4 md:-mt-5 lg:-mt-6 -mx-4 md:-mx-6 lg:-mx-8 px-4 md:px-6 lg:px-8 pt-4 md:pt-5 lg:pt-6 pb-4 border-b border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs mb-6",
        className
      )}
      {...props}
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        {showSidebarTrigger && (
          <SidebarTrigger className="-ml-1 h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground hover:bg-surface" />
        )}
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground truncate">
            {title}
          </h1>
          {description && (
            <p className="text-xs text-muted-foreground mt-0.5 break-words">
              {description}
            </p>
          )}
        </div>
      </div>
      {children && (
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-start sm:justify-end">
          {children}
        </div>
      )}
    </div>
  );
}
