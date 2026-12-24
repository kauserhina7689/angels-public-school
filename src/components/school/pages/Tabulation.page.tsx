"use client";

import { useSearchParams } from "next/navigation";
import { TabulationTable } from "@/components/school/result/TabulationTable";
import ReportSelector from "@/components/school/result/resultSelector";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useClasses } from "@/features/class";
import { rankStudents, useTabulation } from "@/features/result";
import { AlertCircle } from "lucide-react";

export default function TabulationPage() {
  const searchParams = useSearchParams();
  const { data: classes = [], isLoading: isClassesLoading } = useClasses();

  const classId = classes.find((c) => c._id === searchParams.get("class_id"))
    ? searchParams.get("class_id")!
    : classes[0]?._id ?? "";

  const { data: tabulationData, isError, error, isLoading: isTabulationLoading } = useTabulation(classId);

  if (isError) {
    return (
      <div className="p-6 text-destructive flex items-center gap-2">
        <AlertCircle className="w-5 h-5" />
        {error?.message || "Failed to load academic tabulation"}
      </div>
    );
  }

  const activeClass = classes.find((c) => c._id === classId);
  const template = tabulationData?.template;
  const students = tabulationData?.students ?? [];
  const rankedStudents = rankStudents(students, template);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @md/main:gap-2.5 print:h-auto print:overflow-visible">
      <div className="print:hidden shrink-0">
        <PageHeader
          title="Academic Tabulation Register"
          description="Class examination result tabulation ledger and aggregate performance records"
        >
          <ReportSelector classes={classes} currentClass={classId} showPrint={true} />
        </PageHeader>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-4 @2xl/main:space-y-6 pr-0.5 print:overflow-visible print:h-auto print:flex-none">
        {isClassesLoading || isTabulationLoading ? (
          <div className="space-y-4">
            <Card className="border-border-subtle bg-card p-4 @2xl/main:p-6 space-y-3">
              <div className="flex justify-between items-center border-b border-border-subtle pb-3">
                <Skeleton className="h-5 w-52" />
                <Skeleton className="h-4 w-28" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-7 w-full" />
                <Skeleton className="h-7 w-full" />
                <Skeleton className="h-7 w-full" />
              </div>
            </Card>
          </div>
        ) : classes.length === 0 ? (
          <Card className="flex-1 min-h-0 border-dashed border-2 flex items-center justify-center p-8 text-center bg-card">
            <CardContent className="text-center py-6 text-muted-foreground text-xs @2xl/main:text-sm">
              No classes found for the active session. Add a class in Class Management first.
            </CardContent>
          </Card>
        ) : rankedStudents.length === 0 ? (
          <Card className="flex-1 min-h-0 border-dashed border-2 flex items-center justify-center p-8 text-center bg-card">
            <CardContent className="text-center py-6 text-muted-foreground text-xs @2xl/main:text-sm">
              No examination marks recorded for {activeClass?.class_name || "this class"} yet.
            </CardContent>
          </Card>
        ) : (
          <div id="printArea" className="space-y-4 @2xl/main:space-y-6 bg-background pb-6">
            <section className="w-full py-2 flex flex-wrap justify-between items-center gap-2 text-primary border-b border-border-subtle pb-2.5">
              <h1 className="text-base @2xl/main:text-lg font-bold">
                Academic Tabulation Sheet &mdash; {activeClass?.class_name || "Class"}
              </h1>
              <span className="text-xs text-muted-foreground">
                Total Enrolled Students: {rankedStudents.length}
              </span>
            </section>
            <div
              tabIndex={0}
              role="region"
              aria-label="Academic tabulation table"
              className="overflow-x-auto print:overflow-visible"
            >
              <TabulationTable students={rankedStudents} template={template} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
