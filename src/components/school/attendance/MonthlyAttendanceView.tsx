"use client";

import * as React from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { CardContent, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Save, CheckCheck, X, Clock, Sparkles } from "lucide-react";
import type { PopulatedClassStudent } from "@/features/class";
import type { AttendanceRecord, AttendanceStatus, MarkAttendanceItem } from "@/features/attendance";
import type { HolidayType } from "@/types/school";
import { formatDateString, getDaysInMonthArray, getHolidayForDate, isSundayDate, isDateInSession } from "./attendance-utils";

interface MonthlyAttendanceViewProps {
  students: PopulatedClassStudent[];
  classId: string;
  monthStr: string; // YYYY-MM
  monthlyAttendanceRecords: AttendanceRecord[];
  isLoading: boolean;
  holidays: HolidayType[];
  onSave: (records: MarkAttendanceItem[]) => void;
  isSaving: boolean;
  sessionStart?: string;
  sessionEnd?: string;
}

// Memoized Cell Component for Max Grid Performance
const GridCell = React.memo(function GridCell({
  status = "present",
  isDisabled,
  disabledReason,
  onClick,
}: {
  status?: AttendanceStatus;
  isDisabled: boolean;
  disabledReason?: string;
  onClick: () => void;
}) {
  if (isDisabled) {
    const isOut = disabledReason?.includes("Outside");
    const isHol = disabledReason?.startsWith("Holiday");
    const code = isOut ? "Out" : isHol ? "H" : "Su";

    return (
      <TableCell
        className="p-1 text-center bg-muted/40 text-[10px] font-bold text-muted-foreground select-none cursor-not-allowed border-r border-border-subtle/50"
        title={disabledReason}
      >
        <span className="opacity-70">{code}</span>
      </TableCell>
    );
  }

  let badgeBg = "bg-success text-success-foreground font-bold shadow-2xs";
  let label = "P";

  if (status === "absent") {
    badgeBg = "bg-destructive text-destructive-foreground font-bold shadow-2xs";
    label = "A";
  } else if (status === "leave") {
    badgeBg = "bg-warning text-warning-foreground font-bold shadow-2xs";
    label = "L";
  }

  return (
    <TableCell className="p-0.5 text-center border-r border-border-subtle/50 min-w-[40px] w-[40px]">
      <button
        type="button"
        onClick={onClick}
        className={`w-8 h-8 rounded-md text-xs font-extrabold transition-all inline-flex items-center justify-center cursor-pointer ${badgeBg}`}
        title={`Status: ${status} (Click to cycle)`}
      >
        {label}
      </button>
    </TableCell>
  );
});

