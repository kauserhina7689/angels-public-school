"use client";
import * as React from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { PageHeader } from "@/components/common/page-header";
import { usePopulatedClasses } from "@/features/class";
import { useHolidays } from "@/features/holiday";
import { useDailyAttendance, useMarkAttendance } from "@/features/attendance";
import type { AttendanceEntry } from "@/features/attendance";
import type { PopulatedClassStudent } from "@/features/class";

const DatePicker = dynamic(() => import("@/components/common/DatePicker"), { ssr: false });

export default function AttendancePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const date = searchParams.get("date") || undefined;

  const { data: populatedClasses = [] } = usePopulatedClasses();
  const { data: holidays = [] } = useHolidays();
  const { data: attendance = [] } = useDailyAttendance(date);
  const markAttendance = useMarkAttendance();

  const studentsByClass = React.useMemo(() => {
    return populatedClasses.reduce((acc, cls) => {
      acc[cls.class_name] = cls.students;
      return acc;
    }, {} as Record<string, PopulatedClassStudent[]>);
  }, [populatedClasses]);

  const classKeys = Object.keys(studentsByClass);
  const [selectedClass, setSelectedClass] = React.useState<string>("");
  const [absentStudents, setAbsentStudents] = React.useState<AttendanceEntry[]>([]);
  const [presentStudents, setPresentStudents] = React.useState<AttendanceEntry[]>([]);

  React.useEffect(() => {
    if (!selectedClass && classKeys.length > 0) setSelectedClass(classKeys[0]);
  }, [classKeys, selectedClass]);

  const currentStudents = selectedClass ? studentsByClass[selectedClass] || [] : [];

  React.useEffect(() => {
    setAbsentStudents(attendance);
    setPresentStudents([]);
  }, [attendance]);

  const toggleAttendance = (student: PopulatedClassStudent) => {
    const isAbsent = absentStudents.some((s) => s.student_id === student._id);
    if (isAbsent) {
      setAbsentStudents((prev) => prev.filter((s) => s.student_id !== student._id));
      setPresentStudents((prev) => [...prev, { student_id: student._id, class_id: student.class_id }]);
    } else {
      setPresentStudents((prev) => prev.filter((s) => s.student_id !== student._id));
      setAbsentStudents((prev) => [...prev, { student_id: student._id, class_id: student.class_id }]);
    }
  };

  const uploadAttendance = () => {
    markAttendance.mutate({
      absentStudents,
      presentStudents,
      date: date || new Date().toISOString().split("T")[0],
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mark Attendance"
        description="Select a class and date to record daily student attendance"
      >
        <Button onClick={uploadAttendance} size="sm" disabled={markAttendance.isPending}>
          Save Attendance
        </Button>
      </PageHeader>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-subtle pb-4">
          <div>
            <CardTitle className="text-base font-semibold">Attendance Register</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Click on a student row to toggle absent/present status</p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
            <Select value={selectedClass} onValueChange={setSelectedClass}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Select Class" />
              </SelectTrigger>
              <SelectContent>
                {classKeys.map((cls) => (
                  <SelectItem key={cls} value={cls}>
                    {cls}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="w-full sm:w-48">
              <DatePicker
                value={date}
                onChange={(d) => {
                  if (d) {
                    const formatted = d.toISOString().split("T")[0];
                    router.replace(`?date=${formatted}`);
                  }
                }}
                notAllowedDates={holidays.map((h) => new Date(h.date))}
                futureDateAllowed
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-24">Roll No</TableHead>
                  <TableHead>Student Name</TableHead>
                  <TableHead className="text-right w-36">Status</TableHead>
                </TableRow>
              </TableHeader>
            <TableBody>
              {currentStudents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                    No students in selected class
                  </TableCell>
                </TableRow>
              ) : (
                currentStudents
                  .slice()
                  .sort((a, b) => Number(a.rollnumber) - Number(b.rollnumber))
                  .map((student) => {
                    const isAbsent = absentStudents.some((s) => s.student_id === student._id);
                    return (
                      <TableRow
                        key={student._id}
                        onClick={() => toggleAttendance(student)}
                        className={`cursor-pointer transition-colors ${
                          isAbsent ? "bg-destructive-subtle/50 hover:bg-destructive-subtle" : ""
                        }`}
                      >
                        <TableCell className="font-mono text-xs">{student.rollnumber}</TableCell>
                        <TableCell className="font-medium text-foreground">{student.name}</TableCell>
                        <TableCell className="text-right">
                          {isAbsent ? (
                            <Badge variant="absent">Absent</Badge>
                          ) : (
                            <Badge variant="present">Present</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>

        <CardFooter className="flex justify-end pt-4 border-t border-border-subtle">
          <Button onClick={uploadAttendance} disabled={markAttendance.isPending}>
            Save Attendance
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
