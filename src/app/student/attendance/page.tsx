"use client";

import { useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import { Calendar, Check, X, CalendarDays, List } from "lucide-react";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

const attendanceData = [
  { date: "2024-01-22", status: "present" },
  { date: "2024-01-21", status: "present" },
  { date: "2024-01-20", status: "absent" },
  { date: "2024-01-19", status: "present" },
  { date: "2024-01-18", status: "present" },
  { date: "2024-01-17", status: "present" },
  { date: "2024-01-16", status: "absent" },
  { date: "2024-01-15", status: "present" },
  { date: "2024-01-14", status: "present" },
  { date: "2024-01-13", status: "present" },
  { date: "2024-01-12", status: "present" },
  { date: "2024-01-11", status: "absent" },
  { date: "2024-01-10", status: "present" },
  { date: "2024-01-09", status: "present" },
  { date: "2024-01-08", status: "present" },
  { date: "2024-02-05", status: "present" },
  { date: "2024-02-04", status: "absent" },
  { date: "2024-02-03", status: "present" },
  { date: "2024-02-02", status: "present" },
  { date: "2024-02-01", status: "present" },
];

export default function StudentAttendancePage() {
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [selectedMonth, setSelectedMonth] = useState("2024-01");

  const monthsAvailable = [
    ...new Set(attendanceData.map((a) => a.date.slice(0, 7))),
  ];

  const filteredAttendance = useMemo(
    () => attendanceData.filter((a) => a.date.startsWith(selectedMonth)),
    [selectedMonth]
  );

  const totalDays = filteredAttendance.length;
  const presentDays = filteredAttendance.filter(
    (a) => a.status === "present"
  ).length;
  const absentDays = totalDays - presentDays;
  const attendancePercentage =
    totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Attendance"
        description="View your daily attendance history by month"
      >
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Select Month" />
          </SelectTrigger>
          <SelectContent>
            {monthsAvailable.map((month) => (
              <SelectItem key={month} value={month}>
                {new Date(month + "-01").toLocaleString("default", {
                  month: "long",
                  year: "numeric",
                })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </PageHeader>

      {/* Stat Cards - Compact on mobile */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4">
        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate pb-1">
            Attendance Rate
          </div>
          <div className="text-lg sm:text-2xl font-bold text-primary">
            {attendancePercentage}%
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">This month</p>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate pb-1">
            Present Days
          </div>
          <div className="text-lg sm:text-2xl font-bold text-success-subtle-foreground">
            {presentDays}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">Days attended</p>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate pb-1">
            Absent Days
          </div>
          <div className="text-lg sm:text-2xl font-bold text-destructive">
            {absentDays}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">Days missed</p>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate pb-1">
            Total Days
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {totalDays}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">Academic sessions</p>
        </Card>
      </div>

      {/* Attendance Card */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-subtle pb-4">
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 text-primary" />
            <div>
              <CardTitle className="text-base font-semibold">Attendance Log</CardTitle>
              <CardDescription className="text-xs">
                {new Date(selectedMonth + "-01").toLocaleString("default", {
                  month: "long",
                  year: "numeric",
                })}
              </CardDescription>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              variant={viewMode === "list" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("list")}
            >
              <List className="w-4 h-4 mr-1" />
              List
            </Button>
            <Button
              variant={viewMode === "calendar" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("calendar")}
            >
              <CalendarDays className="w-4 h-4 mr-1" />
              Calendar
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {viewMode === "list" ? (
            <div className="space-y-2">
              {filteredAttendance.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">
                  No attendance record for this month.
                </p>
              ) : (
                filteredAttendance.map((record, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 rounded-lg bg-surface border border-border-subtle"
                  >
                    <p className="font-medium text-sm text-foreground">
                      {new Date(record.date).toLocaleDateString("en-US", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                    <Badge
                      variant={record.status === "present" ? "present" : "absent"}
                    >
                      {record.status === "present" ? (
                        <>
                          <Check className="w-3 h-3 mr-1" />
                          Present
                        </>
                      ) : (
                        <>
                          <X className="w-3 h-3 mr-1" />
                          Absent
                        </>
                      )}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-2">
              {filteredAttendance.map((record, index) => (
                <div
                  key={index}
                  className={`p-3 rounded-lg text-center text-sm border ${
                    record.status === "present"
                      ? "bg-success-subtle text-success-subtle-foreground border-success-border"
                      : "bg-destructive-subtle text-destructive-subtle-foreground border-destructive-border"
                  }`}
                >
                  <div className="font-semibold">
                    {new Date(record.date).getDate()}
                  </div>
                  <div className="text-[10px] font-medium uppercase mt-0.5">
                    {record.status === "present" ? "Present" : "Absent"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
