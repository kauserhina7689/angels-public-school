"use client";

import React, { useState } from "react";
import { studentResultType } from "@/types/school";
import {
  buildExamGroups,
  buildLegacyTemplateDTO,
  getGradeFromPercentage,
  getSortedTemplateExams,
  ResultTemplateDTO,
} from "@/config/exams.config";
import Image from "next/image";

interface Props {
  student: studentResultType;
  template?: ResultTemplateDTO | null;
  sessionName?: string;
}

interface SubjectTotals {
  totalObtained: number;
  totalMax: number;
  percentage: string;
}

interface ExamTotal {
  obtained: number;
  max: number;
  percentage: string;
}

const StudentReportCard: React.FC<Props> = ({ student, template, sessionName }) => {
  const [remarks, setRemarks] = useState<string>(
    "Good academic performance. Shows consistent effort and improvement."
  );
  const [isEditingRemarks, setIsEditingRemarks] = useState(false);

  const activeTemplate = template ?? buildLegacyTemplateDTO("", "Standard");
  const exams = getSortedTemplateExams(activeTemplate);
  const includedKeySet = new Set(exams.filter((e) => e.includeInTotal !== false).map((e) => e.key));
  const { hasGroups, segments } = buildExamGroups(exams);
  const cols = activeTemplate.columns;
  const rules = activeTemplate.rules;
  const showGroupSubtotals = hasGroups && cols.showGroupSubtotals;
  const perExamColSpan = cols.showMaxMarksPerExam ? 2 : 1;

  // ---------------- SUBJECT TOTAL ----------------
  const calculateSubjectTotal = (
    subject: studentResultType["subjectMarks"][string]
  ): SubjectTotals => {
    let totalObtained = 0;
    let totalMax = 0;

    Object.entries(subject.exam).forEach(([examKey, exam]) => {
      if (!includedKeySet.has(examKey) || exam.max === 0) return;
      totalObtained += exam.obtained;
      totalMax += exam.max;
    });

    return {
      totalObtained,
      totalMax,
      percentage: totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(1) : "0.0",
    };
  };

  // ---------------- GRAND TOTAL ----------------
  const calculateGrandTotal = (): SubjectTotals => {
    let totalObtained = 0;
    let totalMax = 0;

    Object.values(student.subjectMarks).forEach((subject) => {
      if (rules.excludeGradeSubjectsFromTotal && subject.evaluationType === "grade") return;
      Object.entries(subject.exam).forEach(([examKey, exam]) => {
        if (!includedKeySet.has(examKey) || exam.max === 0) return;
        totalObtained += exam.obtained;
        totalMax += exam.max;
      });
    });

    return {
      totalObtained,
      totalMax,
      percentage: totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(2) : "0.00",
    };
  };

  // ---------------- EXAM TOTALS ----------------
  const calculateExamTotals = (): Record<string, ExamTotal> => {
    const totals: Record<string, ExamTotal> = {};

    exams.forEach((examDef) => {
      let obtained = 0;
      let max = 0;

      Object.values(student.subjectMarks).forEach((subject) => {
        if (rules.excludeGradeSubjectsFromTotal && subject.evaluationType === "grade") return;
        const entry = subject.exam[examDef.key];
        if (entry && entry.max > 0) {
          obtained += entry.obtained;
          max += entry.max;
        }
      });

      totals[examDef.key] = {
        obtained,
        max,
        percentage: max > 0 ? ((obtained / max) * 100).toFixed(1) : "0.0",
      };
    });

    return totals;
  };

  const grandTotal = calculateGrandTotal();
  const examTotals = calculateExamTotals();
  const passThreshold = rules.passPercentage ?? 33;
  const isPass = Number(grandTotal.percentage) >= passThreshold;

  const capitalizeWords = (str: string) => {
    if (!str) return "—";
    return str.replace(/\b\w/g, (char) => char.toUpperCase());
  };

  return (
    <div className="w-[210mm] outline-4 relative z-10 font-sans min-h-[297mm] mx-auto bg-white p-6 text-[12px] leading-tight break-after-page print:border-none">
      {/* ================= SCHOOL HEADER TABLE ================= */}
      <table className="w-full border-collapse border-8 border-red-700 border-b-0 z-10">
        <tbody>
          <tr>
            <td className="w-24 align-middle border border-black p-2 text-center">
              <div className="h-20 relative flex items-center justify-center text-xs text-gray-400">
                <Image
                  className="object-contain"
                  src={"/logo.png"}
                  alt={student.name}
                  fill
                />
              </div>
            </td>

            <td className="border border-black p-3 text-center">
              <h1 className="text-3xl font-bold text-red-700 uppercase tracking-wide">
                ANGELS PUBLIC SCHOOL
              </h1>
              <p className="text-xs text-red-700 mt-1"></p>
              <p className="text-xs text-red-700">UDISE: 09031001737</p>
              <p className="text-xs text-red-700">
                MOHL. PREM NAGAR JALALABAD, DIST. BIJNOR, UTTAR PRADESH
              </p>
              <p className="text-xs text-red-700">
                +91-8273806070 | +91-8445533338
              </p>
            </td>

            <td className="w-24 align-middle border border-black p-2 text-center"></td>
          </tr>
        </tbody>
      </table>

      {/* ================= REPORT TITLE ================= */}
      <table className="w-full border-collapse border-8 border-red-700 border-y-0 z-10">
        <tbody>
          <tr>
            <td className="border border-black p-2 text-center border-t-0">
              <h2 className="text-base font-bold uppercase tracking-wider">
                ACADEMIC RECORD
              </h2>
              <p className="text-xs text-gray-600">
                ACADEMIC SESSION: {sessionName || "—"}
              </p>
            </td>
          </tr>
        </tbody>
      </table>

      {/* ================= STUDENT INFORMATION ================= */}
      <table className="w-full border-collapse z-10 border-8 border-red-700 border-y-0">
        <tbody>
          <tr>
            <td className="border border-black p-2 align-top border-t-0">
              <table className="w-full text-xs border-collapse">
                <tbody>
                  <tr>
                    <td className="py-1 font-semibold w-28">STUDENT NAME:</td>
                    <td className="py-1">{capitalizeWords(student.name || "—")}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold">FATHER&apos;S NAME:</td>
                    <td className="py-1">{capitalizeWords(student.fatherName || "—")}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold">MOTHER&apos;S NAME:</td>
                    <td className="py-1">{capitalizeWords(student.motherName || "—")}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold">DATE OF BIRTH:</td>
                    <td className="py-1">
                      {student.dob ? new Date(student.dob).toLocaleDateString("en-IN") : "—"}
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>

            <td className="border border-black p-2 align-top border-t-0">
              <table className="w-full text-xs border-collapse">
                <tbody>
                  <tr>
                    <td className="py-1 font-semibold w-28">ROLL NUMBER:</td>
                    <td className="py-1">{student.rollnumber || "—"}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold">ADMISSION NO:</td>
                    <td className="py-1">{student.serialNumber || "—"}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold">CLASS:</td>
                    <td className="py-1 font-medium">
                      {capitalizeWords(student.class_name || "—")}
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>

            <td className="border border-black p-2 align-top border-t-0">
              <table className="w-full text-xs border-collapse">
                <tbody>
                  <tr>
                    <td className="py-1 font-semibold w-28">MOBILE NUMBER:</td>
                    <td className="py-1">{student.mobileNumber || "—"}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold">BLOOD GROUP:</td>
                    <td className="py-1">
                      {student.bloodGroup ? student.bloodGroup.toUpperCase() : "—"}
                    </td>
                  </tr>
                  <tr className="items-start">
                    <td className="py-1 font-semibold align-top">ADDRESS:</td>
                    <td className="py-1 break-words">
                      {capitalizeWords(student.address || "—")}
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>

      {/* ================= SCHOLASTIC PERFORMANCE TABLE ================= */}
      <table className="w-full border-collapse text-xs z-10 border-8 border-red-700 border-y-0">
        <thead>
          {hasGroups && (
            <tr>
              <th
                className="border border-black p-2 text-left font-semibold border-t-0"
                rowSpan={cols.showMaxMarksPerExam ? 3 : 2}
              >
                SUBJECT
              </th>
              {segments.map((seg, sIdx) => {
                if (seg.group) {
                  const span = seg.exams.length * perExamColSpan + (showGroupSubtotals ? 1 : 0);
                  return (
                    <th
                      key={`grp-${sIdx}`}
                      colSpan={span}
                      className="border border-black p-1.5 text-center font-bold border-t-0 bg-gray-100"
                    >
                      {seg.group.toUpperCase()}
                    </th>
                  );
                }
                return (
                  <th
                    key={`ung-${seg.exams[0].key}`}
                    colSpan={perExamColSpan}
                    rowSpan={cols.showMaxMarksPerExam ? 2 : 1}
                    className="border border-black p-2 text-center font-semibold border-t-0"
                  >
                    {(seg.exams[0].shortLabel || seg.exams[0].label).toUpperCase()}
                  </th>
                );
              })}
              {cols.showSubjectTotal && (
                <th
                  className="border border-black p-2 text-center font-semibold border-t-0"
                  colSpan={cols.showMaxMarksPerExam ? 2 : 1}
                  rowSpan={cols.showMaxMarksPerExam ? 2 : 1}
                >
                  TOTAL
                </th>
              )}
              {cols.showSubjectGrade && (
                <th
                  className="border border-black p-2 text-center font-semibold border-t-0"
                  rowSpan={cols.showMaxMarksPerExam ? 3 : 2}
                >
                  GRADE
                </th>
              )}
            </tr>
          )}
          <tr>
            {!hasGroups && (
              <th className="border border-black p-2 text-left font-semibold border-t-0">
                SUBJECT
              </th>
            )}
            {segments.map((seg, sIdx) => (
              <React.Fragment key={`hdr-${sIdx}`}>
                {seg.exams.map((examDef) => {
                  if (hasGroups && !seg.group) return null;
                  return (
                    <th
                      key={examDef.key}
                      className="border border-black p-2 text-center font-semibold border-t-0"
                      colSpan={perExamColSpan}
                    >
                      {(hasGroups ? examDef.shortLabel || examDef.label : examDef.label).toUpperCase()}
                    </th>
                  );
                })}
                {seg.group && showGroupSubtotals && (
                  <th
                    className="border border-black p-1 text-center font-semibold text-[10px] border-t-0 bg-gray-50"
                    rowSpan={cols.showMaxMarksPerExam ? 2 : 1}
                  >
                    SUB
                    <br />
                    TOT
                  </th>
                )}
              </React.Fragment>
            ))}
            {!hasGroups && cols.showSubjectTotal && (
              <th
                className="border border-black p-2 text-center font-semibold border-t-0"
                colSpan={cols.showMaxMarksPerExam ? 2 : 1}
              >
                TOTAL
              </th>
            )}
            {!hasGroups && cols.showSubjectGrade && (
              <th
                className="border border-black p-2 text-center font-semibold border-t-0"
                rowSpan={cols.showMaxMarksPerExam ? 2 : 1}
              >
                GRADE
              </th>
            )}
          </tr>
          {cols.showMaxMarksPerExam && (
            <tr>
              {!hasGroups && (
                <th className="border border-black p-1 text-[10px] font-semibold text-left"></th>
              )}
              {exams.map((examDef) => (
                <React.Fragment key={`mm-${examDef.key}`}>
                  <th className="border border-black p-1 text-center text-[10px] font-semibold">
                    MAX
                  </th>
                  <th className="border border-black p-1 text-center text-[10px] font-semibold">
                    OBT
                  </th>
                </React.Fragment>
              ))}
              {cols.showSubjectTotal && (
                <>
                  <th className="border border-black p-1 text-center text-[10px] font-semibold">
                    MAX
                  </th>
                  <th className="border border-black p-1 text-center text-[10px] font-semibold">
                    OBT
                  </th>
                </>
              )}
            </tr>
          )}
        </thead>
        <tbody>
          {Object.entries(student.subjectMarks).map(([key, subject]) => {
            const totals = calculateSubjectTotal(subject);
            return (
              <tr key={key}>
                <td className="border border-black p-2 font-medium">
                  {subject.subject_name.toUpperCase()}
                </td>
                {segments.map((seg, sIdx) => {
                  let grpObt = 0;
                  let grpMax = 0;
                  return (
                    <React.Fragment key={`${key}-seg-${sIdx}`}>
                      {seg.exams.map((examDef) => {
                        const entry = subject.exam[examDef.key];
                        const isNotApplicable = entry?.max === 0;
                        if (entry && !isNotApplicable && examDef.includeInTotal !== false) {
                          grpObt += entry.obtained;
                          grpMax += entry.max;
                        }
                        return (
                          <React.Fragment key={`${key}-${examDef.key}`}>
                            {cols.showMaxMarksPerExam && (
                              <td className="border border-black p-2 text-center">
                                {isNotApplicable ? "—" : entry?.max ?? "-"}
                              </td>
                            )}
                            <td className="border border-black p-2 text-center font-bold">
                              {!isNotApplicable && entry?.obtained !== undefined
                                ? subject.evaluationType === "grade"
                                  ? getGradeFromPercentage(
                                      (entry.obtained / (entry.max || 1)) * 100,
                                      rules.gradingScale
                                    )
                                  : entry.obtained
                                : "—"}
                            </td>
                          </React.Fragment>
                        );
                      })}
                      {seg.group && showGroupSubtotals && (
                        <td className="border border-black p-2 text-center font-semibold bg-gray-50">
                          {subject.evaluationType === "grade"
                            ? getGradeFromPercentage(
                                grpMax > 0 ? (grpObt / grpMax) * 100 : 0,
                                rules.gradingScale
                              )
                            : grpObt}
                        </td>
                      )}
                    </React.Fragment>
                  );
                })}
                {cols.showSubjectTotal && (
                  <>
                    {cols.showMaxMarksPerExam && (
                      <td className="border border-black p-2 text-center">
                        {subject.evaluationType === "grade" ? "—" : totals.totalMax}
                      </td>
                    )}
                    <td className="border border-black p-2 text-center font-semibold">
                      {subject.evaluationType === "grade"
                        ? getGradeFromPercentage(Number(totals.percentage), rules.gradingScale)
                        : totals.totalObtained}
                    </td>
                  </>
                )}
                {cols.showSubjectGrade && (
                  <td className="border border-black p-2 text-center font-semibold">
                    {getGradeFromPercentage(Number(totals.percentage), rules.gradingScale)}
                  </td>
                )}
              </tr>
            );
          })}

          {/* Grand Total Row */}
          {cols.showExamTotalsRow && (
            <tr className="font-bold">
              <td className="border border-black p-2">GRAND TOTAL</td>
              {segments.map((seg, sIdx) => {
                let grpObt = 0;
                let grpMax = 0;
                return (
                  <React.Fragment key={`gt-seg-${sIdx}`}>
                    {seg.exams.map((examDef) => {
                      if (examDef.includeInTotal !== false) {
                        grpObt += examTotals[examDef.key].obtained;
                        grpMax += examTotals[examDef.key].max;
                      }
                      return (
                        <React.Fragment key={`gt-${examDef.key}`}>
                          {cols.showMaxMarksPerExam && (
                            <td className="border text-red-500 border-black p-2 text-center">
                              {examTotals[examDef.key].max}
                            </td>
                          )}
                          <td className="border border-black text-red-500 p-2 text-center">
                            {examTotals[examDef.key].obtained}
                          </td>
                        </React.Fragment>
                      );
                    })}
                    {seg.group && showGroupSubtotals && (
                      <td className="border border-black text-red-500 p-2 text-center bg-gray-50">
                        {grpObt}
                        {cols.showMaxMarksPerExam ? `/${grpMax}` : ""}
                      </td>
                    )}
                  </React.Fragment>
                );
              })}
              {cols.showSubjectTotal && (
                <>
                  {cols.showMaxMarksPerExam && (
                    <td className="border border-black text-red-500 p-2 text-center">
                      {grandTotal.totalMax}
                    </td>
                  )}
                  <td className="border border-black text-red-500 p-2 text-center">
                    {grandTotal.totalObtained}
                  </td>
                </>
              )}
              {cols.showSubjectGrade && (
                <td className="border border-black text-red-500 p-2 text-center">
                  {getGradeFromPercentage(Number(grandTotal.percentage), rules.gradingScale)}
                </td>
              )}
            </tr>
          )}

          {/* Percentage Row */}
          {cols.showExamPercentageRow && (
            <tr>
              <td className="border border-black p-2 font-semibold text-xs">PERCENTAGE (%)</td>
              {segments.map((seg, sIdx) => {
                let grpObt = 0;
                let grpMax = 0;
                return (
                  <React.Fragment key={`pct-seg-${sIdx}`}>
                    {seg.exams.map((examDef) => {
                      if (examDef.includeInTotal !== false) {
                        grpObt += examTotals[examDef.key].obtained;
                        grpMax += examTotals[examDef.key].max;
                      }
                      return (
                        <td
                          key={`${examDef.key}-percentage`}
                          colSpan={perExamColSpan}
                          className="border text-red-500 border-black p-2 text-right font-medium"
                        >
                          {examTotals[examDef.key].percentage}%
                        </td>
                      );
                    })}
                    {seg.group && showGroupSubtotals && (
                      <td className="border text-red-500 border-black p-2 text-right font-medium bg-gray-50">
                        {grpMax > 0 ? ((grpObt / grpMax) * 100).toFixed(1) : "0.0"}%
                      </td>
                    )}
                  </React.Fragment>
                );
              })}
              {cols.showSubjectTotal && (
                <td
                  colSpan={cols.showMaxMarksPerExam ? 2 : 1}
                  className="border text-red-500 border-black p-2 text-right font-semibold"
                >
                  {grandTotal.percentage}%
                </td>
              )}
              {cols.showSubjectGrade && <td className="border border-black p-2"></td>}
            </tr>
          )}
        </tbody>
      </table>

      {/* ================= RESULT & ATTENDANCE TABLE ================= */}
      <table className="w-full border-collapse z-10 border-8 border-red-700 border-y-0">
        <tbody>
          <tr>
            <th
              className={`border border-black p-2 text-left font-semibold border-t-0 ${
                cols.showAttendance ? "w-1/2" : "w-full"
              }`}
            >
              RESULT SUMMARY
            </th>
            {cols.showAttendance && (
              <th className="border border-black p-2 text-left font-semibold w-1/2 border-t-0">
                ATTENDANCE RECORD
              </th>
            )}
          </tr>
          <tr>
            <td className="border border-black p-2 align-top">
              <table className="w-full text-xs border-collapse">
                <tbody>
                  <tr>
                    <td className="py-1 font-semibold w-36">OVERALL PERCENTAGE:</td>
                    <td className="py-1 text-red-500 font-bold">{grandTotal.percentage}%</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold">RESULT:</td>
                    <td className="py-1">
                      <span className={`font-bold ${isPass ? "text-green-700" : "text-red-700"}`}>
                        {isPass ? "PASS" : "FAIL"}
                      </span>
                      {!isPass && (
                        <span className="text-red-500 ml-2">(BELOW {passThreshold}%)</span>
                      )}
                    </td>
                  </tr>
                  {cols.showPosition && (
                    <tr>
                      <td className="py-1 font-semibold">POSITION:</td>
                      <td className="py-1 font-bold text-red-500">
                        {student.rank === 1
                          ? "1st"
                          : student.rank === 2
                          ? "2nd"
                          : student.rank === 3
                          ? "3rd"
                          : isPass
                          ? "Passed"
                          : "—"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </td>
            {cols.showAttendance && (
              <td className="border border-black p-2 align-top">
                <table className="w-full text-xs border-collapse">
                  <tbody>
                    <tr>
                      <td className="py-1 font-semibold w-32">TOTAL WORKING DAYS:</td>
                      <td className="py-1 text-red-500">
                        {student.attendance?.totalWorkingDays ?? 0}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 font-semibold">DAYS PRESENT:</td>
                      <td className="py-1 text-red-500">
                        {student.attendance?.daysPresent ?? 0}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 font-semibold">ATTENDANCE %:</td>
                      <td className="py-1 font-bold text-red-500">
                        {student.attendance?.percentage?.toFixed(1) ?? "0.0"}%
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            )}
          </tr>
        </tbody>
      </table>

      {/* ================= REMARKS TABLE ================= */}
      {cols.showRemarks && (
        <table className="w-full border-collapse z-10 border-8 border-red-700 border-y-0">
          <tbody>
            <tr>
              <th className="border border-black p-2 text-left font-semibold border-t-0">
                TEACHER&apos;S REMARKS :{" "}
                <span className="text-xs italic text-gray-700">
                  {remarks || "NO REMARKS PROVIDED"}
                </span>
                <button
                  onClick={() => setIsEditingRemarks(!isEditingRemarks)}
                  className="ml-2 text-[10px] border border-black px-2 py-0.5 rounded hover:bg-gray-50 print:hidden"
                >
                  {isEditingRemarks ? "SAVE" : "EDIT"}
                </button>
              </th>
            </tr>
            {isEditingRemarks && (
              <tr>
                <td className="border border-black p-3 border-t-0">
                  <div>
                    <textarea
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      className="w-full border border-black rounded p-2 text-xs"
                      rows={3}
                      placeholder="ENTER REMARKS ABOUT STUDENT'S PERFORMANCE..."
                    />
                    <div className="mt-2">
                      <p className="text-[10px] text-gray-500 mb-1">QUICK SUGGESTIONS:</p>
                      <div className="flex flex-wrap gap-1">
                        {[
                          "Excellent performance! Keep it up.",
                          "Good academic record. Needs to participate more.",
                          "Satisfactory performance. Can improve with effort.",
                          "Needs improvement in core subjects.",
                          "Outstanding achievement! A role model.",
                          "Regular and hardworking student.",
                          "Shows great improvement this term.",
                        ].map((suggestion) => (
                          <button
                            key={suggestion}
                            onClick={() => setRemarks(suggestion)}
                            className="text-[10px] border border-black hover:bg-gray-50 px-2 py-0.5 rounded"
                          >
                            {suggestion.toUpperCase().substring(0, 30)}...
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}

      {/* ================= SIGNATURE TABLE ================= */}
      <table className="w-full border-collapse z-10 border-8 border-red-700 border-t-0">
        <tbody>
          <tr>
            <td className="border border-black p-3 text-center w-1/3 border-t-0">
              <div className="border-t border-black pt-1 mt-4 w-32 mx-auto"></div>
              <p className="text-xs font-semibold mt-1">CLASS TEACHER</p>
              <p className="text-[10px] text-gray-500">(SIGNATURE & STAMP)</p>
            </td>
            <td className="border border-black p-3 text-center w-1/3 border-t-0">
              <div className="border-t border-black pt-1 mt-4 w-32 mx-auto"></div>
              <p className="text-xs font-semibold mt-1">PARENT/GUARDIAN</p>
              <p className="text-[10px] text-gray-500">(SIGNATURE)</p>
            </td>
            <td className="border border-black p-3 text-center w-1/3 border-t-0">
              <div className="border-t border-black pt-1 mt-4 w-32 mx-auto"></div>
              <p className="text-xs font-semibold mt-1">PRINCIPAL</p>
              <p className="text-[10px] text-gray-500">(MRS. HINA KAUSER)</p>
            </td>
          </tr>
        </tbody>
      </table>

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
        <div className="relative w-125 aspect-square opacity-10">
          <Image className="object-contain" src={"/logo.png"} alt={student.name} fill />
        </div>
      </div>
    </div>
  );
};

export default StudentReportCard;
