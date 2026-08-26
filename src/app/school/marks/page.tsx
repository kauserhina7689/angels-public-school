import MarkspageSelector from "@/components/school/buttons/MarkspageSelector";
import MarksPage from "@/components/school/pages/Marks.page";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/common/page-header";
import { getSessions } from "@/server/actions/admin/getdata";
import { getClasses } from "@/server/actions/school/getClasses";
import mongoose from "mongoose";
import { redirect } from "next/navigation";

export default async function MarksPageServer({
  searchParams,
}: {
  searchParams: Promise<{
    classname: string;
    subject: string;
    exam: string;
  }>;
}) {
  const sessions = await getSessions();

  if (sessions.sessions.length === 0)
    redirect("/school/sessions?message=Please create a session first");
  const classes = await getClasses();
  if (classes.length === 0)
    redirect(
      "/school/classes?message=Please add classes to the current session"
    );
  const params = await searchParams;
  const currentClass = mongoose.Types.ObjectId.isValid(params.classname)
    ? params.classname
    : "";

  const currentSubject = mongoose.Types.ObjectId.isValid(params.subject)
    ? params.subject
    : "";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Add/View Subject Marks"
        description="Record and edit student examination marks per class and subject"
      />
      <Card>
        <MarkspageSelector
          currentSubject={currentSubject}
          classes={classes}
          currentClass={currentClass}
        />
        <MarksPage />
      </Card>
    </div>
  );
}
