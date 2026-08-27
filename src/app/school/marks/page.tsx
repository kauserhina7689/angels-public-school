import MarkspageSelector from "@/components/school/buttons/MarkspageSelector";
import MarksPage from "@/components/school/pages/Marks.page";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/common/page-header";
import { requireSessions } from "@/server/guards/require-sessions";
import mongoose from "mongoose";

export default async function MarksPageServer({
  searchParams,
}: {
  searchParams: Promise<{
    classname?: string;
    subject?: string;
    exam?: string;
  }>;
}) {
  await requireSessions();
  const params = await searchParams;
  const currentClass = params.classname && mongoose.Types.ObjectId.isValid(params.classname)
    ? params.classname
    : undefined;

  const currentSubject = params.subject && mongoose.Types.ObjectId.isValid(params.subject)
    ? params.subject
    : undefined;

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 sm:gap-2.5">
      <PageHeader
        title="Add/View Subject Marks"
        description="Record and edit student examination marks per class and subject"
      />
      <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs border-border-subtle bg-card">
        <MarkspageSelector
          currentSubject={currentSubject}
          currentClass={currentClass}
        />
        <MarksPage />
      </Card>
    </div>
  );
}
