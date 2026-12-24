"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageHeader } from "@/components/common/page-header";
import { useClasses } from "@/features/class";
import {
  useClassRollStatus,
  useAlignRollNumbers,
  RollNumberDraftItem,
} from "@/features/roll-number";
import {
  ArrowUp,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Hash,
  Sparkles,
  ArrowUpDown,
  ListOrdered,
} from "lucide-react";
import { toast } from "sonner";
import { useUrlFilters } from "@/hooks/use-url-filters";

const ROLL_NUMBER_FILTER_DEFAULTS = {
  classId: "",
};

export default function RollNumbersPage() {
  const { data: classes = [], isLoading: isClassesLoading } = useClasses();
  const { filters, setFilter } = useUrlFilters(ROLL_NUMBER_FILTER_DEFAULTS);

  const selectedClassId =
    classes.find((c) => c._id === filters.classId)?._id || classes[0]?._id || "";
  const setSelectedClassId = (val: string) => setFilter("classId", val);

  // Query roll status & student roster for selected class
  const {
    data: rollStatus,
    isLoading: isStatusLoading,
    refetch,
  } = useClassRollStatus(selectedClassId);

  // Mutation to commit aligned roll numbers
  const alignRollMutation = useAlignRollNumbers();

  // Local draft list of students in order
  const [studentsList, setStudentsList] = useState<RollNumberDraftItem[]>([]);

  // Sync draft list whenever server rollStatus changes
  useEffect(() => {
    if (rollStatus?.students) {
      setStudentsList(
        rollStatus.students.map((s) => ({
          studentId: s._id,
          name: s.name,
          fatherName: s.fatherName,
          serialNumber: s.serialNumber,
          currentRollNumber: s.currentRollNumber,
          newRollNumber: s.currentRollNumber,
          image_url: s.image_url,
        }))
      );
    } else {
      setStudentsList([]);
    }
  }, [rollStatus]);

  // Move a student up or down in the list using arrows
  const moveStudent = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= studentsList.length) return;

    const updated = [...studentsList];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);

    // Automatically reassign contiguous 1..N based on new order
    const resequenced = updated.map((s, idx) => ({
      ...s,
      newRollNumber: String(idx + 1),
    }));

    setStudentsList(resequenced);
  };

  // Resequence actions
  const handleResequenceAlphabetical = () => {
    const sorted = [...studentsList].sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
    );
    const resequenced = sorted.map((s, idx) => ({
      ...s,
      newRollNumber: String(idx + 1),
    }));
    setStudentsList(resequenced);
    toast.info("Sorted alphabetically (A–Z) and assigned sequential roll numbers (1..N)");
  };

  const handleResequencePreserveOrder = () => {
    // Keep current array order, just make numbers consecutive 1..N
    const resequenced = studentsList.map((s, idx) => ({
      ...s,
      newRollNumber: String(idx + 1),
    }));
    setStudentsList(resequenced);
    toast.info("Sequential roll numbers (1..N) applied to current list order");
  };

  const handleResequenceBySerial = () => {
    const sorted = [...studentsList].sort((a, b) => a.serialNumber - b.serialNumber);
    const resequenced = sorted.map((s, idx) => ({
      ...s,
      newRollNumber: String(idx + 1),
    }));
    setStudentsList(resequenced);
    toast.info("Sorted by admission/serial number and assigned sequential roll numbers (1..N)");
  };

  const handleResetToOriginal = () => {
    if (rollStatus?.students) {
      setStudentsList(
        rollStatus.students.map((s) => ({
          studentId: s._id,
          name: s.name,
          fatherName: s.fatherName,
          serialNumber: s.serialNumber,
          currentRollNumber: s.currentRollNumber,
          newRollNumber: s.currentRollNumber,
          image_url: s.image_url,
        }))
      );
      toast.info("Reset to original roll numbers");
    }
  };

  const handleManualRollChange = (studentId: string, value: string) => {
    setStudentsList((prev) =>
      prev.map((s) => (s.studentId === studentId ? { ...s, newRollNumber: value } : s))
    );
  };

  // Validation checks on draft list
  const rollCounts = useMemo(() => {
    const counts = new Map<string, number>();
    studentsList.forEach((s) => {
      const r = s.newRollNumber.trim().toLowerCase();
      if (r) counts.set(r, (counts.get(r) || 0) + 1);
    });
    return counts;
  }, [studentsList]);

  const hasDuplicateDrafts = useMemo(() => {
    for (const count of rollCounts.values()) {
      if (count > 1) return true;
    }
    return false;
  }, [rollCounts]);

  const hasEmptyDrafts = useMemo(() => {
    return studentsList.some((s) => !s.newRollNumber.trim());
  }, [studentsList]);

  const changedCount = useMemo(() => {
    return studentsList.filter(
      (s) => s.newRollNumber.trim() !== s.currentRollNumber.trim()
    ).length;
  }, [studentsList]);

  const handleSaveContiguousRolls = () => {
    if (!selectedClassId) {
      toast.error("Please select a class");
      return;
    }

    if (hasEmptyDrafts) {
      toast.error("Every student must have a valid roll number");
      return;
    }

    if (hasDuplicateDrafts) {
      toast.error("Duplicate roll numbers detected. Please ensure all roll numbers are unique.");
      return;
    }

    alignRollMutation.mutate({
      classId: selectedClassId,
      assignments: studentsList.map((s) => ({
        studentId: s.studentId,
        rollNumber: s.newRollNumber.trim(),
      })),
    });
  };

  const selectedClassObj = classes.find((c) => c._id === selectedClassId);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @md/main:gap-2.5">
      <PageHeader
        title="Roll Number Alignment & Contiguity"
        description="Audit class roll numbers, reorder students with arrows, and eliminate gaps"
      >
        {/* Class Selector in Header */}
        <div className="flex flex-wrap items-center gap-2 w-full @2xl/main:w-auto">
          <span className="text-xs font-semibold text-muted-foreground">Class:</span>
          <Select value={selectedClassId} onValueChange={setSelectedClassId}>
            <SelectTrigger className="h-8 text-xs w-full @md/main:w-48 bg-card border-border-subtle font-medium">
              <SelectValue placeholder="Select Class" />
            </SelectTrigger>
            <SelectContent>
              {classes.map((c) => (
                <SelectItem key={c._id} value={c._id} className="text-xs">
                  {c.class_name} ({c.students?.length || 0} students)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            title="Refresh"
            onClick={() => refetch()}
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </PageHeader>

      {/* Contiguity Status Banner */}
      {selectedClassObj && rollStatus && (
        <Card className="p-3 bg-card border-border-subtle shadow-2xs shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  rollStatus.isContiguous
                    ? "bg-success-subtle text-success border border-success-border"
                    : "bg-amber-50 text-amber-700 border border-amber-200"
                }`}
              >
                {rollStatus.isContiguous ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <AlertTriangle className="w-5 h-5" />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xs @2xl/main:text-sm font-bold text-foreground">
                    {rollStatus.className} &mdash;{" "}
                    {rollStatus.isContiguous
                      ? `Contiguous (1 to ${rollStatus.totalStudents})`
                      : "Gaps or Discrepancies Detected"}
                  </h3>
                  <Badge
                    variant={rollStatus.isContiguous ? "present" : "destructive"}
                    className="text-[10px]"
                  >
                    {rollStatus.isContiguous ? "100% Contiguous" : "Needs Alignment"}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {rollStatus.isContiguous
                    ? `All ${rollStatus.totalStudents} students have consecutive, unbroken roll numbers with no duplicates.`
                    : `${rollStatus.totalStudents} students enrolled. ` +
                      (rollStatus.hasDuplicates ? `Duplicates: [${rollStatus.duplicateRolls.join(", ")}]. ` : "") +
                      (rollStatus.missingNumbers.length > 0 ? `Missing numbers in sequence: [${rollStatus.missingNumbers.slice(0, 8).join(", ")}${rollStatus.missingNumbers.length > 8 ? "..." : ""}].` : "")}
                </p>
              </div>
            </div>

            {/* Quick Resequence Action Buttons */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-[11px] px-2.5"
                onClick={handleResequenceAlphabetical}
                title="Sort names alphabetically and assign 1..N"
              >
                <ArrowUpDown className="w-3 h-3 mr-1 text-primary" />
                Alphabetical (A–Z) &rarr; 1..N
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="h-7 text-[11px] px-2.5"
                onClick={handleResequencePreserveOrder}
                title="Keep order and close any gaps"
              >
                <ListOrdered className="w-3 h-3 mr-1 text-accent-gold" />
                Close Gaps (1..N)
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="h-7 text-[11px] px-2.5"
                onClick={handleResequenceBySerial}
                title="Sort by Admission / Serial Number"
              >
                <Hash className="w-3 h-3 mr-1 text-purple-600" />
                By Serial &rarr; 1..N
              </Button>

              {changedCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-[11px] px-2 text-muted-foreground"
                  onClick={handleResetToOriginal}
                >
                  Reset
                </Button>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Main Student List Table with Arrows */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Roll number alignment table"
        className="flex-1 min-h-0 overflow-y-auto overflow-x-auto border border-border-subtle rounded-lg bg-card shadow-2xs"
      >
        {isClassesLoading || isStatusLoading ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            Loading class roll numbers...
          </div>
        ) : !selectedClassId ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            Please select a class from the dropdown above.
          </div>
        ) : studentsList.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">
            No students currently enrolled in this class.
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-surface sticky top-0 z-10">
              <TableRow>
                <TableHead className="text-xs font-semibold w-20 text-center">
                  Move
                </TableHead>
                <TableHead className="text-xs font-semibold w-28 text-center">
                  New Roll No
                </TableHead>
                <TableHead className="text-xs font-semibold w-28 text-center">
                  Current Roll
                </TableHead>
                <TableHead className="text-xs font-semibold">
                  Student Name
                </TableHead>
                <TableHead className="text-xs font-semibold">
                  Father&apos;s Name
                </TableHead>
                <TableHead className="text-xs font-semibold w-32 text-center">
                  Serial / Adm No
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {studentsList.map((student, idx) => {
                const isFirst = idx === 0;
                const isLast = idx === studentsList.length - 1;
                const cleanNew = student.newRollNumber.trim().toLowerCase();
                const isDuplicate = cleanNew && (rollCounts.get(cleanNew) || 0) > 1;
                const isChanged = student.newRollNumber.trim() !== student.currentRollNumber.trim();

                return (
                  <TableRow
                    key={student.studentId}
                    className={`hover:bg-surface/50 transition-colors ${
                      isChanged ? "bg-primary/5" : ""
                    }`}
                  >
                    {/* Move with Arrows */}
                    <TableCell className="text-center p-1">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 rounded-md hover:bg-surface text-muted-foreground hover:text-foreground disabled:opacity-20 cursor-pointer"
                          disabled={isFirst}
                          onClick={() => moveStudent(idx, "up")}
                          title="Move Up (resequences numbers)"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 rounded-md hover:bg-surface text-muted-foreground hover:text-foreground disabled:opacity-20 cursor-pointer"
                          disabled={isLast}
                          onClick={() => moveStudent(idx, "down")}
                          title="Move Down (resequences numbers)"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>

                    {/* New Roll Number Input */}
                    <TableCell className="text-center p-1.5">
                      <div className="relative max-w-[90px] mx-auto">
                        <Input
                          value={student.newRollNumber}
                          onChange={(e) =>
                            handleManualRollChange(student.studentId, e.target.value)
                          }
                          className={`h-7 text-xs font-bold text-center px-1 ${
                            isDuplicate
                              ? "border-destructive bg-destructive/10 text-destructive focus-visible:ring-destructive"
                              : isChanged
                              ? "border-primary font-extrabold bg-primary-subtle text-primary"
                              : "bg-surface border-border-subtle"
                          }`}
                        />
                        {isDuplicate && (
                          <span
                            title="Duplicate roll number"
                            className="absolute -right-2 -top-1 text-destructive"
                          >
                            <AlertTriangle className="w-3.5 h-3.5 fill-destructive text-white" />
                          </span>
                        )}
                      </div>
                    </TableCell>

                    {/* Current Roll */}
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1 text-xs">
                        <span className="font-semibold text-muted-foreground">
                          {student.currentRollNumber}
                        </span>
                        {isChanged && (
                          <Badge
                            variant="outline"
                            className="text-[9px] px-1 py-0 bg-success-subtle text-success-subtle-foreground border-success-border font-bold flex items-center gap-0.5"
                          >
                            <ArrowRight className="w-2.5 h-2.5" />
                            {student.newRollNumber}
                          </Badge>
                        )}
                      </div>
                    </TableCell>

                    {/* Student Name & Avatar */}
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-7 w-7 rounded-md">
                          <AvatarImage src={student.image_url} alt={student.name} />
                          <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
                            {student.name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-xs font-bold text-foreground">
                          {student.name}
                        </span>
                      </div>
                    </TableCell>

                    {/* Father's Name */}
                    <TableCell className="text-xs text-muted-foreground">
                      {student.fatherName || "—"}
                    </TableCell>

                    {/* Serial / Admission Number */}
                    <TableCell className="text-center text-xs font-mono font-medium text-muted-foreground">
                      {student.serialNumber}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Bottom Save Action Bar */}
      <Card className="p-2.5 bg-card border-border-subtle shadow-2xs shrink-0 flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-2.5">
        <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            Total Students: <strong className="text-foreground">{studentsList.length}</strong>
          </span>
          <span>
            Changed:{" "}
            <strong className={changedCount > 0 ? "text-primary font-bold" : "text-foreground"}>
              {changedCount}
            </strong>
          </span>
          {hasDuplicateDrafts && (
            <span className="text-destructive font-bold flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Duplicate roll numbers detected!
            </span>
          )}
          {hasEmptyDrafts && (
            <span className="text-destructive font-bold flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              Empty roll numbers found!
            </span>
          )}
        </div>

        <Button
          size="sm"
          className="h-8 text-xs font-semibold shadow-2xs w-full @2xl/main:w-auto"
          disabled={
            alignRollMutation.isPending ||
            studentsList.length === 0 ||
            hasDuplicateDrafts ||
            hasEmptyDrafts ||
            changedCount === 0
          }
          onClick={handleSaveContiguousRolls}
        >
          <Sparkles className="w-3.5 h-3.5 mr-1.5" />
          {alignRollMutation.isPending
            ? "Saving Changes..."
            : `Save & Commit Roll Numbers (${changedCount} modified)`}
        </Button>
      </Card>
    </div>
  );
}
