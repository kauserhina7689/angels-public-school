"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
} from "lucide-react";

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  pageSize?: number;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  totalItems: number;
  itemName?: string;
  className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  pageSize,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  totalItems,
  itemName = "items",
  className = "",
}: PaginationProps) {
  if (totalItems === 0) return null;

  const validCurrentPage = Math.min(Math.max(1, currentPage), Math.max(1, totalPages));
  const currentSize = pageSize || 10;
  const startItem = (validCurrentPage - 1) * currentSize + 1;
  const endItem = Math.min(validCurrentPage * currentSize, totalItems);

  // Generate page numbers with ellipses
  const getPageNumbers = () => {
    const pages: (number | "ellipsis")[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible + 2) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);

      if (validCurrentPage > 3) {
        pages.push("ellipsis");
      }

      const start = Math.max(2, validCurrentPage - 1);
      const end = Math.min(totalPages - 1, validCurrentPage + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (validCurrentPage < totalPages - 2) {
        pages.push("ellipsis");
      }

      pages.push(totalPages);
    }

    return pages;
  };

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border-subtle bg-surface/30 rounded-b-2xl text-xs text-muted-foreground ${className}`}
    >
      {/* Left: Item Range & Count */}
      <div className="flex items-center gap-2">
        <span>
          Showing <strong className="text-foreground font-semibold">{startItem}</strong> &ndash;{" "}
          <strong className="text-foreground font-semibold">{endItem}</strong> of{" "}
          <strong className="text-foreground font-semibold">{totalItems}</strong> {itemName}
        </span>
      </div>

      {/* Right: Controls & Navigation */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-4">
        {/* Page Size Selector */}
        {onPageSizeChange && (
          <div className="flex items-center gap-1.5">
            <span className="hidden md:inline text-muted-foreground">Rows per page:</span>
            <Select
              value={String(currentSize)}
              onValueChange={(val) => {
                onPageSizeChange(Number(val));
                onPageChange(1);
              }}
            >
              <SelectTrigger className="h-8 w-[72px] text-xs bg-card border-border-subtle">
                <SelectValue placeholder={String(currentSize)} />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((opt) => (
                  <SelectItem key={opt} value={String(opt)} className="text-xs">
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Page navigation buttons */}
        <div className="flex items-center gap-1">
          {/* First page */}
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 bg-card border-border-subtle shrink-0 hidden sm:flex"
            onClick={() => onPageChange(1)}
            disabled={validCurrentPage <= 1}
            title="First page"
          >
            <ChevronsLeft className="h-3.5 w-3.5" />
          </Button>

          {/* Previous page */}
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 bg-card border-border-subtle shrink-0"
            onClick={() => onPageChange(validCurrentPage - 1)}
            disabled={validCurrentPage <= 1}
            title="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>

          {/* Number buttons (desktop) */}
          <div className="hidden sm:flex items-center gap-1">
            {getPageNumbers().map((page, index) => {
              if (page === "ellipsis") {
                return (
                  <div
                    key={`ellipsis-${index}`}
                    className="h-8 w-8 flex items-center justify-center text-muted-foreground"
                  >
                    <MoreHorizontal className="h-3.5 w-3.5" />
                  </div>
                );
              }

              const isCurrent = page === validCurrentPage;
              return (
                <Button
                  key={page}
                  variant={isCurrent ? "default" : "outline"}
                  size="icon"
                  className={`h-8 w-8 text-xs font-semibold ${
                    isCurrent
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "bg-card border-border-subtle hover:bg-surface text-foreground"
                  }`}
                  onClick={() => onPageChange(page)}
                >
                  {page}
                </Button>
              );
            })}
          </div>

          {/* Mobile Current / Total Badge */}
          <span className="sm:hidden px-2 text-xs font-medium text-foreground">
            Page {validCurrentPage} of {Math.max(1, totalPages)}
          </span>

          {/* Next page */}
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 bg-card border-border-subtle shrink-0"
            onClick={() => onPageChange(validCurrentPage + 1)}
            disabled={validCurrentPage >= totalPages}
            title="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>

          {/* Last page */}
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 bg-card border-border-subtle shrink-0 hidden sm:flex"
            onClick={() => onPageChange(totalPages)}
            disabled={validCurrentPage >= totalPages}
            title="Last page"
          >
            <ChevronsRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
