"use client";

import * as React from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useRouter, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { PageHeader } from "@/components/common/page-header";
import { usePopulatedClasses } from "@/features/class";
import { useHolidays } from "@/features/holiday";
import { useDailyAttendance, useMonthlyAttendance, useMarkAttendance } from "@/features/attendance";
import type { MarkAttendanceItem } from "@/features/attendance";
import type { PopulatedClassStudent } from "@/features/class";
import { Calendar, CalendarDays, ChevronLeft, ChevronRight, Check, X, Clock, Users, Filter } from "lucide-react";
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useSessionStore } from "@/stores/session.store";
import { DailyAttendanceView } from "../attendance/DailyAttendanceView";
import { MonthlyAttendanceView } from "../attendance/MonthlyAttendanceView";
import { formatDateString } from "../attendance/attendance-utils";

const DatePicker = dynamic(() => import("@/components/common/DatePicker"), { ssr: false });

console.log("=== ATTENDANCE PAGE LOADED (V3 with Delta Fix) ===");
export default function AttendancePage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const { sessionId, sessions } = useSessionStore();
  const activeSession = React.useMemo(
    () => sessions.find((s) => s._id === sessionId),
    [sessions, sessionId]
  );

  const sessionStartStr = React.useMemo(() => {
    if (!activeSession?.startDate) return undefined;
    return activeSession.startDate.includes("T")
      ? activeSession.startDate.split("T")[0]
      : activeSession.startDate;
  }, [activeSession]);

  const sessionEndStr = React.useMemo(() => {
    if (!activeSession?.endDate) return undefined;
    return activeSession.endDate.includes("T")
      ? activeSession.endDate.split("T")[0]
      : activeSession.endDate;
  }, [activeSession]);

  const minMonthStr = React.useMemo(() => sessionStartStr?.slice(0, 7), [sessionStartStr]);
  const maxMonthStr = React.useMemo(() => sessionEndStr?.slice(0, 7), [sessionEndStr]);

  // Search Param State
  const viewMode = (searchParams.get("view") as "daily" | "monthly") || "daily";
  const dateParam = searchParams.get("date") || formatDateString(new Date());
  const monthParam = searchParams.get("month") || dateParam.slice(0, 7);
  const classParam = searchParams.get("class") || "";

  const { data: populatedClasses = [], isLoading: isClassesLoading } = usePopulatedClasses();
  const { data: holidays = [] } = useHolidays();
  const markAttendanceMutation = useMarkAttendance();

  // Class Map
  const classMap = React.useMemo(() => {
    const map: Record<string, { id: string; name: string; students: PopulatedClassStudent[] }> = {};
    populatedClasses.forEach((cls) => {
      map[cls._id] = { id: cls._id, name: cls.class_name, students: cls.students || [] };
    });
    return map;
  }, [populatedClasses]);

  const classList = React.useMemo(() => Object.values(classMap), [classMap]);

  const activeClassId = classParam || classList[0]?.id || "";
  const activeClassObj = React.useMemo(
    () => classMap[activeClassId] || classList[0],
    [classMap, activeClassId, classList]
  );
  const currentStudents = React.useMemo(() => activeClassObj?.students || [], [activeClassObj]);

  // TanStack Queries
  const { data: dailyRecords = [], isLoading: isDailyLoading } = useDailyAttendance(
    dateParam,
    activeClassId
  );

  const { data: monthlyRecords = [], isLoading: isMonthlyLoading } = useMonthlyAttendance(
    monthParam,
    activeClassId
  );

  // Quick URL state updates
  const updateUrl = React.useCallback(
    (updates: { view?: string; date?: string; month?: string; classId?: string }) => {
      const params = new URLSearchParams(searchParams.toString());
      if (updates.view) params.set("view", updates.view);
      if (updates.date) params.set("date", updates.date);
      if (updates.month) params.set("month", updates.month);
      if (updates.classId) params.set("class", updates.classId);
      router.replace(`?${params.toString()}`);
    },
    [router, searchParams]
  );

  // Daily Date Prev/Next Navigation
  const handleDailyDateChange = (newDateStr: string) => {
    updateUrl({ date: newDateStr });
  };

  const handlePrevDay = () => {
    const [y, m, d] = dateParam.split("-").map(Number);
    const dt = new Date(y, m - 1, d - 1);
    handleDailyDateChange(formatDateString(dt));
  };

  const handleNextDay = () => {
    const [y, m, d] = dateParam.split("-").map(Number);
    const dt = new Date(y, m - 1, d + 1);
    handleDailyDateChange(formatDateString(dt));
  };

  const handleToday = () => {
    handleDailyDateChange(formatDateString(new Date()));
  };

  // Monthly Prev/Next Navigation
  const handlePrevMonth = () => {
    const [y, m] = monthParam.split("-").map(Number);
    const dt = new Date(y, m - 2, 1);
    const newMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    updateUrl({ month: newMonth });
  };

  const handleNextMonth = () => {
    const [y, m] = monthParam.split("-").map(Number);
    const dt = new Date(y, m, 1);
    const newMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    updateUrl({ month: newMonth });
  };

  // Submit Handler
  const handleSaveAttendance = (records: MarkAttendanceItem[]) => {
    markAttendanceMutation.mutate({
      records,
    });
  };

  // Compute Daily Stat Cards
  const dailyStats = React.useMemo(() => {
    let present = 0;
    let absent = 0;
    let leave = 0;

    currentStudents.forEach((s) => {
      const r = dailyRecords.find((rec) => rec.student_id === s._id);
      const st = r?.status || "present";
      if (st === "present") present++;
      else if (st === "absent") absent++;
      else if (st === "leave") leave++;
    });

    const total = currentStudents.length;
    const rate = total > 0 ? Math.round(((present + leave) / total) * 100) : 100;
    return { present, absent, leave, total, rate };
  }, [currentStudents, dailyRecords]);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @md/main:gap-2.5">
      {/* Page Header with Mode Switcher */}
      <PageHeader
        title="Attendance Register"
        description="Record and manage daily and monthly class attendance with automated holiday tracking"
      >
        <div className="flex items-center gap-1.5 p-0.5 bg-surface border border-border-subtle rounded-lg">
          <Button
            type="button"
            variant={viewMode === "daily" ? "default" : "ghost"}
            size="sm"
            onClick={() => updateUrl({ view: "daily" })}
            className="h-7 text-xs px-2.5"
          >
            <Calendar className="w-3.5 h-3.5 mr-1" />
            Daily View
          </Button>
          <Button
            type="button"
            variant={viewMode === "monthly" ? "default" : "ghost"}
            size="sm"
            onClick={() => updateUrl({ view: "monthly" })}
            className="h-7 text-xs px-2.5"
          >
            <CalendarDays className="w-3.5 h-3.5 mr-1" />
            Monthly View
          </Button>
        </div>
      </PageHeader>

      {/* Top Metrics Cards - Hidden on narrow containers */}
      <div className="hidden @md/main:grid grid-cols-2 @4xl/main:grid-cols-4 gap-2 shrink-0">
        <Card className="p-2 @md/main:p-2.5 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] @md/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Students
            </span>
            <div className="w-5 h-5 @md/main:w-6 @md/main:h-6 rounded-md bg-primary-subtle flex items-center justify-center text-primary shrink-0">
              <Users className="w-3 h-3 @md/main:w-3.5 @md/main:h-3.5" />
            </div>
          </div>
          <div className="text-sm @md/main:text-base font-bold text-foreground mt-0.5">
            {isClassesLoading ? <Skeleton className="h-5 w-10 my-0.5" /> : currentStudents.length}
          </div>
        </Card>

        <Card className="p-2 @md/main:p-2.5 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] @md/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Present
            </span>
            <div className="w-5 h-5 @md/main:w-6 @md/main:h-6 rounded-md bg-success-subtle flex items-center justify-center text-success-subtle-foreground shrink-0">
              <Check className="w-3 h-3 @md/main:w-3.5 @md/main:h-3.5" />
            </div>
          </div>
          <div className="text-sm @md/main:text-base font-bold text-success mt-0.5">
            {isDailyLoading ? <Skeleton className="h-5 w-10 my-0.5" /> : dailyStats.present}
          </div>
        </Card>

        <Card className="p-2 @md/main:p-2.5 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] @md/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Absent
            </span>
            <div className="w-5 h-5 @md/main:w-6 @md/main:h-6 rounded-md bg-destructive-subtle flex items-center justify-center text-destructive shrink-0">
              <X className="w-3 h-3 @md/main:w-3.5 @md/main:h-3.5" />
            </div>
          </div>
          <div className="text-sm @md/main:text-base font-bold text-destructive mt-0.5">
            {isDailyLoading ? <Skeleton className="h-5 w-10 my-0.5" /> : dailyStats.absent}
          </div>
        </Card>

        <Card className="p-2 @md/main:p-2.5 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] @md/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Leave
            </span>
            <div className="w-5 h-5 @md/main:w-6 @md/main:h-6 rounded-md bg-warning-subtle flex items-center justify-center text-warning shrink-0">
              <Clock className="w-3 h-3 @md/main:w-3.5 @md/main:h-3.5" />
            </div>
          </div>
          <div className="text-sm @md/main:text-base font-bold text-warning mt-0.5">
            {isDailyLoading ? <Skeleton className="h-5 w-10 my-0.5" /> : dailyStats.leave}
          </div>
        </Card>
      </div>

      {/* Main Container Card */}
      <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs border-border-subtle bg-card">
        {/* Controls Toolbar Header */}
        <CardHeader className="shrink-0 flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-3 border-b border-border-subtle p-3 @2xl/main:p-4">
          <div className="min-w-0">
            <CardTitle className="text-sm @2xl/main:text-base font-semibold text-foreground flex items-center justify-between gap-2">
              <span className="truncate">{activeClassObj ? activeClassObj.name : "Select Class"} <span className="text-xs text-red-500 ml-2 hidden @2xl/main:inline">(Debug: {viewMode === "daily" ? dailyRecords.length : monthlyRecords.length})</span></span>
              
              {/* Compact Filter Sheet Trigger */}
              <div className="@2xl/main:hidden shrink-0">
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm" className="h-8 px-2 text-xs">
                      <Filter className="w-3.5 h-3.5 mr-1" />
                      Filters
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh] overflow-y-auto">
                    <SheetHeader className="mb-4">
                      <SheetTitle className="text-left">Filters & View</SheetTitle>
                    </SheetHeader>
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center p-0.5 bg-surface border border-border-subtle rounded-lg shrink-0">
                        <Button
                          type="button"
                          variant={viewMode === "daily" ? "default" : "ghost"}
                          size="sm"
                          onClick={() => updateUrl({ view: "daily" })}
                          className="h-8 text-xs flex-1 font-medium"
                        >
                          <Calendar className="w-3.5 h-3.5 mr-1" />
                          Daily View
                        </Button>
                        <Button
                          type="button"
                          variant={viewMode === "monthly" ? "default" : "ghost"}
                          size="sm"
                          onClick={() => updateUrl({ view: "monthly" })}
                          className="h-8 text-xs flex-1 font-medium"
                        >
                          <CalendarDays className="w-3.5 h-3.5 mr-1" />
                          Monthly View
                        </Button>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-muted-foreground">Class</label>
                        {isClassesLoading ? (
                          <Skeleton className="h-9 w-full rounded-md" />
                        ) : (
                          <Select value={activeClassId} onValueChange={(val) => updateUrl({ classId: val })}>
                            <SelectTrigger className="w-full h-9 text-xs bg-card">
                              <SelectValue placeholder="Select Class" />
                            </SelectTrigger>
                            <SelectContent>
                              {classList.map((cls) => (
                                <SelectItem key={cls.id} value={cls.id} className="text-xs">
                                  {cls.name} ({cls.students.length})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs font-medium text-muted-foreground">Date</label>
                        {viewMode === "daily" ? (
                          <div className="flex items-center gap-1 w-full">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={handlePrevDay}
                              disabled={!!sessionStartStr && dateParam <= sessionStartStr}
                              className="h-9 w-9 text-muted-foreground shrink-0"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </Button>
                            <div className="flex-1">
                              <DatePicker
                                value={dateParam}
                                onChange={(d) => {
                                  if (d) handleDailyDateChange(formatDateString(d));
                                }}
                                min={sessionStartStr}
                                max={sessionEndStr}
                                futureDateAllowed
                                className="h-9 text-xs w-full"
                              />
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={handleNextDay}
                              disabled={!!sessionEndStr && dateParam >= sessionEndStr}
                              className="h-9 w-9 text-muted-foreground shrink-0"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 w-full">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={handlePrevMonth}
                              disabled={!!minMonthStr && monthParam <= minMonthStr}
                              className="h-9 w-9 text-muted-foreground shrink-0"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </Button>
                            <input
                              type="month"
                              value={monthParam}
                              min={minMonthStr}
                              max={maxMonthStr}
                              onChange={(e) => updateUrl({ month: e.target.value })}
                              className="bg-surface border border-border-subtle text-foreground h-9 px-2 rounded-xl text-xs font-medium flex-1 cursor-pointer focus:ring-primary"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={handleNextMonth}
                              disabled={!!maxMonthStr && monthParam >= maxMonthStr}
                              className="h-9 w-9 text-muted-foreground shrink-0"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </SheetContent>
                </Sheet>
              </div>
            </CardTitle>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {viewMode === "daily"
                ? `Daily attendance for ${dateParam}`
                : `Monthly attendance ledger for ${monthParam}`}
            </p>
          </div>

          {/* Desktop Inline Filters */}
          <div className="hidden @2xl/main:flex flex-wrap items-center gap-2">
            {/* View Switcher Button */}
            <div className="flex items-center p-0.5 bg-surface border border-border-subtle rounded-lg shrink-0">
              <Button
                type="button"
                variant={viewMode === "daily" ? "default" : "ghost"}
                size="sm"
                onClick={() => updateUrl({ view: "daily" })}
                className="h-7 text-xs px-2.5 font-medium"
              >
                <Calendar className="w-3.5 h-3.5 mr-1" />
                Daily View
              </Button>
              <Button
                type="button"
                variant={viewMode === "monthly" ? "default" : "ghost"}
                size="sm"
                onClick={() => updateUrl({ view: "monthly" })}
                className="h-7 text-xs px-2.5 font-medium"
              >
                <CalendarDays className="w-3.5 h-3.5 mr-1" />
                Monthly View
              </Button>
            </div>

            {/* Class Selector */}
            {isClassesLoading ? (
              <Skeleton className="h-8 w-36 rounded-md" />
            ) : (
              <Select value={activeClassId} onValueChange={(val) => updateUrl({ classId: val })}>
                <SelectTrigger className="w-full @2xl/main:w-44 h-8 text-xs bg-card">
                  <SelectValue placeholder="Select Class" />
                </SelectTrigger>
                <SelectContent>
                  {classList.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id} className="text-xs">
                      {cls.name} ({cls.students.length})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {/* Date / Month Picker Controls */}
            {viewMode === "daily" ? (
              <div className="flex items-center gap-1 w-full @2xl/main:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handlePrevDay}
                  disabled={!!sessionStartStr && dateParam <= sessionStartStr}
                  className="h-8 w-8 text-muted-foreground shrink-0"
                  title="Previous Day"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <div className="w-36">
                  <DatePicker
                    value={dateParam}
                    onChange={(d) => {
                      if (d) handleDailyDateChange(formatDateString(d));
                    }}
                    min={sessionStartStr}
                    max={sessionEndStr}
                    futureDateAllowed
                    className="h-8 text-xs"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleNextDay}
                  disabled={!!sessionEndStr && dateParam >= sessionEndStr}
                  className="h-8 w-8 text-muted-foreground shrink-0"
                  title="Next Day"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleToday}
                  className="h-8 text-xs px-2 shrink-0 hidden @4xl/main:inline-flex"
                >
                  Today
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-1 w-full @2xl/main:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handlePrevMonth}
                  disabled={!!minMonthStr && monthParam <= minMonthStr}
                  className="h-8 w-8 text-muted-foreground shrink-0"
                  title="Previous Month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <input
                  type="month"
                  value={monthParam}
                  min={minMonthStr}
                  max={maxMonthStr}
                  onChange={(e) => updateUrl({ month: e.target.value })}
                  className="bg-surface border border-border-subtle text-foreground h-8 px-2 rounded-xl text-xs font-medium w-36 cursor-pointer focus:ring-primary"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleNextMonth}
                  disabled={!!maxMonthStr && monthParam >= maxMonthStr}
                  className="h-8 w-8 text-muted-foreground shrink-0"
                  title="Next Month"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </CardHeader>

        {/* View Component */}
        {viewMode === "daily" ? (
          <DailyAttendanceView
            students={currentStudents}
            classId={activeClassId}
            dateStr={dateParam}
            attendanceRecords={dailyRecords}
            isLoading={isClassesLoading || isDailyLoading}
            holidays={holidays}
            onSave={handleSaveAttendance}
            isSaving={markAttendanceMutation.isPending}
            sessionStart={sessionStartStr}
            sessionEnd={sessionEndStr}
          />
        ) : (
          <MonthlyAttendanceView
            students={currentStudents}
            classId={activeClassId}
            monthStr={monthParam}
            monthlyAttendanceRecords={monthlyRecords}
            isLoading={isClassesLoading || isMonthlyLoading}
            holidays={holidays}
            onSave={handleSaveAttendance}
            isSaving={markAttendanceMutation.isPending}
            sessionStart={sessionStartStr}
            sessionEnd={sessionEndStr}
          />
        )}
      </Card>
    </div>
  );
}
