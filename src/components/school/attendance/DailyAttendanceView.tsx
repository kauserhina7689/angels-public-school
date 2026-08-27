"use client";

import * as React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CardContent, CardFooter } from "@/components/ui/card";
import { Check, X, Clock, AlertTriangle, Sparkles, CheckCheck } from "lucide-react";
import type { PopulatedClassStudent } from "@/features/class";
import type { AttendanceRecord, AttendanceStatus, MarkAttendanceItem } from "@/features/attendance";
import type { HolidayType } from "@/types/school";
import { isSundayDate, getHolidayForDate, isDateInSession } from "./attendance-utils";

interface DailyAttendanceViewProps {
  students: PopulatedClassStudent[];
  classId: string;
  dateStr: string;
  attendanceRecords: AttendanceRecord[];
  isLoading: boolean;
  holidays: HolidayType[];
  onSave: (records: MarkAttendanceItem[]) => void;
  isSaving: boolean;
  sessionStart?: string;
  sessionEnd?: string;
}

export function DailyAttendanceView({
  students,
  classId,
  dateStr,
  attendanceRecords,
  isLoading,
  holidays,
  onSave,
  isSaving,
  sessionStart,
  sessionEnd,
}: DailyAttendanceViewProps) {
  const selectedDate = React.useMemo(() => {
    if (!dateStr) return new Date();
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d);
  }, [dateStr]);

  const isSunday = React.useMemo(() => isSundayDate(selectedDate), [selectedDate]);
  const holiday = React.useMemo(() => getHolidayForDate(selectedDate, holidays), [selectedDate, holidays]);
  const inSession = React.useMemo(
    () => isDateInSession(selectedDate, sessionStart, sessionEnd),
    [selectedDate, sessionStart, sessionEnd]
  );
  const isNonWorkingDay = isSunday || !!holiday || !inSession;

  // Local state map: student_id -> status
  const [statusMap, setStatusMap] = React.useState<Record<string, AttendanceStatus>>({});
  const initialMapRef = React.useRef<Record<string, AttendanceStatus>>({});

  // Sync state from server query
  React.useEffect(() => {
    const map: Record<string, AttendanceStatus> = {};
    // Default all students to "present"
    students.forEach((s) => {
      map[s._id] = "present";
    });
    // Override with records returned from server
    if (attendanceRecords && attendanceRecords.length > 0) {
      attendanceRecords.forEach((r) => {
        if (r.student_id) {
          map[r.student_id] = r.status || "present";
        }
      });
    }
    setStatusMap(map);
    initialMapRef.current = { ...map };
    console.log("=== FRONTEND useEffect hydrated initialMapRef ===", { recordsCount: attendanceRecords?.length, map });
  }, [attendanceRecords, students]);

  const handleSetStatus = React.useCallback((studentId: string, status: AttendanceStatus) => {
    if (isNonWorkingDay) return;
    setStatusMap((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  }, [isNonWorkingDay]);

  const handleMarkAll = React.useCallback((status: AttendanceStatus) => {
    if (isNonWorkingDay) return;
    const map: Record<string, AttendanceStatus> = {};
    students.forEach((s) => {
      map[s._id] = status;
    });
    setStatusMap(map);
  }, [students, isNonWorkingDay]);

  const stats = React.useMemo(() => {
    let present = 0;
    let absent = 0;
    let leave = 0;
    students.forEach((s) => {
      const st = statusMap[s._id] || "present";
      if (st === "present") present++;
      else if (st === "absent") absent++;
      else if (st === "leave") leave++;
    });
    return { present, absent, leave, total: students.length };
  }, [students, statusMap]);

  const handleSave = () => {
    if (isNonWorkingDay || students.length === 0) return;
    // Delta only: send records that changed from the initial server state
    const items: MarkAttendanceItem[] = [];
    console.log("=== FRONTEND handleSave triggered ===");
    console.log("students count:", students.length);
    students.forEach((s) => {
      const current = statusMap[s._id] || "present";
      const initial = initialMapRef.current[s._id] || "present";
      if (current !== initial) {
        console.log(`Pushing delta for student ${s._id}: current=${current}, initial=${initial}`);
        items.push({
          student_id: s._id,
          class_id: s.class_id || classId,
          date: dateStr,
          status: current,
        });
      }
    });
    console.log("Items to save:", items);
    onSave(items);
  };

  return (
    <>
      {/* Holiday / Sunday Alert Banner */}
      {isNonWorkingDay && (
        <div className="shrink-0 bg-warning-subtle/80 border-b border-warning-border p-2.5 px-4 flex items-center gap-2 text-warning-subtle-foreground text-xs font-medium">
          <AlertTriangle className="w-4 h-4 text-warning shrink-0" />
          <span>
            {holiday ? (
              <>
                <strong>Holiday: {holiday.title}</strong> — Attendance marking is disabled for official holidays.
              </>
            ) : isSunday ? (
              <>
                <strong>Sunday - Weekly Off</strong> — Attendance marking is disabled on Sundays.
              </>
            ) : (
              <>
                <strong>Outside Session Range</strong> — Selected date falls outside the active academic session boundaries.
              </>
            )}
          </span>
        </div>
      )}

      {/* Quick Actions Toolbar */}
      {!isNonWorkingDay && students.length > 0 && !isLoading && (
        <div className="shrink-0 bg-surface/50 p-2.5 px-3 sm:px-4 border-b border-border-subtle flex items-center justify-between gap-2.5 flex-wrap text-xs sm:text-sm">
          <span className="text-foreground font-semibold flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-primary" /> Quick Bulk Mark:
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleMarkAll("present")}
              className="h-8 sm:h-9 text-xs sm:text-sm font-semibold px-3 sm:px-4 hover:bg-success-subtle hover:text-success-subtle-foreground border-success-border/50"
            >
              <CheckCheck className="w-4 h-4 mr-1.5 text-success" /> All Present
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleMarkAll("absent")}
              className="h-8 sm:h-9 text-xs sm:text-sm font-semibold px-3 sm:px-4 hover:bg-destructive-subtle hover:text-destructive-subtle-foreground border-destructive-border/50"
            >
              <X className="w-4 h-4 mr-1.5 text-destructive" /> All Absent
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleMarkAll("leave")}
              className="h-8 sm:h-9 text-xs sm:text-sm font-semibold px-3 sm:px-4 hover:bg-warning-subtle hover:text-warning-subtle-foreground border-warning-border/50"
            >
              <Clock className="w-4 h-4 mr-1.5 text-warning" /> All Leave
            </Button>
          </div>
        </div>
      )}

      {/* Main Table Area */}
      <CardContent className="flex-1 min-h-0 p-0 flex flex-col overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto">
          <Table>
            <TableHeader className="bg-surface/95 backdrop-blur-xs sticky top-0 z-10">
              <TableRow>
                <TableHead className="w-16 min-w-[50px] text-center">Roll</TableHead>
                <TableHead className="min-w-[180px]">Student Name</TableHead>
                <TableHead className="min-w-[120px] hidden sm:table-cell">Father&apos;s Name</TableHead>
                <TableHead className="text-right min-w-[240px]">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-8 mx-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                    <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-28" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-56 ml-auto rounded-lg" /></TableCell>
                  </TableRow>
                ))
              ) : students.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12 text-muted-foreground text-xs">
                    No students enrolled in this class for the current session.
                  </TableCell>
                </TableRow>
              ) : (
                students
                  .slice()
                  .sort((a, b) => Number(a.rollnumber || 0) - Number(b.rollnumber || 0))
                  .map((student) => {
                    const currentStatus = statusMap[student._id] || "present";
                    return (
                      <TableRow key={student._id} className="hover:bg-surface/40 transition-colors">
                        <TableCell className="text-center font-mono text-xs font-bold text-foreground">
                          {student.rollnumber || "-"}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-foreground text-xs sm:text-sm">
                            {student.name}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground hidden sm:table-cell">
                          {student.fatherName || "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          {isNonWorkingDay ? (
                            <Badge variant="outline" className="text-xs font-semibold opacity-60 px-3 py-1">
                              Disabled
                            </Badge>
                          ) : (
                            <div className="inline-flex items-center p-1 bg-surface border border-border-subtle rounded-xl gap-1">
                              {/* PRESENT BUTTON */}
                              <button
                                type="button"
                                onClick={() => handleSetStatus(student._id, "present")}
                                className={`px-3 sm:px-3.5 py-1.5 h-8 text-xs sm:text-sm font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
                                  currentStatus === "present"
                                    ? "bg-success text-success-foreground shadow-xs font-bold"
                                    : "text-muted-foreground hover:text-foreground hover:bg-card"
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" />
                                Present
                              </button>

                              {/* ABSENT BUTTON */}
                              <button
                                type="button"
                                onClick={() => handleSetStatus(student._id, "absent")}
                                className={`px-3 sm:px-3.5 py-1.5 h-8 text-xs sm:text-sm font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
                                  currentStatus === "absent"
                                    ? "bg-destructive text-destructive-foreground shadow-xs font-bold"
                                    : "text-muted-foreground hover:text-foreground hover:bg-card"
                                }`}
                              >
                                <X className="w-3.5 h-3.5" />
                                Absent
                              </button>

                              {/* LEAVE BUTTON */}
                              <button
                                type="button"
                                onClick={() => handleSetStatus(student._id, "leave")}
                                className={`px-3 sm:px-3.5 py-1.5 h-8 text-xs sm:text-sm font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
                                  currentStatus === "leave"
                                    ? "bg-warning text-warning-foreground shadow-xs font-bold"
                                    : "text-muted-foreground hover:text-foreground hover:bg-card"
                                }`}
                              >
                                <Clock className="w-3.5 h-3.5" />
                                Leave
                              </button>
                            </div>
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

      {/* Pinned Footer with Live Metrics */}
      <CardFooter className="shrink-0 flex items-center justify-between p-2.5 sm:p-3 border-t border-border-subtle bg-surface/30 flex-wrap gap-2">
        <div className="flex items-center gap-3 text-xs flex-wrap">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-success inline-block" />
            <strong className="text-foreground">{stats.present}</strong> Present
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-destructive inline-block" />
            <strong className="text-foreground">{stats.absent}</strong> Absent
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-warning inline-block" />
            <strong className="text-foreground">{stats.leave}</strong> Leave
          </span>
          <span className="text-muted-foreground border-l border-border-subtle pl-2">
            Total: <strong>{stats.total}</strong>
          </span>
        </div>

        <Button
          onClick={handleSave}
          disabled={isSaving || isLoading || isNonWorkingDay || students.length === 0}
          size="sm"
          className="h-8 text-xs font-semibold"
        >
          {isSaving ? "Saving..." : "Save Daily Attendance"}
        </Button>
      </CardFooter>
    </>
  );
}
