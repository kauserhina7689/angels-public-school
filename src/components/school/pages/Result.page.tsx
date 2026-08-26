"use client";

import { useSearchParams } from "next/navigation";
import ReportSelector from "@/components/school/result/resultSelector";
import StudentReportCard from "@/components/school/result/reportCard";
import { PageHeader } from "@/components/common/page-header";
import { useClasses } from "@/features/class";
import { rankStudents, useTabulation } from "@/features/result";

export default function ResultPage() {
  const searchParams = useSearchParams();
  const { data: classes = [] } = useClasses();

  const classId = classes.find((c) => c._id === searchParams.get("class_id"))
    ? searchParams.get("class_id")!
    : classes[0]?._id ?? "";

  const { data: tabulation = [], isError, error } = useTabulation(classId);

  if (isError) {
    return <div className="p-6">{error?.message}</div>;
  }

  const rankedStudents = rankStudents(tabulation).sort(
    (a, b) => Number(a.rollnumber) - Number(b.rollnumber)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Report Cards"
        description="Generate and view academic report cards by class"
      >
        <ReportSelector classes={classes} currentClass={classId} />
      </PageHeader>

      {/* REPORT CARDS */}
      <div id="printArea" className="space-y-8">
        {rankedStudents.map((student) => (
          <StudentReportCard key={student._id} student={student} />
        ))}
      </div>
    </div>
  );
}
