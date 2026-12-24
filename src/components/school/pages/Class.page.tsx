"use client";

import React, { useEffect, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  BookOpen,
  Edit,
  GraduationCap,
  LayoutGrid,
  List,
  Plus,
  Search,
  Users,
  ClipboardCheck,
  Award,
  Layers,
  X,
  Filter,
} from "lucide-react";
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useModal } from "@/stores/modal.store";
import { ClassSummary, useClasses } from "@/features/class";
import { useUrlFilters } from "@/hooks/use-url-filters";

const CLASS_FILTER_DEFAULTS = {
  search: "",
  view: "grid",
};

function ClassesPage() {
  const { data: classes = [], isLoading } = useClasses();
  const { openModal } = useModal();
  const { filters, setFilter } = useUrlFilters(CLASS_FILTER_DEFAULTS);
  const searchQuery = filters.search;
  const viewMode = (filters.view === "table" ? "table" : "grid") as "grid" | "table";
  const setSearchQuery = (val: string) => setFilter("search", val);
  const setViewMode = (val: "grid" | "table") => setFilter("view", val);
  const searchParams = useSearchParams();
  const errMessage = searchParams.get("message");

  useEffect(() => {
    if (errMessage) toast.error(errMessage);
  }, [errMessage]);

  // Derived metrics
  const totalStudents = useMemo(() => {
    return classes.reduce((sum, cls) => sum + (cls.students?.length || 0), 0);
  }, [classes]);

  const allUniqueSubjects = useMemo(() => {
    const set = new Set<string>();
    classes.forEach((cls) => {
      cls.subjects?.forEach((sub) => set.add(sub.name.trim().toLowerCase()));
    });
    return set.size;
  }, [classes]);

  const avgStudentsPerClass = useMemo(() => {
    if (classes.length === 0) return 0;
    return Math.round(totalStudents / classes.length);
  }, [classes, totalStudents]);

  // Filtered classes
  const filteredClasses = useMemo(() => {
    if (!searchQuery.trim()) return classes;
    const q = searchQuery.toLowerCase();
    return classes.filter(
      (cls) =>
        cls.class_name.toLowerCase().includes(q) ||
        cls.subjects.some((s) => s.name.toLowerCase().includes(q))
    );
  }, [classes, searchQuery]);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @2xl/main:gap-2.5">
      <PageHeader
        title="Class Management"
        description="Configure class sections and curriculum subjects"
      >
        <Button size="sm" className="w-full @2xl/main:w-auto h-8 text-xs" onClick={() => openModal("class.upsert", {})}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add Class
        </Button>
      </PageHeader>

      {/* Top Metrics Cards - Hidden on Narrow Containers */}
      <div className="hidden @md/main:grid @md/main:grid-cols-2 @4xl/main:grid-cols-4 gap-2 @2xl/main:gap-2.5 shrink-0">
        <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] @2xl/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Classes
            </span>
            <div className="w-5 h-5 @2xl/main:w-6 @2xl/main:h-6 rounded-md bg-primary-subtle flex items-center justify-center text-primary shrink-0">
              <Layers className="w-3 h-3 @2xl/main:w-3.5 @2xl/main:h-3.5" />
            </div>
          </div>
          <div className="text-sm @2xl/main:text-base font-bold text-foreground mt-0.5">
            {isLoading ? <Skeleton className="h-5 w-8 my-0.5" /> : classes.length}
          </div>
        </Card>

        <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] @2xl/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Enrolled
            </span>
            <div className="w-5 h-5 @2xl/main:w-6 @2xl/main:h-6 rounded-md bg-success-subtle flex items-center justify-center text-success-subtle-foreground shrink-0">
              <Users className="w-3 h-3 @2xl/main:w-3.5 @2xl/main:h-3.5" />
            </div>
          </div>
          <div className="text-sm @2xl/main:text-base font-bold text-foreground mt-0.5">
            {isLoading ? <Skeleton className="h-5 w-12 my-0.5" /> : totalStudents}
          </div>
        </Card>

        <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] @2xl/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Unique Subjects
            </span>
            <div className="w-5 h-5 @2xl/main:w-6 @2xl/main:h-6 rounded-md bg-info-subtle flex items-center justify-center text-info-subtle-foreground shrink-0">
              <BookOpen className="w-3 h-3 @2xl/main:w-3.5 @2xl/main:h-3.5" />
            </div>
          </div>
          <div className="text-sm @2xl/main:text-base font-bold text-foreground mt-0.5">
            {isLoading ? <Skeleton className="h-5 w-8 my-0.5" /> : allUniqueSubjects}
          </div>
        </Card>

        <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] @2xl/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Avg Class Size
            </span>
            <div className="w-5 h-5 @2xl/main:w-6 @2xl/main:h-6 rounded-md bg-warning-subtle flex items-center justify-center text-warning-subtle-foreground shrink-0">
              <GraduationCap className="w-3 h-3 @2xl/main:w-3.5 @2xl/main:h-3.5" />
            </div>
          </div>
          <div className="text-sm @2xl/main:text-base font-bold text-foreground mt-0.5">
            {isLoading ? <Skeleton className="h-5 w-8 my-0.5" /> : avgStudentsPerClass}
          </div>
        </Card>
      </div>

      {/* Filter and View Bar */}
      <div className="bg-surface p-2 @2xl/main:p-2.5 rounded-xl border border-border-subtle shrink-0">
        <div className="flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-2">
          <div className="relative flex-1 min-w-0 @2xl/main:max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search classes or subjects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 bg-card border-border-subtle text-xs w-full"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Narrow Container Filter Sheet */}
          <div className="@2xl/main:hidden flex items-center justify-end">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 px-2 text-xs">
                  <Filter className="w-3.5 h-3.5 mr-1" />
                  View Options
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-2xl">
                <SheetHeader className="mb-4">
                  <SheetTitle className="text-left">View Options</SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-3">
                  <div className="bg-card border border-border-subtle rounded-lg p-0.5 flex flex-col gap-0.5">
                    <Button
                      variant={viewMode === "grid" ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("grid")}
                      className="h-8 px-2 text-xs justify-start"
                    >
                      <LayoutGrid className="h-4 w-4 mr-2" />
                      Grid View
                    </Button>
                    <Button
                      variant={viewMode === "table" ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("table")}
                      className="h-8 px-2 text-xs justify-start"
                    >
                      <List className="h-4 w-4 mr-2" />
                      Table View
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Wide Container Inline View Toggle */}
          <div className="hidden @2xl/main:flex items-center gap-2 shrink-0">
            <div className="bg-card border border-border-subtle rounded-lg p-0.5 flex items-center gap-0.5 shadow-2xs shrink-0">
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="h-7 px-2 text-xs gap-1"
              >
                <LayoutGrid className="h-3 w-3" />
                Grid
              </Button>
              <Button
                variant={viewMode === "table" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className="h-7 px-2 text-xs gap-1"
              >
                <List className="h-3 w-3" />
                Table
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {isLoading ? (
        viewMode === "grid" ? (
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto pr-1">
              <div className="grid grid-cols-1 @2xl/main:grid-cols-2 @4xl/main:grid-cols-3 gap-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Card key={i} className="border-border-subtle bg-card p-4 space-y-3">
                    <div className="flex items-center gap-2.5">
                      <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
                      <div className="space-y-1 flex-1">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </div>
                    <div className="p-2.5 bg-surface rounded-lg space-y-1.5">
                      <Skeleton className="h-2.5 w-14" />
                      <div className="flex gap-1">
                        <Skeleton className="h-4 w-14 rounded" />
                        <Skeleton className="h-4 w-12 rounded" />
                      </div>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Skeleton className="h-7 flex-1 rounded" />
                      <Skeleton className="h-7 flex-1 rounded" />
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs border-border-subtle bg-card">
            <div
              className="flex-1 min-h-0 overflow-y-auto overflow-x-auto focus:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
              tabIndex={0}
              role="region"
              aria-label="Classes loading table"
            >
              <Table>
                <TableHeader className="bg-surface/95 backdrop-blur-xs sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="w-[200px] min-w-[140px]">Class Name</TableHead>
                    <TableHead className="min-w-[120px]">Students</TableHead>
                    <TableHead className="min-w-[180px]">Subjects</TableHead>
                    <TableHead className="text-right min-w-[140px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16 rounded-full" /></TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Skeleton className="h-4 w-14 rounded" />
                          <Skeleton className="h-4 w-12 rounded" />
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Skeleton className="h-7 w-20 ml-auto rounded" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        )
      ) : classes.length === 0 ? (
        <Card className="flex-1 min-h-0 border-dashed border-2 flex items-center justify-center p-8 text-center bg-card">
          <div className="max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 bg-primary-subtle text-primary rounded-2xl flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-foreground">
              No Classes Configured Yet
            </h2>
            <p className="text-xs text-muted-foreground">
              {errMessage ||
                "Get started by adding your institution's class sections and assigning subjects."}
            </p>
            <div className="pt-2">
              <Button size="sm" onClick={() => openModal("class.upsert", {})}>
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Add First Class
              </Button>
            </div>
          </div>
        </Card>
      ) : filteredClasses.length === 0 ? (
        <Card className="flex-1 min-h-0 border-dashed flex items-center justify-center p-8 text-center bg-card">
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">
              No classes matching &quot;{searchQuery}&quot;
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSearchQuery("")}
              className="mt-1 text-xs"
            >
              Clear search
            </Button>
          </div>
        </Card>
      ) : viewMode === "grid" ? (
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 @2xl/main:grid-cols-2 @4xl/main:grid-cols-3 gap-3 pb-2">
              {filteredClasses.map((cls) => (
                <ClassCard key={cls._id} cls={cls} onEdit={() => openModal("class.upsert", { class: cls })} onAssign={() => {
                  if (cls.subjects.some((s) => s.isOptional)) {
                    openModal("class.optional_subjects", { class: cls });
                  } else {
                    toast.info("No optional subjects defined for this class.");
                  }
                }} />
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Table View */
        <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs border-border-subtle bg-card">
          <div
            className="flex-1 min-h-0 overflow-y-auto overflow-x-auto focus:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
            tabIndex={0}
            role="region"
            aria-label="Classes table"
          >
            <Table>
              <TableHeader className="bg-surface/95 backdrop-blur-xs sticky top-0 z-10">
                <TableRow>
                  <TableHead className="w-[200px] min-w-[140px]">Class Name</TableHead>
                  <TableHead className="min-w-[140px]">Students</TableHead>
                  <TableHead className="min-w-[200px]">Subjects</TableHead>
                  <TableHead className="text-right min-w-[140px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClasses.map((cls) => (
                  <TableRow key={cls._id}>
                    <TableCell className="font-bold text-foreground">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-primary-subtle text-primary flex items-center justify-center font-bold text-xs shrink-0">
                          {cls.class_name.slice(0, 2).toUpperCase()}
                        </div>
                        <span className="text-xs @2xl/main:text-sm">{cls.class_name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="present" className="text-[11px]">
                        <Users className="w-3 h-3 mr-1" />
                        {cls.students.length} Students
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1 max-w-[320px]">
                        {cls.subjects.slice(0, 2).map((sub) => (
                          <Badge
                            key={sub._id}
                            variant="secondary"
                            className="text-[11px] px-1.5 py-0 font-medium"
                          >
                            {sub.name}
                          </Badge>
                        ))}
                        {cls.subjects.length > 2 && (
                          <Badge
                            variant="outline"
                            className="text-[10px] font-semibold text-muted-foreground px-1 py-0 bg-surface border-border-subtle"
                            title={cls.subjects.slice(2).map((s) => s.name).join(", ")}
                          >
                            +{cls.subjects.length - 2} more
                          </Badge>
                        )}
                        {cls.subjects.length === 0 && (
                          <span className="text-xs text-muted-foreground italic">
                            None
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (cls.subjects.some((s) => s.isOptional)) {
                              openModal("class.optional_subjects", { class: cls });
                            } else {
                              toast.info("No optional subjects defined for this class.");
                            }
                          }}
                          className="h-7 text-xs gap-1 px-2"
                        >
                          <BookOpen className="w-3 h-3" />
                          Assign
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openModal("class.upsert", { class: cls })}
                          className="h-7 text-xs gap-1 px-2"
                        >
                          <Edit className="w-3 h-3" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          className="h-7 text-xs px-2"
                        >
                          <Link href={`/school/students?classId=${cls._id}`}>View</Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  );
}

function ClassCard({ cls, onEdit, onAssign }: { cls: ClassSummary; onEdit: () => void; onAssign: () => void }) {
  return (
    <Card className="flex flex-col justify-between transition-all duration-200 hover:shadow-md border-border-subtle bg-card">
      <div>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary flex items-center justify-center font-bold text-sm shrink-0 border border-primary/20">
                {cls.class_name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <CardTitle className="text-lg font-bold text-foreground">
                  {cls.class_name}
                </CardTitle>
                <CardDescription className="text-xs flex items-center gap-1.5 mt-0.5">
                  <Users className="w-3.5 h-3.5 text-primary" />
                  <span className="font-semibold text-foreground">
                    {cls.students.length}
                  </span>{" "}
                  enrolled student{cls.students.length === 1 ? "" : "s"}
                </CardDescription>
              </div>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              title="Edit Class & Subjects"
              onClick={onEdit}
            >
              <Edit className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pb-4">
          <div className="bg-surface rounded-xl p-3 border border-border-subtle space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-medium flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-primary" />
                Subjects
              </span>
              <span className="text-[11px] font-semibold bg-card px-1.5 py-0.5 rounded-md border border-border-subtle">
                {cls.subjects.length} Total
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {cls.subjects.slice(0, 6).map((sub) => (
                <Badge
                  key={sub._id}
                  variant="secondary"
                  className="text-xs font-normal bg-card border border-border-subtle"
                >
                  {sub.name}
                </Badge>
              ))}
              {cls.subjects.length > 6 && (
                <Badge
                  variant="outline"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  +{cls.subjects.length - 6} more
                </Badge>
              )}
              {cls.subjects.length === 0 && (
                <span className="text-xs text-muted-foreground italic">
                  No subjects assigned
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </div>

      <CardFooter className="pb-4 px-5 flex flex-wrap items-center gap-2 border-t border-border-subtle/50 pt-3">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 text-xs px-2"
          onClick={onAssign}
        >
          <BookOpen className="w-3.5 h-3.5 mr-1" />
          Assign
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="flex-1 text-xs"
          asChild
        >
          <Link href={`/school/students?classId=${cls._id}`}>
            <Users className="w-3.5 h-3.5 mr-1" />
            Students
          </Link>
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="flex-1 text-xs"
          asChild
        >
          <Link href={`/school/attendance?class=${cls._id}`}>
            <ClipboardCheck className="w-3.5 h-3.5 mr-1" />
            Attendance
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0 text-xs px-2"
          asChild
          title="Enter subject marks"
        >
          <Link href={`/school/marks?classname=${cls._id}`}>
            <Award className="w-4 h-4 text-accent-gold" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

export default ClassesPage;
