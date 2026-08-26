"use client";

import { useSearchParams } from "next/navigation";
import PrintButton from "@/components/common/PrintButton";
import StudentReportCard from "@/components/school/result/reportCard";
import { PageHeader } from "@/components/common/page-header";
import { rankStudents, useTabulation } from "@/features/result";

export default function TabulationPage() {
  const searchParams = useSearchParams();
  const classId = searchParams.get("class_id") || "";

  const { data: tabulation = [], isError, error } = useTabulation(classId);

  if (isError) return <>{error?.message}</>;

  const rankedStudents = rankStudents(tabulation);

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <PageHeader
          title="Academic Tabulation Register"
          description="Class examination result tabulation ledger"
        >
          <PrintButton>Print All Tabulations</PrintButton>
        </PageHeader>
      </div>

      <div id="printArea" className="space-y-8 bg-background">
        <section className="w-full py-2 flex justify-between items-center text-primary">
          <h1 className="text-2xl font-extrabold">Academic Tabulation Sheet</h1>
        </section>
        {rankedStudents.map((student) => (
          <StudentReportCard key={student._id} student={student} />
        ))}
      </div>
    </div>
  );
}
