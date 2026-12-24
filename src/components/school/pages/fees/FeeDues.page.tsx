"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common/page-header";
import {
  CreditCard,
  Search,
  IndianRupee,
  AlertCircle,
  CheckCircle2,
  Clock,
  Percent,
  ChevronLeft,
  ChevronRight,
  Layers,
  FileSpreadsheet,
  Filter,
} from "lucide-react";
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useClasses } from "@/features/class";
import { useFeeDues, StudentFeeDuesItem } from "@/features/fees";
import { useModal } from "@/stores/modal.store";
import { useUrlFilters } from "@/hooks/use-url-filters";

const FEE_DUES_FILTER_DEFAULTS = {
  search: "",
  classId: "",
  status: "all",
  page: "1",
};

export default function FeeDuesPage() {
  const router = useRouter();
  const { openModal } = useModal();
  const { data: classes = [] } = useClasses();
  const { filters, setFilters } = useUrlFilters(FEE_DUES_FILTER_DEFAULTS);

  const [search, setSearch] = useState(filters.search);
  const classId = filters.classId;
  const status = filters.status || "all";
  const page = Math.max(1, parseInt(filters.page, 10) || 1);

  const setClassId = (val: string) => setFilters({ classId: val, page: "1" });
  const setStatus = (val: string) => setFilters({ status: val, page: "1" });
  const setPage = (val: number | ((prev: number) => number)) => {
    const next = typeof val === "function" ? val(page) : val;
    setFilters({ page: String(Math.max(1, next)) });
  };

  React.useEffect(() => {
    setSearch(filters.search);
  }, [filters.search]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (search !== filters.search) {
        setFilters({ search, page: "1" });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [search, filters.search, setFilters]);

  const { data, isLoading } = useFeeDues({
    classId: classId || undefined,
    status: status === "all" ? undefined : status,
    search: filters.search || undefined,
    page,
    limit: 20,
  });

  const students = data?.students || [];
  const metrics = data?.metrics || {
    totalExpected: 0,
    totalCollected: 0,
    totalDue: 0,
    totalOverdue: 0,
    paidStudentsCount: 0,
    partialStudentsCount: 0,
    unpaidStudentsCount: 0,
  };
  const totalPages = data?.totalPages || 1;

  const getStatusBadge = (itemStatus: string) => {
    switch (itemStatus) {
      case "paid":
        return (
          <Badge
            variant="default"
            className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200/50 hover:bg-emerald-500/20 text-[10px] font-medium gap-1 px-2 py-0.5"
          >
            <CheckCircle2 className="w-3 h-3" />
            Paid Fully
          </Badge>
        );
      case "partial":
        return (
          <Badge
            variant="default"
            className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200/50 hover:bg-amber-500/20 text-[10px] font-medium gap-1 px-2 py-0.5"
          >
            <Clock className="w-3 h-3" />
            Partial Due
          </Badge>
        );
      default:
        return (
          <Badge
            variant="default"
            className="bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20 text-[10px] font-medium gap-1 px-2 py-0.5"
          >
            <AlertCircle className="w-3 h-3" />
            Unpaid
          </Badge>
        );
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @2xl/main:gap-2.5">
      <PageHeader
        title="Fee Dues & Collections Register"
        description="Comprehensive financial accounts, student fee balances, and installment statuses"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5"
            onClick={() => router.push("/school/fees/structures")}
          >
            <Layers className="w-3.5 h-3.5" />
            Fee Structures
          </Button>
          <Button
            size="sm"
            className="h-8 text-xs gap-1.5"
            onClick={() => router.push("/school/fees/collect")}
          >
            <CreditCard className="w-3.5 h-3.5" />
            Collect Fee (POS)
          </Button>
        </div>
      </PageHeader>

      {/* Top Financial Metrics */}
      <div className="grid grid-cols-1 @md/main:grid-cols-2 @4xl/main:grid-cols-4 gap-1.5 @2xl/main:gap-2 shrink-0">
        <Card className="p-2 @2xl/main:p-2.5 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1.5 rounded-lg bg-primary-subtle text-primary shrink-0">
                <FileSpreadsheet className="w-3.5 h-3.5" />
              </div>
              <p className="text-[11px] @2xl/main:text-xs font-medium text-muted-foreground truncate">
                Total Expected
              </p>
            </div>
            <div className="text-sm @2xl/main:text-base font-bold font-mono tabular-nums text-foreground shrink-0">
              {isLoading ? (
                <Skeleton className="h-5 w-16" />
              ) : (
                `₹${metrics.totalExpected.toLocaleString("en-IN")}`
              )}
            </div>
          </div>
        </Card>

        <Card className="p-2 @2xl/main:p-2.5 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
              <p className="text-[11px] @2xl/main:text-xs font-medium text-muted-foreground truncate">
                Total Collected
              </p>
            </div>
            <div className="text-sm @2xl/main:text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
              {isLoading ? (
                <Skeleton className="h-5 w-16" />
              ) : (
                `₹${metrics.totalCollected.toLocaleString("en-IN")}`
              )}
            </div>
          </div>
        </Card>

        <Card className="p-2 @2xl/main:p-2.5 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                <Clock className="w-3.5 h-3.5" />
              </div>
              <p className="text-[11px] @2xl/main:text-xs font-medium text-muted-foreground truncate">
                Net Outstanding Due
              </p>
            </div>
            <div className="text-sm @2xl/main:text-base font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
              {isLoading ? (
                <Skeleton className="h-5 w-16" />
              ) : (
                `₹${metrics.totalDue.toLocaleString("en-IN")}`
              )}
            </div>
          </div>
        </Card>

        <Card className="p-2 @2xl/main:p-2.5 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1.5 rounded-lg bg-destructive/10 text-destructive shrink-0">
                <AlertCircle className="w-3.5 h-3.5" />
              </div>
              <p className="text-[11px] @2xl/main:text-xs font-medium text-muted-foreground truncate">
                Currently Overdue
              </p>
            </div>
            <div className="text-sm @2xl/main:text-base font-bold font-mono tabular-nums text-destructive shrink-0">
              {isLoading ? (
                <Skeleton className="h-5 w-16" />
              ) : (
                `₹${metrics.totalOverdue.toLocaleString("en-IN")}`
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-2 bg-surface p-2 @2xl/main:p-2.5 rounded-xl border border-border-subtle shrink-0">
        <div className="flex flex-1 flex-col @2xl/main:flex-row items-stretch @2xl/main:items-center gap-2 min-w-0">
          <div className="relative flex-1 min-w-0 @2xl/main:max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search student name or roll..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-8 h-8 bg-card border-border-subtle text-xs w-full"
            />
          </div>

          {/* Narrow Container Filter Sheet */}
          <div className="@2xl/main:hidden flex items-center justify-end">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs w-full @md/main:w-auto">
                  <Filter className="w-3.5 h-3.5 mr-1.5" />
                  Filters
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-2xl">
                <SheetHeader className="mb-4">
                  <SheetTitle className="text-left">Filters</SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-3">
                  <select
                    value={classId}
                    onChange={(e) => {
                      setClassId(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 text-xs bg-card border border-border-subtle rounded-lg px-2.5 text-foreground focus:ring-1 focus:ring-primary w-full"
                  >
                    <option value="">All Classes</option>
                    {classes.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.class_name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value);
                      setPage(1);
                    }}
                    className="h-9 text-xs bg-card border border-border-subtle rounded-lg px-2.5 text-foreground focus:ring-1 focus:ring-primary w-full"
                  >
                    <option value="all">All Payment Statuses</option>
                    <option value="unpaid">Unpaid Only</option>
                    <option value="partial">Partial Due</option>
                    <option value="paid">Fully Paid</option>
                  </select>
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Inline Filters */}
          <div className="hidden @2xl/main:flex items-center gap-2 shrink-0">
            <select
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value);
                setPage(1);
              }}
              className="h-8 text-xs bg-card border border-border-subtle rounded-lg px-2.5 text-foreground focus:ring-1 focus:ring-primary shrink-0"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.class_name}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="h-8 text-xs bg-card border border-border-subtle rounded-lg px-2.5 text-foreground focus:ring-1 focus:ring-primary shrink-0"
            >
              <option value="all">All Payment Statuses</option>
              <option value="unpaid">Unpaid Only</option>
              <option value="partial">Partial Due</option>
              <option value="paid">Fully Paid</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-muted-foreground hidden @4xl/main:block shrink-0 tabular-nums">
          Showing {students.length} students (Page {page} of {totalPages})
        </div>
      </div>

      {/* Main Content */}
      <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs border-border-subtle bg-card">
        {/* Stacked Cards (< @4xl/main) */}
        <div className="@4xl/main:hidden flex-1 min-h-0 overflow-y-auto divide-y divide-border-subtle">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="p-3 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-5 w-20" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                </div>
              </div>
            ))
          ) : students.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center text-muted-foreground">
              <IndianRupee className="w-8 h-8 mb-2 text-muted-foreground/50" />
              <p className="font-semibold text-foreground text-sm">No students found</p>
              <p className="text-xs text-muted-foreground mt-1">
                Try changing your class or status filters.
              </p>
            </div>
          ) : (
            students.map((student: StudentFeeDuesItem) => (
              <div key={student.studentId} className="p-3 space-y-2.5 hover:bg-surface/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-xs text-foreground truncate">
                      {student.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {student.className} • Roll: {student.rollnumber || "—"} • Reg: #{student.serialNumber}
                    </p>
                  </div>
                  <div className="shrink-0">{getStatusBadge(student.status)}</div>
                </div>

                <div className="grid grid-cols-2 @md/main:grid-cols-4 gap-2 text-xs bg-surface/50 rounded-lg p-2 border border-border-subtle/60">
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Annual Fee</span>
                    <span className="font-mono tabular-nums font-medium text-foreground">
                      ₹{student.totalFee.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Paid</span>
                    <span className="font-mono tabular-nums font-medium text-emerald-600 dark:text-emerald-400">
                      ₹{student.totalPaid.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Balance Due</span>
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        student.dueAmount > 0
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      ₹{student.dueAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Overdue</span>
                    <span
                      className={`font-mono tabular-nums ${
                        student.currentlyOverdue > 0
                          ? "font-bold text-destructive"
                          : "text-muted-foreground"
                      }`}
                    >
                      ₹{student.currentlyOverdue.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                    onClick={() =>
                      openModal("fee.concession", {
                        studentId: student.studentId,
                        studentName: student.name,
                      })
                    }
                    title="Apply Concession / Scholarship"
                  >
                    <Percent className="w-3.5 h-3.5 mr-1" />
                    Concession
                  </Button>
                  <Button
                    size="sm"
                    className="h-7 px-2.5 text-[11px] gap-1 bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={() =>
                      router.push(`/school/fees/collect?studentId=${student.studentId}`)
                    }
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    Collect
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Data Table (>= @4xl/main) */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Fee dues and student balances"
          className="hidden @4xl/main:block flex-1 min-h-0 overflow-y-auto overflow-x-auto"
        >
          <Table>
            <TableHeader className="bg-surface/95 backdrop-blur-xs sticky top-0 z-10">
              <TableRow>
                <TableHead className="min-w-[180px]">Student</TableHead>
                <TableHead className="min-w-[110px]">Class</TableHead>
                <TableHead className="min-w-[110px] text-right">Annual Fee</TableHead>
                <TableHead className="min-w-[110px] text-right">Paid Amount</TableHead>
                <TableHead className="min-w-[110px] text-right">Balance Due</TableHead>
                <TableHead className="min-w-[110px] text-right">Overdue</TableHead>
                <TableHead className="min-w-[100px] text-center">Status</TableHead>
                <TableHead className="text-right min-w-[180px]">Quick Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <TableRow key={idx}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16 mx-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-7 w-24 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : students.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center">
                      <IndianRupee className="w-8 h-8 mb-2 text-muted-foreground/50" />
                      <p className="font-semibold text-foreground text-sm">No students found</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Try changing your class or status filters.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                students.map((student: StudentFeeDuesItem) => (
                  <TableRow key={student.studentId} className="hover:bg-surface/50">
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold text-xs text-foreground">
                          {student.name}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Roll: {student.rollnumber || "—"} • Reg: #{student.serialNumber}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-medium text-foreground">
                        {student.className}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-xs font-medium text-foreground">
                      ₹{student.totalFee.toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      ₹{student.totalPaid.toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-xs font-semibold text-foreground">
                      {student.dueAmount > 0 ? (
                        <span className="text-amber-600 dark:text-amber-400">
                          ₹{student.dueAmount.toLocaleString("en-IN")}
                        </span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400">₹0</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-xs font-bold text-destructive">
                      {student.currentlyOverdue > 0 ? (
                        `₹${student.currentlyOverdue.toLocaleString("en-IN")}`
                      ) : (
                        <span className="text-muted-foreground font-normal">₹0</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {getStatusBadge(student.status)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                          onClick={() =>
                            openModal("fee.concession", {
                              studentId: student.studentId,
                              studentName: student.name,
                            })
                          }
                          title="Apply Concession / Scholarship"
                        >
                          <Percent className="w-3.5 h-3.5 mr-1" />
                          Concession
                        </Button>
                        <Button
                          size="sm"
                          className="h-7 px-2.5 text-[11px] gap-1 bg-primary text-primary-foreground hover:bg-primary/90"
                          onClick={() =>
                            router.push(`/school/fees/collect?studentId=${student.studentId}`)
                          }
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          Collect
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination bar */}
        {totalPages > 1 && (
          <div className="p-2.5 border-t border-border-subtle bg-surface/50 flex items-center justify-between text-xs shrink-0">
            <span className="text-muted-foreground tabular-nums">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
