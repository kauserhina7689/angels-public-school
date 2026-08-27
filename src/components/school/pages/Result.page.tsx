"use client";

import { useSearchParams } from "next/navigation";
import ReportSelector from "@/components/school/result/resultSelector";
import StudentReportCard from "@/components/school/result/reportCard";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useClasses } from "@/features/class";
import { rankStudents, useTabulation } from "@/features/result";
import { AlertCircle } from "lucide-react";

export default function ResultPage() {
  const searchParams = useSearchParams();
  const { data: classes = [], isLoading: isClassesLoading } = useClasses();

  const classId = classes.find((c) => c._id === searchParams.get("class_id"))
    ? searchParams.get("class_id")!
    : classes[0]?._id ?? "";

  const { data: tabulation = [], isError, error, isLoading: isTabulationLoading } = useTabulation(classId);

  if (isError) {
    return (
      <div className="p-6 text-destructive flex items-center gap-2">
        <AlertCircle className="w-5 h-5" />
        {error?.message || "Failed to load report cards"}
      </div>
    );
  }

  const activeClass = classes.find((c) => c._id === classId);
  const rankedStudents = rankStudents(tabulation, activeClass?.category).sort(
    (a, b) => Number(a.rollnumber) - Number(b.rollnumber)
  );

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 sm:gap-2.5">
      <PageHeader
        title="Student Report Cards"
        description="Generate and view academic report cards by class"
      >
        <ReportSelector classes={classes} currentClass={classId} />
      </PageHeader>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-4 sm:space-y-6 pr-0.5">
        {/* Loading & Empty State handling */}
        {isClassesLoading || isTabulationLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <Card key={i} className="border-border-subtle bg-card p-4 sm:p-6 space-y-3">
                <div className="flex justify-between items-center border-b border-border-subtle pb-3">
                  <div className="space-y-1">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-7 w-full" />
                  <Skeleton className="h-7 w-full" />
                  <Skeleton className="h-7 w-full" />
                </div>
              </Card>
            ))}
          </div>
        ) : classes.length === 0 ? (
          <Card className="flex-1 min-h-0 border-dashed border-2 flex items-center justify-center p-8 text-center bg-card">
            <CardContent className="text-center py-6 text-muted-foreground text-xs sm:text-sm">
              No classes found for the active session. Add a class in Class Management first.
            </CardContent>
          </Card>
        ) : rankedStudents.length === 0 ? (
          <Card className="flex-1 min-h-0 border-dashed border-2 flex items-center justify-center p-8 text-center bg-card">
            <CardContent className="text-center py-6 text-muted-foreground text-xs sm:text-sm">
              No student marks recorded for this class yet. Enter marks in{" "}
              <strong className="text-foreground">Academics &gt; Marks</strong> to generate report cards.
            </CardContent>
          </Card>
        ) : (
          /* REPORT CARDS */
          <div id="printArea" className="space-y-6 pb-6">
            {rankedStudents.map((student) => (
              <StudentReportCard key={student._id} student={student} classCategory={activeClass?.category} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
