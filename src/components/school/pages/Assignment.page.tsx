"use client";

import React, { useState, useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Calendar, Plus } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { useModal } from "@/stores/modal.store";
import { useAssignments } from "@/features/assignment";

export default function AssignmentsPage() {
  const { data: assignments = [], isLoading } = useAssignments();
  const { openModal } = useModal();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const totalPages = Math.max(1, Math.ceil(assignments.length / pageSize));

  const paginatedAssignments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return assignments.slice(start, start + pageSize);
  }, [assignments, currentPage, pageSize]);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @md/main:gap-2.5">
      <PageHeader
        title="Send Assignments"
        description="Post assignments to a selected class with title, description, and optional file attachments"
      >
        <Button size="sm" className="h-8 text-xs w-full @md/main:w-auto" onClick={() => openModal("assignment.create", {})}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Send Assignment
        </Button>
      </PageHeader>

      {isLoading ? (
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="border-border-subtle bg-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <Skeleton className="h-7 w-16 rounded-md" />
              </div>
              <div className="p-3 bg-surface rounded-xl border border-border-subtle space-y-2">
                <div className="flex gap-2 items-center">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-4 w-14 rounded-full" />
                </div>
                <Skeleton className="h-3 w-3/4" />
              </div>
            </Card>
          ))}
        </div>
      ) : assignments.length === 0 ? (
        <Card className="flex-1 min-h-0 border-dashed border-2 flex items-center justify-center p-8 text-center bg-card">
          <CardContent className="flex flex-col items-center text-muted-foreground text-center p-0">
            <FileText className="h-8 w-8 mb-2 opacity-40" />
            <p className="text-sm font-medium">No assignments posted yet</p>
            <p className="text-xs">Click &quot;Send Assignment&quot; to broadcast coursework to a class.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-3">
            {paginatedAssignments.map((group) => (
              <Card key={group._id} className="border-border-subtle bg-card">
                <CardHeader className="p-3.5 pb-2 @2xl/main:p-4 @2xl/main:pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="text-sm @2xl/main:text-base font-semibold text-foreground">
                        {group.class_name}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-1.5 mt-0.5 text-[11px] text-muted-foreground">
                        <Calendar className="w-3 h-3 shrink-0" />
                        Posted{" "}
                        {formatDistanceToNow(new Date(group.date), {
                          addSuffix: true,
                        })}
                      </CardDescription>
                    </div>
                    <Button
                      variant="soft-destructive"
                      size="sm"
                      className="h-7 text-xs shrink-0"
                      onClick={() => openModal("assignment.delete", { _id: group._id })}
                    >
                      Delete
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="p-3.5 pt-0 @2xl/main:p-4 @2xl/main:pt-0 space-y-3">
                  {group.assignments.map((assignment, i) => (
                    <div
                      key={i}
                      className="border border-border-subtle rounded-xl p-3 bg-surface flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-xs @2xl/main:text-sm font-semibold text-foreground">
                              {assignment.title}
                            </h3>
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                              {assignment.subject}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <p className="text-muted-foreground text-xs">
                        {assignment.description}
                      </p>

                      {assignment.file?.image_url && (
                        <div className="flex gap-2 pt-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() =>
                              window.open(assignment.file.image_url, "_blank")
                            }
                          >
                            <FileText className="w-3.5 h-3.5 mr-1.5" />
                            View File Attachment
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="border-border-subtle overflow-hidden shrink-0 mt-2">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[5, 10, 20]}
              totalItems={assignments.length}
              itemName="assignment posts"
              className="shrink-0"
            />
          </Card>
        </div>
      )}
    </div>
  );
}
