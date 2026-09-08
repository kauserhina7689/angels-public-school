import React from "react";
import { RankedStudent } from "@/features/result/utils.result";
import { getExamsForCategory, getExamLabel, getGradeFromPercentage, EXAMS_CONFIG, CLASS_CATEGORIES } from "@/config/exams.config";

interface Props {
  students: RankedStudent[];
  classCategory?: string;
}

export const TabulationTable: React.FC<Props> = ({ students, classCategory }) => {
  if (!students || students.length === 0) return null;

  const EXAM_CONFIG = getExamsForCategory(classCategory);
  const examTypes = Object.keys(EXAM_CONFIG);

  return (
    <div className="w-full space-y-8">
      {students.map((student) => {
        const subjects = Object.values(student.subjectMarks);
        
        let grandTotalObtained = 0;
        let grandTotalMax = 0;
        
        const config = EXAMS_CONFIG[(classCategory as keyof typeof EXAMS_CONFIG) || CLASS_CATEGORIES.STANDARD];
        
        subjects.forEach((subject) => {
          if (config.excludeGradeSubjectsFromTotal && subject.evaluationType === "grade") return;
          Object.values(subject.exam).forEach((exam) => {
            grandTotalObtained += exam.obtained;
            grandTotalMax += exam.max;
          });
        });

        return (
          <div key={student._id} className="border-2 border-border-subtle bg-white p-4 rounded shadow-sm break-inside-avoid">
            {/* Student Info Header */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm mb-4 bg-slate-50 p-3 border rounded">
              <div><span className="font-semibold text-muted-foreground text-xs">Name:</span> <br/>{student.name}</div>
              <div><span className="font-semibold text-muted-foreground text-xs">Roll No:</span> <br/>{student.rollnumber}</div>
              <div><span className="font-semibold text-muted-foreground text-xs">Father&apos;s Name:</span> <br/>{student.fatherName}</div>
              <div><span className="font-semibold text-muted-foreground text-xs">Mother&apos;s Name:</span> <br/>{student.motherName}</div>
              
              <div><span className="font-semibold text-muted-foreground text-xs">DOB:</span> <br/>{student.dob ? new Date(student.dob).toLocaleDateString() : 'N/A'}</div>
              <div><span className="font-semibold text-muted-foreground text-xs">Blood Group:</span> <br/>{student.bloodGroup || 'N/A'}</div>
              <div><span className="font-semibold text-muted-foreground text-xs">Contact:</span> <br/>{student.mobileNumber || 'N/A'}</div>
              <div>
                <span className="font-semibold text-muted-foreground text-xs">Attendance:</span> <br/>
                {student.attendance ? `${student.attendance.daysPresent} / ${student.attendance.totalWorkingDays} (${student.attendance.percentage.toFixed(1)}%)` : 'N/A'}
              </div>
            </div>

            {/* Marks Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse border border-border-subtle">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border p-2 text-left">Subject</th>
                    {examTypes.map((examType) => (
                      <React.Fragment key={examType}>
                        <th className="border p-2 text-center text-xs text-muted-foreground">Max</th>
                        <th className="border p-2 text-center">{getExamLabel(examType, classCategory)}</th>
                      </React.Fragment>
                    ))}
                    <th className="border p-2 text-center text-xs text-muted-foreground">Max Total</th>
                    <th className="border p-2 text-center">Total Obt.</th>
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((subject, idx) => {
                    let subTotal = 0;
                    let subMax = 0;
                    Object.values(subject.exam).forEach((exam) => {
                      subTotal += exam.obtained;
                      subMax += exam.max;
                    });

                    return (
                      <tr key={idx}>
                        <td className="border p-2 font-medium">{subject.subject_name.toUpperCase()}</td>
                        {examTypes.map((examType) => {
                          const exam = subject.exam[examType];
                          const displayMark = exam 
                            ? (subject.evaluationType === "grade" ? getGradeFromPercentage((exam.obtained / (exam.max || 1)) * 100) : exam.obtained)
                            : "-";
                          return (
                            <React.Fragment key={examType}>
                              <td className="border p-2 text-center text-muted-foreground">{exam?.max ?? "-"}</td>
                              <td className="border p-2 text-center font-bold">{displayMark}</td>
                            </React.Fragment>
                          );
                        })}
                        <td className="border p-2 text-center text-muted-foreground">
                          {subject.evaluationType === "grade" ? "—" : subMax}
                        </td>
                        <td className="border p-2 text-center font-bold">
                          {subject.evaluationType === "grade" ? getGradeFromPercentage(subMax > 0 ? (subTotal / subMax) * 100 : 0) : subTotal}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer Summary */}
            <div className="mt-4 flex justify-between items-center bg-slate-50 p-3 border rounded text-sm">
              <div className="font-semibold">
                Grand Total: <span className="text-primary">{grandTotalObtained} / {grandTotalMax}</span>
              </div>
              <div className="font-semibold">
                Percentage: <span className="text-primary">{student.percentage.toFixed(1)}%</span>
              </div>
              <div className="font-semibold">
                Rank: <span className="text-primary">{student.rank}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
