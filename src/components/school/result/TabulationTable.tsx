import React from "react";
import { RankedStudent } from "@/features/result/utils.result";
import {
  buildExamGroups,
  buildLegacyTemplateDTO,
  getGradeFromPercentage,
  getSortedTemplateExams,
  ResultTemplateDTO,
} from "@/config/exams.config";

interface Props {
  students: RankedStudent[];
  template?: ResultTemplateDTO | null;
}

export const TabulationTable: React.FC<Props> = ({ students, template }) => {
  if (!students || students.length === 0) return null;

  const activeTemplate = template ?? buildLegacyTemplateDTO("", "Standard");
  const exams = getSortedTemplateExams(activeTemplate);
  const includedKeySet = new Set(exams.filter((e) => e.includeInTotal !== false).map((e) => e.key));
  const { hasGroups, segments } = buildExamGroups(exams);
  const cols = activeTemplate.columns;
  const rules = activeTemplate.rules;
  const showGroupSubtotals = hasGroups && cols.showGroupSubtotals;
  const perExamColSpan = cols.showMaxMarksPerExam ? 2 : 1;

  return (
    <div className="w-full space-y-8">
      {students.map((student) => {
        const subjects = Object.values(student.subjectMarks);

        let grandTotalObtained = 0;
        let grandTotalMax = 0;

        subjects.forEach((subject) => {
          if (rules.excludeGradeSubjectsFromTotal && subject.evaluationType === "grade") return;
          Object.entries(subject.exam).forEach(([examKey, exam]) => {
            if (!includedKeySet.has(examKey) || exam.max === 0) return;
            grandTotalObtained += exam.obtained;
            grandTotalMax += exam.max;
          });
        });

        return (
          <div
            key={student._id}
            className="border-2 border-border-subtle bg-white p-4 rounded shadow-sm break-inside-avoid"
          >
            {/* Student Info Header */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm mb-4 bg-slate-50 p-3 border rounded">
              <div>
                <span className="font-semibold text-muted-foreground text-xs">Name:</span> <br />
                {student.name}
              </div>
              <div>
                <span className="font-semibold text-muted-foreground text-xs">Roll No:</span> <br />
                {student.rollnumber}
              </div>
              <div>
                <span className="font-semibold text-muted-foreground text-xs">Father&apos;s Name:</span> <br />
                {student.fatherName}
              </div>
              <div>
                <span className="font-semibold text-muted-foreground text-xs">Mother&apos;s Name:</span> <br />
                {student.motherName}
              </div>

              <div>
                <span className="font-semibold text-muted-foreground text-xs">DOB:</span> <br />
                {student.dob ? new Date(student.dob).toLocaleDateString() : "N/A"}
              </div>
              <div>
                <span className="font-semibold text-muted-foreground text-xs">Blood Group:</span> <br />
                {student.bloodGroup || "N/A"}
              </div>
              <div>
                <span className="font-semibold text-muted-foreground text-xs">Contact:</span> <br />
                {student.mobileNumber || "N/A"}
              </div>
              {cols.showAttendance && (
                <div>
                  <span className="font-semibold text-muted-foreground text-xs">Attendance:</span> <br />
                  {student.attendance
                    ? `${student.attendance.daysPresent} / ${student.attendance.totalWorkingDays} (${student.attendance.percentage.toFixed(1)}%)`
                    : "N/A"}
                </div>
              )}
            </div>

            {/* Marks Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse border border-border-subtle">
                <thead className="bg-slate-100">
                  {hasGroups && (
                    <tr>
                      <th className="border p-2 text-left" rowSpan={2}>
                        Subject
                      </th>
                      {segments.map((seg, sIdx) => {
                        if (seg.group) {
                          const span =
                            seg.exams.length * perExamColSpan + (showGroupSubtotals ? 1 : 0);
                          return (
                            <th
                              key={`${seg.group}-${sIdx}`}
                              colSpan={span}
                              className="border p-1.5 text-center text-xs font-bold bg-slate-200"
                            >
                              {seg.group}
                            </th>
                          );
                        }
                        const exam = seg.exams[0];
                        return (
                          <th
                            key={exam.key}
                            colSpan={perExamColSpan}
                            className="border p-2 text-center text-xs"
                          >
                            {exam.label}
                          </th>
                        );
                      })}
                      {cols.showSubjectTotal && (
                        <th className="border p-2 text-center text-xs" colSpan={cols.showMaxMarksPerExam ? 2 : 1} rowSpan={2}>
                          Total
                        </th>
                      )}
                      {cols.showSubjectGrade && (
                        <th className="border p-2 text-center text-xs" rowSpan={2}>
                          Grade
                        </th>
                      )}
                    </tr>
                  )}
                  <tr>
                    {!hasGroups && <th className="border p-2 text-left">Subject</th>}
                    {segments.map((seg, sIdx) => (
                      <React.Fragment key={`sub-${sIdx}`}>
                        {seg.exams.map((exam) => (
                          <React.Fragment key={exam.key}>
                            {cols.showMaxMarksPerExam && (
                              <th className="border p-2 text-center text-xs text-muted-foreground">
                                Max
                              </th>
                            )}
                            <th className="border p-2 text-center text-xs">
                              {hasGroups && seg.group ? exam.shortLabel || exam.label : exam.label}
                            </th>
                          </React.Fragment>
                        ))}
                        {seg.group && showGroupSubtotals && (
                          <th className="border p-2 text-center text-xs font-semibold bg-slate-200/60">
                            {seg.group} Total
                          </th>
                        )}
                      </React.Fragment>
                    ))}
                    {!hasGroups && cols.showSubjectTotal && (
                      <>
                        {cols.showMaxMarksPerExam && (
                          <th className="border p-2 text-center text-xs text-muted-foreground">
                            Max Total
                          </th>
                        )}
                        <th className="border p-2 text-center text-xs">Total Obt.</th>
                      </>
                    )}
                    {!hasGroups && cols.showSubjectGrade && (
                      <th className="border p-2 text-center text-xs">Grade</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((subject, idx) => {
                    let subTotal = 0;
                    let subMax = 0;
                    Object.entries(subject.exam).forEach(([examKey, exam]) => {
                      if (!includedKeySet.has(examKey) || exam.max === 0) return;
                      subTotal += exam.obtained;
                      subMax += exam.max;
                    });
                    const subPct = subMax > 0 ? (subTotal / subMax) * 100 : 0;

                    return (
                      <tr key={idx}>
                        <td className="border p-2 font-medium">
                          {subject.subject_name.toUpperCase()}
                        </td>
                        {segments.map((seg, sIdx) => {
                          let grpObt = 0;
                          let grpMax = 0;
                          return (
                            <React.Fragment key={`row-${idx}-${sIdx}`}>
                              {seg.exams.map((examDef) => {
                                const exam = subject.exam[examDef.key];
                                const isNotApplicable = exam?.max === 0;
                                if (exam && !isNotApplicable && examDef.includeInTotal !== false) {
                                  grpObt += exam.obtained;
                                  grpMax += exam.max;
                                }
                                const displayMark =
                                  exam && !isNotApplicable
                                    ? subject.evaluationType === "grade"
                                      ? getGradeFromPercentage(
                                          (exam.obtained / (exam.max || 1)) * 100,
                                          rules.gradingScale
                                        )
                                      : exam.obtained
                                    : "—";
                                return (
                                  <React.Fragment key={examDef.key}>
                                    {cols.showMaxMarksPerExam && (
                                      <td className="border p-2 text-center text-muted-foreground">
                                        {isNotApplicable ? "—" : exam?.max ?? "-"}
                                      </td>
                                    )}
                                    <td className="border p-2 text-center font-bold">{displayMark}</td>
                                  </React.Fragment>
                                );
                              })}
                              {seg.group && showGroupSubtotals && (
                                <td className="border p-2 text-center font-semibold bg-slate-50">
                                  {subject.evaluationType === "grade"
                                    ? getGradeFromPercentage(
                                        grpMax > 0 ? (grpObt / grpMax) * 100 : 0,
                                        rules.gradingScale
                                      )
                                    : `${grpObt}${cols.showMaxMarksPerExam ? `/${grpMax}` : ""}`}
                                </td>
                              )}
                            </React.Fragment>
                          );
                        })}
                        {cols.showSubjectTotal && (
                          <>
                            {cols.showMaxMarksPerExam && (
                              <td className="border p-2 text-center text-muted-foreground">
                                {subject.evaluationType === "grade" ? "—" : subMax}
                              </td>
                            )}
                            <td className="border p-2 text-center font-bold">
                              {subject.evaluationType === "grade"
                                ? getGradeFromPercentage(subPct, rules.gradingScale)
                                : subTotal}
                            </td>
                          </>
                        )}
                        {cols.showSubjectGrade && (
                          <td className="border p-2 text-center font-semibold">
                            {getGradeFromPercentage(subPct, rules.gradingScale)}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer Summary */}
            <div className="mt-4 flex justify-between items-center bg-slate-50 p-3 border rounded text-sm">
              <div className="font-semibold">
                Grand Total:{" "}
                <span className="text-primary">
                  {grandTotalObtained} / {grandTotalMax}
                </span>
              </div>
              <div className="font-semibold">
                Percentage:{" "}
                <span className="text-primary">{student.percentage.toFixed(1)}%</span>
              </div>
              {cols.showPosition && (
                <div className="font-semibold">
                  Rank: <span className="text-primary">{student.rank}</span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
