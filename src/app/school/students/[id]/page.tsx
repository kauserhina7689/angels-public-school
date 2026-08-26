import StudentProfile from "@/components/school/pages/Student.info";
import React from "react";

async function StudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <StudentProfile id={id} />;
}

export default StudentPage;
