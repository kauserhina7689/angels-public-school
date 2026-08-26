"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useModal } from "@/stores/modal.store";
import { ClassSummary, useClasses } from "@/features/class";

function ClassesPage() {
  const { data: classes = [], isLoading } = useClasses();
  const { openModal } = useModal();
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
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
    <div className="space-y-6">
      <PageHeader
        title="Manage Classes"
        description="View classes, subjects, enrolled students, and academic curriculum"
      >
        <Button size="sm" className="shadow-xs" onClick={() => openModal("class.upsert", {})}>
          <Plus className="w-4 h-4 mr-1.5" />
          Add Class
        </Button>
      </PageHeader>

      {/* Top Metrics Cards - Compact on mobile */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Classes
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-primary-subtle flex items-center justify-center text-primary shrink-0">
              <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {classes.length}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">
            Active sections
          </p>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Enrolled
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-success-subtle flex items-center justify-center text-success-subtle-foreground shrink-0">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {totalStudents}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">
            Enrolled students
          </p>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Unique Subjects
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-info-subtle flex items-center justify-center text-info-subtle-foreground shrink-0">
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {allUniqueSubjects}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">
            Curriculum disciplines
          </p>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Avg Class Size
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-warning-subtle flex items-center justify-center text-warning-subtle-foreground shrink-0">
              <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {avgStudentsPerClass}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">
            Students per section
          </p>
        </Card>
      </div>

      {/* Filter and View Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface p-3 rounded-2xl border border-border-subtle">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search classes or subjects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 bg-card border-border-subtle text-xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-card border border-border-subtle rounded-xl p-1 flex items-center gap-1 shadow-2xs">
            <Button
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("grid")}
              className="h-7 px-2.5 text-xs gap-1.5"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </Button>
            <Button
              variant={viewMode === "table" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("table")}
              className="h-7 px-2.5 text-xs gap-1.5"
            >
              <List className="h-3.5 w-3.5" />
              Table
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {!isLoading && classes.length === 0 ? (
        <Card className="col-span-full min-h-[40vh] border-dashed border-2 flex items-center justify-center p-12 text-center">
          <div className="max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 bg-primary-subtle text-primary rounded-2xl flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-foreground">
              No Classes Configured Yet
            </h2>
            <p className="text-xs text-muted-foreground">
              {errMessage ||
                "Get started by adding your institution's class sections and assigning subjects."}
            </p>
            <div className="pt-2">
              <Button onClick={() => openModal("class.upsert", {})}>
                Add First Class
              </Button>
            </div>
          </div>
        </Card>
      ) : filteredClasses.length === 0 ? (
        <Card className="p-8 text-center border-dashed">
          <p className="text-sm text-muted-foreground">
            No classes or subjects matching &quot;{searchQuery}&quot;
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSearchQuery("")}
            className="mt-2 text-xs text-primary"
          >
            Clear search
          </Button>
        </Card>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredClasses.map((cls) => (
            <ClassCard key={cls._id} cls={cls} onEdit={() => openModal("class.upsert", { class: cls })} />
          ))}
        </div>
      ) : (
        /* Table View */
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[200px]">Class Name</TableHead>
                <TableHead>Students</TableHead>
                <TableHead>Subjects</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClasses.map((cls) => (
                <TableRow key={cls._id}>
                  <TableCell className="font-bold text-foreground">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-primary-subtle text-primary flex items-center justify-center font-bold text-xs">
                        {cls.class_name.slice(0, 2).toUpperCase()}
                      </div>
                      <span>{cls.class_name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="present" className="text-xs">
                      <Users className="w-3 h-3 mr-1" />
                      {cls.students.length} Students
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1.5 max-w-[320px]">
                      {cls.subjects.slice(0, 2).map((sub) => (
                        <Badge
                          key={sub._id}
                          variant="secondary"
                          className="text-xs px-2 py-0.5 font-medium"
                        >
                          {sub.name}
                        </Badge>
                      ))}
                      {cls.subjects.length > 2 && (
                        <Badge
                          variant="outline"
                          className="text-[11px] font-semibold text-muted-foreground px-1.5 py-0.5 bg-surface border-border-subtle"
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
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openModal("class.upsert", { class: cls })}
                        className="h-8 text-xs gap-1"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="h-8 text-xs"
                      >
                        <Link href="/school/students">View</Link>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}

function ClassCard({ cls, onEdit }: { cls: ClassSummary; onEdit: () => void }) {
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

      <CardFooter className="pt-0 pb-4 px-6 flex items-center gap-2 border-t border-border-subtle/50 pt-3">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 text-xs"
          asChild
        >
          <Link href="/school/students">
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
          <Link href="/school/attendance">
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
