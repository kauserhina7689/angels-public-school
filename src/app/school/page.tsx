"use client";

import React, { useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Users,
  FileText,
  GraduationCap,
  Plus,
  Calendar,
  Layers,
  ArrowRight,
  ClipboardCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/common/page-header";
import Link from "next/link";
import { useStudents } from "@/features/student";
import { useClasses } from "@/features/class";
import { useAssignments } from "@/features/assignment";
import { useHolidays } from "@/features/holiday";
import { useModal } from "@/stores/modal.store";
import { formatDistanceToNow, format } from "date-fns";

export default function SchoolDashboard() {
  const { data: studentsData, isLoading: isStudentsLoading } = useStudents({ limit: 1 });
  const { data: classes = [], isLoading: isClassesLoading } = useClasses();
  const { data: assignments = [], isLoading: isAssignmentsLoading } = useAssignments();
  const { data: holidays = [], isLoading: isHolidaysLoading } = useHolidays();
  const { openModal } = useModal();

  const totalEnrolled = useMemo(
    () => classes.reduce((sum, cls) => sum + (cls.students?.length || 0), 0),
    [classes]
  );

  const upcomingHolidays = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return holidays
      .filter((h) => new Date(h.date) >= today)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(0, 5);
  }, [holidays]);

  const totalSubjects = useMemo(() => {
    return classes.reduce((sum, cls) => sum + (cls.subjects?.length || 0), 0);
  }, [classes]);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @2xl/main:gap-2.5">
      <PageHeader
        title="School Dashboard"
        description="Daily operational overview, academic enrollment metrics, and school activities"
      >
        <div className="flex items-center gap-2 flex-wrap @2xl/main:flex-nowrap">
          <Button size="sm" variant="outline" asChild className="h-8 text-xs">
            <Link href="/school/attendance">
              <ClipboardCheck className="mr-1.5 h-3.5 w-3.5" />
              Take Attendance
            </Link>
          </Button>
          <Button size="sm" onClick={() => openModal("student.upsert", {})} className="h-8 text-xs">
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Student
          </Button>
        </div>
      </PageHeader>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 @2xl/main:space-y-4 pr-0.5">
        {/* Stats Cards - Small & Space-Efficient */}
        <div className="grid grid-cols-1 @md/main:grid-cols-2 @4xl/main:grid-cols-4 gap-2 @2xl/main:gap-2.5">
          {/* Total Students */}
          <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] @2xl/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                Total Students
              </span>
              <div className="w-5 h-5 @2xl/main:w-6 @2xl/main:h-6 rounded-md bg-primary-subtle flex items-center justify-center text-primary shrink-0">
                <Users className="w-3 h-3 @2xl/main:w-3.5 @2xl/main:h-3.5" />
              </div>
            </div>
            <div className="text-sm @2xl/main:text-base font-bold text-foreground mt-1 truncate">
              {isStudentsLoading ? (
                <Skeleton className="h-5 w-12 my-0.5" />
              ) : (
                `${studentsData?.total || 0} (${totalEnrolled} enrolled)`
              )}
            </div>
          </Card>

          {/* Classes */}
          <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] @2xl/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                Classes & Sections
              </span>
              <div className="w-5 h-5 @2xl/main:w-6 @2xl/main:h-6 rounded-md bg-info-subtle flex items-center justify-center text-info-subtle-foreground shrink-0">
                <Layers className="w-3 h-3 @2xl/main:w-3.5 @2xl/main:h-3.5" />
              </div>
            </div>
            <div className="text-sm @2xl/main:text-base font-bold text-foreground mt-1 truncate">
              {isClassesLoading ? (
                <Skeleton className="h-5 w-8 my-0.5" />
              ) : (
                `${classes.length} (${totalSubjects} subjects)`
              )}
            </div>
          </Card>

          {/* Assignments */}
          <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] @2xl/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                Assignments Posted
              </span>
              <div className="w-5 h-5 @2xl/main:w-6 @2xl/main:h-6 rounded-md bg-accent-gold/20 flex items-center justify-center text-foreground shrink-0">
                <FileText className="w-3 h-3 @2xl/main:w-3.5 @2xl/main:h-3.5 text-primary" />
              </div>
            </div>
            <div className="text-sm @2xl/main:text-base font-bold text-foreground mt-1">
              {isAssignmentsLoading ? (
                <Skeleton className="h-5 w-8 my-0.5" />
              ) : (
                assignments.length
              )}
            </div>
          </Card>

          {/* Upcoming Holidays */}
          <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] @2xl/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
                Upcoming Holidays
              </span>
              <div className="w-5 h-5 @2xl/main:w-6 @2xl/main:h-6 rounded-md bg-success-subtle flex items-center justify-center text-success-subtle-foreground shrink-0">
                <Calendar className="w-3 h-3 @2xl/main:w-3.5 @2xl/main:h-3.5" />
              </div>
            </div>
            <div className="text-sm @2xl/main:text-base font-bold text-foreground mt-1">
              {isHolidaysLoading ? (
                <Skeleton className="h-5 w-8 my-0.5" />
              ) : (
                upcomingHolidays.length
              )}
            </div>
          </Card>
        </div>

      {/* Two Column Layout: Assignments & Holidays */}
      <div className="grid grid-cols-1 @4xl/main:grid-cols-2 gap-3 @2xl/main:gap-4">
        {/* Recent Assignments */}
        <Card className="border-border-subtle min-w-0">
          <CardHeader className="flex flex-col @md/main:flex-row @md/main:items-center justify-between gap-2 pb-3">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="w-5 h-5 text-primary shrink-0" />
                <span className="truncate">Active Class Assignments</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Coursework posted to class groups
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => openModal("assignment.create", {})}
              className="text-xs h-8 shrink-0 self-start @md/main:self-auto"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              New Post
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {isAssignmentsLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="p-3 rounded-lg bg-surface border border-border-subtle space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <Skeleton className="h-3 w-48" />
                </div>
              ))
            ) : assignments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-xs">
                No assignments posted yet. Click &quot;New Post&quot; to distribute coursework.
              </div>
            ) : (
              assignments.slice(0, 4).map((group) => (
                <div
                  key={group._id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface border border-border-subtle"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <p className="font-semibold text-xs text-foreground truncate">
                        {group.class_name}
                      </p>
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 shrink-0">
                        {group.assignments.length} task{group.assignments.length !== 1 ? "s" : ""}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {group.assignments.map((a) => a.title).join(", ") || "Coursework details"}
                    </p>
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {formatDistanceToNow(new Date(group.date), { addSuffix: true })}
                  </span>
                </div>
              ))
            )}
            <Button className="w-full mt-2" variant="outline" size="sm" asChild>
              <Link href="/school/assignments">
                View All Assignments <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* Upcoming Holidays */}
        <Card className="border-border-subtle min-w-0">
          <CardHeader className="flex flex-col @md/main:flex-row @md/main:items-center justify-between gap-2 pb-3">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Calendar className="w-5 h-5 text-primary shrink-0" />
                <span className="truncate">Upcoming Holidays & Events</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Official calendar events for this session
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => openModal("holiday.upsert", {})}
              className="text-xs h-8 shrink-0 self-start @md/main:self-auto"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Holiday
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {isHolidaysLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="p-3 rounded-lg bg-surface border border-border-subtle space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-20 rounded-md" />
                  </div>
                  <Skeleton className="h-3 w-40" />
                </div>
              ))
            ) : upcomingHolidays.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-xs">
                No upcoming holidays scheduled in the calendar.
              </div>
            ) : (
              upcomingHolidays.map((holiday) => (
                <div
                  key={holiday._id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface border border-border-subtle"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-xs text-foreground truncate">
                      {holiday.title}
                    </p>
                    <p className="text-[10px] text-muted-foreground truncate">
                      {holiday.description || "Official School Holiday"}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px] shrink-0 font-mono">
                    {format(new Date(holiday.date), "dd MMM yyyy")}
                  </Badge>
                </div>
              ))
            )}
            <Button className="w-full mt-2" variant="outline" size="sm" asChild>
              <Link href="/school/holidays">
                Manage Academic Calendar <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Class Roster & Enrollment Overview */}
      <Card className="border-border-subtle overflow-hidden">
        <CardHeader className="flex flex-col @md/main:flex-row @md/main:items-center justify-between gap-2 pb-3">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <GraduationCap className="w-5 h-5 text-primary shrink-0" />
              <span className="truncate">Class Enrollment Roster</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Overview of active sections, subjects configured, and student distribution
            </CardDescription>
          </div>
          <Button
            size="sm"
            onClick={() => openModal("class.upsert", {})}
            className="text-xs h-8 shrink-0 self-start @md/main:self-auto"
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Add Class
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <div
            className="overflow-x-auto @4xl/main:max-h-[380px] @4xl/main:overflow-y-auto focus:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
            tabIndex={0}
            role="region"
            aria-label="Class enrollment roster"
          >
            <Table>
              <TableHeader className="bg-surface/95 backdrop-blur-xs sticky top-0 z-10">
                <TableRow>
                  <TableHead className="min-w-[140px]">Class Name</TableHead>
                  <TableHead className="min-w-[160px]">Enrolled Students</TableHead>
                  <TableHead className="min-w-[200px]">Subjects</TableHead>
                  <TableHead className="text-right min-w-[120px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isClassesLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell>
                        <div className="flex gap-1.5">
                          <Skeleton className="h-5 w-16 rounded-md" />
                          <Skeleton className="h-5 w-14 rounded-md" />
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Skeleton className="h-7 w-20 ml-auto rounded-lg" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : classes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground text-xs">
                      No classes configured for this academic session yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  classes.map((cls) => {
                    const studentCount = cls.students?.length || 0;
                    return (
                      <TableRow key={cls._id}>
                        <TableCell className="font-semibold text-foreground">
                          {cls.class_name}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-xs text-foreground">
                              {studentCount} student{studentCount !== 1 ? "s" : ""}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {cls.subjects?.map((sub) => (
                              <Badge key={sub._id} variant="secondary" className="text-[10px]">
                                {sub.name}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" asChild className="h-7 text-xs">
                            <Link href={`/school/marks?classname=${cls._id}`}>
                              Marks Entry
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