export function MonthlyAttendanceView({
  students,
  classId,
  monthStr,
  monthlyAttendanceRecords,
  isLoading,
  holidays,
  onSave,
  isSaving,
  sessionStart,
  sessionEnd,
}: MonthlyAttendanceViewProps) {
  const [year, monthIndex] = React.useMemo(() => {
    if (!monthStr || !monthStr.includes("-")) {
      const now = new Date();
      return [now.getFullYear(), now.getMonth()];
    }
    const [y, m] = monthStr.split("-").map(Number);
    return [y, m - 1];
  }, [monthStr]);

  const daysInMonth = React.useMemo(
    () => getDaysInMonthArray(year, monthIndex),
    [year, monthIndex]
  );

  const daysInfo = React.useMemo(() => {
    return daysInMonth.map((d) => {
      const dateStr = formatDateString(d);
      const isSunday = isSundayDate(d);
      const hol = getHolidayForDate(d, holidays);
      const inSession = isDateInSession(d, sessionStart, sessionEnd);
      const isDisabled = isSunday || !!hol || !inSession;
      const disabledReason = hol
        ? `Holiday: ${hol.title}`
        : isSunday
        ? "Sunday - Weekend"
        : !inSession
        ? "Outside Academic Session Boundaries"
        : undefined;
      const dayNum = String(d.getDate()).padStart(2, "0");
      const dayOfWeek = d.toLocaleDateString("en-US", { weekday: "short" });
      return { dateStr, isDisabled, disabledReason, dayNum, dayOfWeek, isSunday, isHoliday: !!hol, inSession };
    });
  }, [daysInMonth, holidays, sessionStart, sessionEnd]);

  // Normalized map state: `${studentId}_${dateStr}` -> status
  const [cellMap, setCellMap] = React.useState<Record<string, AttendanceStatus>>({});
  const initialMapRef = React.useRef<Record<string, AttendanceStatus>>({});

  React.useEffect(() => {
    const map: Record<string, AttendanceStatus> = {};
    if (monthlyAttendanceRecords && monthlyAttendanceRecords.length > 0) {
      monthlyAttendanceRecords.forEach((r) => {
        if (r.student_id && r.date) {
          const formattedDate = r.date.includes("T") ? r.date.split("T")[0] : r.date;
          map[`${r.student_id}_${formattedDate}`] = r.status || "present";
        }
      });
    }
    setCellMap(map);
    initialMapRef.current = { ...map };
    console.log("=== FRONTEND useEffect hydrated initialMapRef ===", map);
  }, [monthlyAttendanceRecords]);

  // Cycle status on cell click
  const handleCellClick = React.useCallback((studentId: string, dateStr: string) => {
    const key = `${studentId}_${dateStr}`;
    setCellMap((prev) => {
      const current = prev[key] || "present";
      let nextStatus: AttendanceStatus;
      if (current === "present") nextStatus = "absent";
      else if (current === "absent") nextStatus = "leave";
      else nextStatus = "present";
      return { ...prev, [key]: nextStatus };
    });
  }, []);

  // BULK ACTIONS: Month-wide Working Days Fill
  const handleBulkMarkMonth = React.useCallback(
    (status: AttendanceStatus) => {
      setCellMap((prev) => {
        const next = { ...prev };
        const workingDays = daysInfo.filter((d) => !d.isDisabled);
        students.forEach((s) => {
          workingDays.forEach((d) => {
            next[`${s._id}_${d.dateStr}`] = status;
          });
        });
        return next;
      });
    },
    [students, daysInfo]
  );

  // BULK ACTIONS: Student Row Fill
  const handleBulkMarkStudent = React.useCallback(
    (studentId: string, status: AttendanceStatus) => {
      setCellMap((prev) => {
        const next = { ...prev };
        const workingDays = daysInfo.filter((d) => !d.isDisabled);
        workingDays.forEach((d) => {
          next[`${studentId}_${d.dateStr}`] = status;
        });
        return next;
      });
    },
    [daysInfo]
  );

  // BULK ACTIONS: Date Column Fill
  const handleBulkMarkColumn = React.useCallback(
    (dateStr: string, status: AttendanceStatus) => {
      setCellMap((prev) => {
        const next = { ...prev };
        students.forEach((s) => {
          next[`${s._id}_${dateStr}`] = status;
        });
        return next;
      });
    },
    [students]
  );

  // Calculations per student
  const studentStats = React.useMemo(() => {
    return students.map((s) => {
      let present = 0;
      let absent = 0;
      let leave = 0;

      daysInfo.forEach((d) => {
        if (d.isDisabled) return;
        const st = cellMap[`${s._id}_${d.dateStr}`] || "present";
        if (st === "present") present++;
        else if (st === "absent") absent++;
        else if (st === "leave") leave++;
      });

      const totalMarkedDays = present + absent + leave;
      const rate = totalMarkedDays > 0 ? Math.round(((present + leave) / totalMarkedDays) * 100) : 100;
      return { studentId: s._id, present, absent, leave, rate };
    });
  }, [students, daysInfo, cellMap]);

  // Pending changes count
  const pendingChangesCount = React.useMemo(() => {
    let count = 0;
    daysInfo.forEach((d) => {
      if (d.isDisabled) return;
      students.forEach((s) => {
        const key = `${s._id}_${d.dateStr}`;
        const current = cellMap[key] || "present";
        const initial = initialMapRef.current[key] || "present";
        if (current !== initial) {
          count++;
        }
      });
    });
    return count;
  }, [cellMap, daysInfo, students]);

  const handleSaveMonth = () => {
    if (students.length === 0) return;
    const records: MarkAttendanceItem[] = [];

    students.forEach((s) => {
      daysInfo.forEach((d) => {
        if (d.isDisabled) return; // Skip non-working days
        const key = `${s._id}_${d.dateStr}`;
        const current = cellMap[key] || "present";
        const initial = initialMapRef.current[key] || "present";
        if (current !== initial) {
          records.push({
            student_id: s._id,
            class_id: s.class_id || classId,
            date: d.dateStr,
            status: current,
          });
        }
      });
    });

    onSave(records);
  };

  return (
    <>
      {/* Monthly Bulk Actions Bar */}
      {students.length > 0 && !isLoading && (
        <div className="shrink-0 bg-surface/50 p-2.5 px-3 sm:px-4 border-b border-border-subtle flex items-center justify-between gap-2.5 flex-wrap text-xs sm:text-sm">
          <span className="text-foreground font-semibold flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-primary" /> Monthly Bulk Mark (Working Days Only):
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleBulkMarkMonth("present")}
              className="h-8 sm:h-9 text-xs sm:text-sm font-semibold px-3 sm:px-4 hover:bg-success-subtle hover:text-success-subtle-foreground border-success-border/50"
            >
              <CheckCheck className="w-4 h-4 mr-1.5 text-success" /> Fill All Working Days Present
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleBulkMarkMonth("absent")}
              className="h-8 sm:h-9 text-xs sm:text-sm font-semibold px-3 sm:px-4 hover:bg-destructive-subtle hover:text-destructive-subtle-foreground border-destructive-border/50"
            >
              <X className="w-4 h-4 mr-1.5 text-destructive" /> Fill All Working Days Absent
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleBulkMarkMonth("leave")}
              className="h-8 sm:h-9 text-xs sm:text-sm font-semibold px-3 sm:px-4 hover:bg-warning-subtle hover:text-warning-subtle-foreground border-warning-border/50"
            >
              <Clock className="w-4 h-4 mr-1.5 text-warning" /> Fill All Working Days Leave
            </Button>
          </div>
        </div>
      )}

      {/* Matrix Table with Sticky Column and Contained Scroll */}
      <CardContent className="flex-1 min-h-0 p-0 flex flex-col overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto">
          <Table className="border-collapse text-xs">
            <TableHeader className="bg-surface sticky top-0 z-20 shadow-xs">
              <TableRow className="border-b border-border-subtle">
                <TableHead className="sticky left-0 bg-surface z-30 min-w-[50px] w-12 text-center font-bold text-foreground">
                  Roll
                </TableHead>
                <TableHead className="sticky left-[48px] bg-surface z-30 min-w-[170px] w-44 border-r border-border-subtle font-bold text-foreground">
                  Student Name
                </TableHead>
                {daysInfo.map((d) => (
                  <TableHead
                    key={d.dateStr}
                    className={`text-center p-0.5 min-w-[40px] w-[40px] font-semibold border-r border-border-subtle/50 ${
                      d.isDisabled ? "bg-muted/50 text-muted-foreground" : "text-foreground"
                    }`}
                    title={d.disabledReason || `${d.dayOfWeek}, ${d.dateStr}`}
                  >
                    {d.isDisabled ? (
                      <>
                        <div className="text-xs font-bold leading-tight">{d.dayNum}</div>
                        <div className="text-[10px] uppercase text-muted-foreground leading-none">{d.dayOfWeek.slice(0, 2)}</div>
                      </>
                    ) : (
                      <HoverCard openDelay={100} closeDelay={150}>
                        <HoverCardTrigger asChild>
                          <button
                            type="button"
                            className="w-full h-full flex flex-col items-center justify-center cursor-pointer hover:bg-surface-hover rounded p-0.5 transition-colors"
                            title={`Hover for bulk mark Day ${d.dayNum}`}
                          >
                            <div className="text-xs font-bold leading-tight text-foreground">{d.dayNum}</div>
                            <div className="text-[10px] uppercase text-muted-foreground leading-none">{d.dayOfWeek.slice(0, 2)}</div>
                          </button>
                        </HoverCardTrigger>
                        <HoverCardContent className="w-56 p-3 z-50 bg-popover border border-border shadow-md" align="center" side="bottom">
                          <div className="space-y-2">
                            <div className="font-semibold text-xs text-foreground border-b border-border-subtle pb-1">
                              Bulk Mark: Day {d.dayNum} ({d.dateStr})
                            </div>
                            <div className="flex flex-col gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => handleBulkMarkColumn(d.dateStr, "present")}
                                className="h-8 text-xs font-semibold justify-start hover:bg-success-subtle hover:text-success-subtle-foreground border-success-border/50"
                              >
                                <CheckCheck className="w-4 h-4 mr-2 text-success" /> Mark All Present
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => handleBulkMarkColumn(d.dateStr, "absent")}
                                className="h-8 text-xs font-semibold justify-start hover:bg-destructive-subtle hover:text-destructive-subtle-foreground border-destructive-border/50"
                              >
                                <X className="w-4 h-4 mr-2 text-destructive" /> Mark All Absent
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => handleBulkMarkColumn(d.dateStr, "leave")}
                                className="h-8 text-xs font-semibold justify-start hover:bg-warning-subtle hover:text-warning-subtle-foreground border-warning-border/50"
                              >
                                <Clock className="w-4 h-4 mr-2 text-warning" /> Mark All Leave
                              </Button>
                            </div>
                          </div>
                        </HoverCardContent>
                      </HoverCard>
                    )}
                  </TableHead>
                ))}
                <TableHead className="text-center min-w-[36px] bg-surface font-bold text-success">P</TableHead>
                <TableHead className="text-center min-w-[36px] bg-surface font-bold text-destructive">A</TableHead>
                <TableHead className="text-center min-w-[36px] bg-surface font-bold text-warning">L</TableHead>
                <TableHead className="text-center min-w-[48px] bg-surface font-bold text-primary">%</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell className="sticky left-0 bg-card z-10"><Skeleton className="h-4 w-6 mx-auto" /></TableCell>
                    <TableCell className="sticky left-[48px] bg-card z-10 border-r border-border-subtle"><Skeleton className="h-4 w-32" /></TableCell>
                    {daysInfo.map((d) => (
                      <TableCell key={d.dateStr} className="p-0.5 text-center"><Skeleton className="h-6 w-6 mx-auto rounded" /></TableCell>
                    ))}
                    <TableCell><Skeleton className="h-4 w-6 mx-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-6 mx-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-6 mx-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-8 mx-auto" /></TableCell>
                  </TableRow>
                ))
              ) : students.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={daysInfo.length + 6} className="text-center py-12 text-muted-foreground text-xs">
                    No students enrolled in this class for the selected session.
                  </TableCell>
                </TableRow>
              ) : (
                students
                  .slice()
                  .sort((a, b) => Number(a.rollnumber || 0) - Number(b.rollnumber || 0))
                  .map((student) => {
                    const stStat = studentStats.find((s) => s.studentId === student._id) || {
                      present: 0,
                      absent: 0,
                      leave: 0,
                      rate: 100,
                    };

                    return (
                      <TableRow key={student._id} className="hover:bg-surface/30 transition-colors border-b border-border-subtle/50 group">
                        {/* STICKY ROLL NO */}
                        <TableCell className="sticky left-0 bg-card z-10 text-center font-mono text-xs font-bold text-foreground p-1">
                          {student.rollnumber || "-"}
                        </TableCell>

                        {/* STICKY STUDENT NAME + ROW QUICK FILL HOVERCARD */}
                        <TableCell className="sticky left-[48px] bg-card z-10 font-medium text-foreground text-xs p-1 px-2 border-r border-border-subtle max-w-[170px]">
                          <div className="flex items-center justify-between gap-1 truncate">
                            <span className="truncate" title={student.name}>{student.name}</span>
                            <HoverCard openDelay={100} closeDelay={150}>
                              <HoverCardTrigger asChild>
                                <button
                                  type="button"
                                  className="px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground hover:text-foreground bg-surface hover:bg-surface-hover border border-border-subtle rounded shrink-0 cursor-pointer transition-colors"
                                  title={`Hover for row bulk actions for ${student.name}`}
                                >
                                  Bulk
                                </button>
                              </HoverCardTrigger>
                              <HoverCardContent className="w-60 p-3 z-50 bg-popover border border-border shadow-md" align="start" side="right">
                                <div className="space-y-2">
                                  <div className="font-semibold text-xs text-foreground border-b border-border-subtle pb-1 truncate">
                                    Bulk Mark: {student.name}
                                  </div>
                                  <div className="flex flex-col gap-1.5">
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleBulkMarkStudent(student._id, "present")}
                                      className="h-8 text-xs font-semibold justify-start hover:bg-success-subtle hover:text-success-subtle-foreground border-success-border/50"
                                    >
                                      <CheckCheck className="w-4 h-4 mr-2 text-success" /> Fill Working Days Present
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleBulkMarkStudent(student._id, "absent")}
                                      className="h-8 text-xs font-semibold justify-start hover:bg-destructive-subtle hover:text-destructive-subtle-foreground border-destructive-border/50"
                                    >
                                      <X className="w-4 h-4 mr-2 text-destructive" /> Fill Working Days Absent
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleBulkMarkStudent(student._id, "leave")}
                                      className="h-8 text-xs font-semibold justify-start hover:bg-warning-subtle hover:text-warning-subtle-foreground border-warning-border/50"
                                    >
                                      <Clock className="w-4 h-4 mr-2 text-warning" /> Fill Working Days Leave
                                    </Button>
                                  </div>
                                </div>
                              </HoverCardContent>
                            </HoverCard>
                          </div>
                        </TableCell>

                        {/* DAY CELLS (MEMOIZED) */}
                        {daysInfo.map((d) => {
                          const currentStatus = cellMap[`${student._id}_${d.dateStr}`];
                          return (
                            <GridCell
                              key={d.dateStr}
                              status={currentStatus}
                              isDisabled={d.isDisabled}
                              disabledReason={d.disabledReason}
                              onClick={() => handleCellClick(student._id, d.dateStr)}
                            />
                          );
                        })}

                        {/* SUMMARY COLUMNS */}
                        <TableCell className="text-center font-bold text-success p-1 bg-surface/20">{stStat.present}</TableCell>
                        <TableCell className="text-center font-bold text-destructive p-1 bg-surface/20">{stStat.absent}</TableCell>
                        <TableCell className="text-center font-bold text-warning p-1 bg-surface/20">{stStat.leave}</TableCell>
                        <TableCell className="text-center font-bold text-primary p-1 bg-surface/20">{stStat.rate}%</TableCell>
                      </TableRow>
                    );
                  })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      {/* Pinned Footer */}
      <CardFooter className="shrink-0 flex items-center justify-between p-2.5 sm:p-3 border-t border-border-subtle bg-surface/30">
        <div className="flex items-center gap-2">
          {pendingChangesCount > 0 && (
            <Badge variant="outline" className="text-[11px] font-semibold text-warning border-warning-border bg-warning-subtle/50">
              {pendingChangesCount} unsaved changes
            </Badge>
          )}
          <span className="text-xs text-muted-foreground">
            Showing <strong>{students.length}</strong> students across <strong>{daysInfo.length}</strong> days in {monthStr}
          </span>
        </div>
        <Button
          onClick={handleSaveMonth}
          disabled={isSaving || isLoading || students.length === 0}
          size="sm"
          className="h-8 text-xs font-semibold"
        >
          <Save className="w-3.5 h-3.5 mr-1" />
          {isSaving ? "Saving Month..." : "Save Month Ledger"}
        </Button>
      </CardFooter>
    </>
  );
}
