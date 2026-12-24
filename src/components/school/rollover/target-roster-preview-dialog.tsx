/* eslint-disable */
// @ts-nocheck
"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { useTargetClassRoster } from "@/features/rollover";
import { useRolloverStore } from "@/stores/rollover.store";
import { ClassRolloverPreviewItem } from "@/features/rollover/types.rollover";
import {
  Users,
  GraduationCap,
  AlertTriangle,
  Layers,
  ArrowDownRight,
  UserCheck,
} from "lucide-react";

export interface MergedRosterStudent {
  id: string;
  name: string;
  fatherName: string;
  serialNumber: number;
  rollNumber: string;
  image_url: string;
  type: "existing" | "draft";
  originLabel: string;
  action?: string;
  remarks?: string;
}

interface TargetRosterPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetSessionId: string;
  targetSessionName: string;
  sourceSessionId: string;
  classes?: ClassRolloverPreviewItem[];
  allTargetClasses?: { id: string; name: string }[];
  initialTargetClassId?: string;
  externalDrafts?: Record<string, unknown>[];
}

export function TargetRosterPreviewDialog({
  open,
  onOpenChange,
  targetSessionId,
  targetSessionName,
  sourceSessionId,
  classes = [],
  allTargetClasses = [],
  initialTargetClassId,
  externalDrafts,
}: TargetRosterPreviewDialogProps) {
  // Available target classes
  const availableTargetClasses = useMemo(() => {
    if (allTargetClasses && allTargetClasses.length > 0) {
      return allTargetClasses.map(c => ({ existingTargetClassId: c.id, sourceClassName: c.name }));
    }
    return classes.filter((c) => !!c.existingTargetClassId);
  }, [classes, allTargetClasses]);

  const [selectedTargetClassId, setSelectedTargetClassId] = useState<string>(
    initialTargetClassId || ""
  );

  useEffect(() => {
    if (initialTargetClassId) {
      setSelectedTargetClassId(initialTargetClassId);
    } else if (availableTargetClasses.length > 0 && !selectedTargetClassId) {
      setSelectedTargetClassId(availableTargetClasses[0].existingTargetClassId || "");
    }
  }, [initialTargetClassId, availableTargetClasses, selectedTargetClassId]);

  // Query existing enrolled students
  const { data: targetRosterData, isLoading: isRosterLoading } = useTargetClassRoster(
    targetSessionId,
    selectedTargetClassId
  );

  // Read all drafts from Zustand store
  const drafts = useRolloverStore((s) => s.drafts);

  // Map sourceClassId to className for clear labels
  const sourceClassNameMap = useMemo(() => {
    const map = new Map<string, string>();
    classes.forEach((c) => {
      map.set(c.sourceClassId, c.sourceClassName);
    });
    return map;
  }, [classes]);

  // Merge existing enrolled students with incoming drafts targeted to selectedTargetClassId
  const { mergedList, originCounts, rollCollisions, hasDuplicates } = useMemo(() => {
    const list: MergedRosterStudent[] = [];
    const counts: Record<string, number> = {};

    // 1. Add Existing Enrolled Students
    const seenStudentIds = new Set<string>();

    if (targetRosterData?.students) {
      targetRosterData.students.forEach((s) => {
        seenStudentIds.add(s._id);
        list.push({
          id: s._id,
          name: s.name,
          fatherName: s.fatherName,
          serialNumber: s.serialNumber,
          rollNumber: s.rollnumber,
          image_url: s.image_url,
          type: "existing",
          originLabel: "Already Enrolled",
        });
        counts["Already Enrolled"] = (counts["Already Enrolled"] || 0) + 1;
      });
    }

    // 2. Scan drafts (either externalDrafts or Zustand drafts)
    if (externalDrafts && externalDrafts.length > 0) {
      externalDrafts.forEach((item) => {
        const d = item as any;
        if (
          ["promote", "repeat", "jump"].includes(d.action) &&
          d.targetClassId === selectedTargetClassId &&
          !seenStudentIds.has(d.studentId)
        ) {
          seenStudentIds.add(d.studentId);
          const srcName = sourceClassNameMap.get(d.sourceClassId) || "Source Class";
          const label =
            d.action === "repeat"
              ? `Repeating (${srcName})`
              : d.action === "jump"
              ? `Class Jump (${srcName})`
              : `Promoting from ${srcName}`;

          list.push({
            id: d.studentId,
            name: d.name || "Student",
            fatherName: d.fatherName || "—",
            serialNumber: d.serialNumber || 0,
            rollNumber: d.newRollNumber || "—",
            image_url: d.image_url || "",
            type: "draft",
            originLabel: label,
            action: d.action,
            remarks: d.remarks,
          });

          counts[label] = (counts[label] || 0) + 1;
        }
      });
    } else {
      // Fallback: Scan all drafts matching sourceSessionId and targetSessionId from store
      Object.entries(drafts).forEach(([key, draftVal]) => {
      const studentDrafts = Array.isArray(draftVal) ? draftVal : draftVal?.students || [];
      // Key format: ${sourceSessionId}_${targetSessionId}_${selectedSourceClassId}
      const parts = key.split("_");
      if (parts.length >= 3) {
        const dSourceSession = parts[0];
        const dTargetSession = parts[1];
        const dSourceClass = parts.slice(2).join("_");

        if (dSourceSession === sourceSessionId && dTargetSession === targetSessionId) {
          const srcName = sourceClassNameMap.get(dSourceClass) || "Source Class";

          studentDrafts.forEach((d) => {
            if (
              ["promote", "repeat", "jump"].includes(d.action) &&
              d.targetClassId === selectedTargetClassId &&
              !seenStudentIds.has(d.studentId)
            ) {
              seenStudentIds.add(d.studentId);
              const label =
                d.action === "repeat"
                  ? `Repeating (${srcName})`
                  : d.action === "jump"
                  ? `Class Jump (${srcName})`
                  : `Promoting from ${srcName}`;

              list.push({
                id: d.studentId,
                name: d.name,
                fatherName: d.fatherName,
                serialNumber: d.serialNumber,
                rollNumber: d.newRollNumber || "—",
                image_url: d.image_url,
                type: "draft",
                originLabel: label,
                action: d.action,
                remarks: d.remarks,
              });

              counts[label] = (counts[label] || 0) + 1;
            }
          });
        }
      }
    });
    }

    // 3. Detect duplicate roll numbers
    const rollCounts = new Map<string, number>();
    list.forEach((s) => {
      const cleanRoll = s.rollNumber.trim().toLowerCase();
      if (cleanRoll && cleanRoll !== "—") {
        rollCounts.set(cleanRoll, (rollCounts.get(cleanRoll) || 0) + 1);
      }
    });

    let duplicateFound = false;
    for (const count of rollCounts.values()) {
      if (count > 1) {
        duplicateFound = true;
        break;
      }
    }

    // 4. Sort numerically by roll number, then serial number
    list.sort((a, b) => {
      const numA = parseInt(a.rollNumber, 10);
      const numB = parseInt(b.rollNumber, 10);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      if (!isNaN(numA)) return -1;
      if (!isNaN(numB)) return 1;
      return a.serialNumber - b.serialNumber;
    });

    return {
      mergedList: list,
      originCounts: counts,
      rollCollisions: rollCounts,
      hasDuplicates: duplicateFound,
    };
  }, [targetRosterData, drafts, externalDrafts, selectedTargetClassId, sourceSessionId, targetSessionId, sourceClassNameMap]);

  const selectedTargetClassName =
    classes.find((c) => c.existingTargetClassId === selectedTargetClassId)?.sourceClassName ||
    targetRosterData?.className ||
    "Selected Target Class";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[88vh] flex flex-col p-6 gap-4 overflow-hidden">
        <DialogHeader className="pb-2 border-b border-border-subtle">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-primary" />
                Target Class Projected Final Roster
              </DialogTitle>
              <DialogDescription className="text-xs">
                Review the combined classroom list for <strong>{targetSessionName}</strong> (existing students + incoming drafts).
              </DialogDescription>
            </div>

            {/* Target Class Switcher */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-foreground">Target Class:</span>
              <Select value={selectedTargetClassId} onValueChange={setSelectedTargetClassId}>
                <SelectTrigger className="h-8 text-xs w-48 bg-surface border-border-subtle font-medium">
                  <SelectValue placeholder="Select Class" />
                </SelectTrigger>
                <SelectContent>
                  {availableTargetClasses.map((c) => (
                    <SelectItem
                      key={c.existingTargetClassId}
                      value={c.existingTargetClassId!}
                      className="text-xs"
                    >
                      {c.sourceClassName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </DialogHeader>

        {/* Breakdown Stats Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <Card className="p-2.5 bg-card border-border-subtle shadow-2xs flex flex-col justify-center">
            <span className="text-[11px] text-muted-foreground font-medium flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-primary" />
              Total Projected
            </span>
            <span className="text-lg font-bold text-foreground">{mergedList.length}</span>
          </Card>

          <Card className="p-2.5 bg-card border-border-subtle shadow-2xs flex flex-col justify-center">
            <span className="text-[11px] text-muted-foreground font-medium flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5 text-blue-600" />
              Already Enrolled
            </span>
            <span className="text-lg font-bold text-blue-600">
              {targetRosterData?.students?.length || 0}
            </span>
          </Card>

          <Card className="p-2.5 bg-card border-border-subtle shadow-2xs flex flex-col justify-center col-span-2">
            <span className="text-[11px] text-muted-foreground font-medium flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-success" />
              Incoming Draft Promotions
            </span>
            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
              {Object.entries(originCounts)
                .filter(([label]) => label !== "Already Enrolled")
                .map(([label, count]) => (
                  <Badge key={label} variant="outline" className="text-[10px] px-1.5 py-0 bg-success/5 text-success border-success/20">
                    {count} {label}
                  </Badge>
                ))}
              {Object.keys(originCounts).filter((k) => k !== "Already Enrolled").length === 0 && (
                <span className="text-[11px] text-muted-foreground italic">No incoming drafts for this class yet</span>
              )}
            </div>
          </Card>
        </div>

        {/* Duplicate warning banner */}
        {hasDuplicates && (
          <div className="p-2.5 bg-destructive/10 border border-destructive/20 rounded-md text-xs text-destructive flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Duplicate roll numbers detected in <strong>{selectedTargetClassName}</strong>! Please fix roll numbers before finalizing promotions.
            </span>
          </div>
        )}

        {/* Merged Student Roster Table */}
        <div className="flex-1 min-h-0 overflow-y-auto border border-border-subtle rounded-lg bg-card shadow-2xs">
          {isRosterLoading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Loading projected target classroom roster...
            </div>
          ) : mergedList.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              No existing students or incoming promotion drafts for <strong>{selectedTargetClassName}</strong>.
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-surface sticky top-0 z-10 shadow-sm">
                <TableRow>
                  <TableHead className="text-xs font-semibold w-20 text-center">Roll No.</TableHead>
                  <TableHead className="text-xs font-semibold">Student</TableHead>
                  <TableHead className="text-xs font-semibold">Status / Origin</TableHead>
                  <TableHead className="text-xs font-semibold">Type</TableHead>
                  <TableHead className="text-xs font-semibold">Remarks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mergedList.map((student) => {
                  const cleanRoll = student.rollNumber.trim().toLowerCase();
                  const isDup = cleanRoll && (rollCollisions.get(cleanRoll) || 0) > 1;

                  return (
                    <TableRow
                      key={`${student.type}-${student.id}`}
                      className={`
                        ${isDup ? "bg-destructive/10 hover:bg-destructive/15 border-l-2 border-destructive" : "hover:bg-surface/50 border-l-2 border-transparent"}
                      `}
                    >
                      <TableCell className="text-center font-bold text-xs">
                        <span
                          className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs ${
                            isDup
                              ? "bg-destructive text-white font-black"
                              : "bg-surface font-semibold text-foreground border border-border-subtle"
                          }`}
                        >
                          {student.rollNumber}
                        </span>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-7 w-7 rounded-md">
                            <AvatarImage src={student.image_url} alt={student.name} />
                            <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
                              {student.name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-xs font-bold text-foreground">
                              {student.name}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              S/O: {student.fatherName || "—"} | S.No: {student.serialNumber}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-[10px] px-1.5 py-0.5 flex items-center gap-1 w-fit ${
                            student.type === "existing"
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-success/10 text-success border-success/30 font-medium"
                          }`}
                        >
                          {student.type === "existing" ? (
                            <UserCheck className="w-3 h-3" />
                          ) : (
                            <ArrowDownRight className="w-3 h-3 text-success" />
                          )}
                          {student.originLabel}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        {student.type === "existing" ? (
                          <span className="text-[11px] text-muted-foreground font-medium">
                            Enrolled
                          </span>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="text-[10px] px-1.5 py-0 capitalize"
                          >
                            {student.action || "Promoted"} Draft
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell className="text-xs text-muted-foreground">
                        {student.remarks || "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
