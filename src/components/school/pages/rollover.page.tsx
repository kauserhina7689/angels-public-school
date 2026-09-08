"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageHeader } from "@/components/common/page-header";
import { useSessions } from "@/features/session";
import {
  useRolloverPreview,
  useCopyClasses,
  useStudentsForPromotion,
  usePromoteStudents,
  PromotionAction,
  StudentPromotionDraftState,
} from "@/features/rollover";
import { useSessionStore } from "@/stores/session.store";
import {
  ArrowRight,
  Copy,
  GraduationCap,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  UserCheck,
  Layers,
  ListChecks,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";

export default function RolloverPage() {
  const { data: sessions = [] } = useSessions();
  const currentSessionId = useSessionStore((s) => s.sessionId);

  // Default source to active session, target to next session if available
  const [sourceSessionId, setSourceSessionId] = useState<string>("");
  const [targetSessionId, setTargetSessionId] = useState<string>("");

  useEffect(() => {
    if (sessions.length > 0 && !sourceSessionId) {
      const active = sessions.find((s) => s._id === currentSessionId) || sessions[0];
      setSourceSessionId(active._id);

      // Find next session chronologically
      const activeIdx = sessions.findIndex((s) => s._id === active._id);
      if (activeIdx !== -1 && activeIdx < sessions.length - 1) {
        setTargetSessionId(sessions[activeIdx + 1]._id);
      } else if (sessions.length > 1) {
        const other = sessions.find((s) => s._id !== active._id);
        if (other) setTargetSessionId(other._id);
      }
    }
  }, [sessions, currentSessionId, sourceSessionId]);

  // Rollover Preview data (classes in source vs target)
  const {
    data: preview,
    isLoading: isPreviewLoading,
    refetch: refetchPreview,
  } = useRolloverPreview(sourceSessionId, targetSessionId);

  // Copy classes mutation
  const copyClassesMutation = useCopyClasses();

  // Promotion Tab state
  const [selectedSourceClassId, setSelectedSourceClassId] = useState<string>("");
  const [defaultTargetClassId, setDefaultTargetClassId] = useState<string>("");

  // Auto-select first source class when preview loads
  useEffect(() => {
    if (preview?.classes && preview.classes.length > 0 && !selectedSourceClassId) {
      setSelectedSourceClassId(preview.classes[0].sourceClassId);
    }
  }, [preview, selectedSourceClassId]);

  // Fetch students for the selected class in source session
  const {
    data: candidateStudents = [],
    isLoading: isCandidatesLoading,
    refetch: refetchCandidates,
  } = useStudentsForPromotion(sourceSessionId, selectedSourceClassId, targetSessionId);

  // Set suggested default target class whenever source class changes
  useEffect(() => {
    if (selectedSourceClassId && preview?.classes) {
      const found = preview.classes.find((c) => c.sourceClassId === selectedSourceClassId);
      if (found?.suggestedNextClassId) {
        setDefaultTargetClassId(found.suggestedNextClassId);
      } else if (found?.existingTargetClassId) {
        setDefaultTargetClassId(found.existingTargetClassId);
      } else {
        setDefaultTargetClassId("");
      }
    }
  }, [selectedSourceClassId, preview]);

  // Draft state for student promotions
  const [studentDrafts, setStudentDrafts] = useState<StudentPromotionDraftState[]>([]);

  // Populate drafts when candidates load or default target class changes
  useEffect(() => {
    if (candidateStudents.length > 0) {
      setStudentDrafts(
        candidateStudents.map((s, idx) => ({
          studentId: s._id,
          name: s.name,
          currentRollNumber: s.currentRollNumber,
          serialNumber: s.serialNumber,
          fatherName: s.fatherName,
          image_url: s.image_url,
          action: "promote" as PromotionAction,
          targetClassId: defaultTargetClassId || "",
          newRollNumber: String(idx + 1),
          remarks: "",
          isAlreadyEnrolled: s.isAlreadyEnrolledInTargetSession,
        }))
      );
    } else {
      setStudentDrafts([]);
    }
  }, [candidateStudents, defaultTargetClassId]);

  // Quick batch actions
  const handleSetAllAction = (action: PromotionAction) => {
    setStudentDrafts((prev) =>
      prev.map((d) => ({
        ...d,
        action,
        ...(action === "repeat" && preview?.classes
          ? {
              targetClassId:
                preview.classes.find((c) => c.sourceClassId === selectedSourceClassId)
                  ?.existingTargetClassId || d.targetClassId,
            }
          : {}),
      }))
    );
  };

  const handleAutoAssignRolls = () => {
    let rollCounter = 1;
    setStudentDrafts((prev) =>
      prev.map((d) => {
        if (["promote", "repeat", "jump"].includes(d.action)) {
          const assigned = String(rollCounter++);
          return { ...d, newRollNumber: assigned };
        }
        return d;
      })
    );
    toast.info("Auto-assigned sequential roll numbers (1 to N) to all enrolled students");
  };

  const handleApplyTargetClassToAll = (targetId: string) => {
    setDefaultTargetClassId(targetId);
    setStudentDrafts((prev) =>
      prev.map((d) =>
        ["promote", "repeat", "jump"].includes(d.action)
          ? { ...d, targetClassId: targetId }
          : d
      )
    );
  };

  const updateDraft = (studentId: string, patch: Partial<StudentPromotionDraftState>) => {
    setStudentDrafts((prev) =>
      prev.map((d) => (d.studentId === studentId ? { ...d, ...patch } : d))
    );
  };

  // Roll number collision check in current draft
  const rollCollisions = useMemo(() => {
    const counts = new Map<string, number>();
    studentDrafts.forEach((d) => {
      if (["promote", "repeat", "jump"].includes(d.action) && d.targetClassId && d.newRollNumber) {
        const key = `${d.targetClassId}::${d.newRollNumber.trim().toLowerCase()}`;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    });
    return counts;
  }, [studentDrafts]);

  const hasDuplicateRolls = useMemo(() => {
    for (const count of rollCollisions.values()) {
      if (count > 1) return true;
    }
    return false;
  }, [rollCollisions]);

  // Promote mutation
  const promoteStudentsMutation = usePromoteStudents();

  const handleExecutePromotions = () => {
    if (!sourceSessionId || !targetSessionId || !selectedSourceClassId) {
      toast.error("Please select source and target sessions and a source class");
      return;
    }

    if (hasDuplicateRolls) {
      toast.error("Duplicate roll numbers detected for the same target class. Please fix before proceeding.");
      return;
    }

    const missingTarget = studentDrafts.some(
      (d) => ["promote", "repeat", "jump"].includes(d.action) && !d.targetClassId
    );
    if (missingTarget) {
      toast.error("Please assign a target class for all promoted, repeating, or jumping students");
      return;
    }

    const missingRoll = studentDrafts.some(
      (d) => ["promote", "repeat", "jump"].includes(d.action) && !d.newRollNumber?.trim()
    );
    if (missingRoll) {
      toast.error("Please assign a roll number for all promoted, repeating, or jumping students");
      return;
    }

    promoteStudentsMutation.mutate({
      sourceSessionId,
      targetSessionId,
      sourceClassId: selectedSourceClassId,
      promotions: studentDrafts.map((d) => ({
        studentId: d.studentId,
        action: d.action,
        targetClassId: ["promote", "repeat", "jump"].includes(d.action) ? d.targetClassId : undefined,
        newRollNumber: ["promote", "repeat", "jump"].includes(d.action) ? d.newRollNumber.trim() : undefined,
        remarks: d.remarks || undefined,
      })),
    });
  };

  const sourceSessionName = sessions.find((s) => s._id === sourceSessionId)?.name || "Source";
  const targetSessionName = sessions.find((s) => s._id === targetSessionId)?.name || "Target";

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 sm:gap-2.5">
      <PageHeader
        title="Session Rollover & Student Promotion"
        description="Clone class structures and transition students across academic years"
      >
        {/* Source & Target Session Selector in Header */}
        <div className="flex items-center gap-2 bg-surface p-1 rounded-lg border border-border-subtle">
          <div className="flex items-center gap-1.5 text-xs font-medium px-2">
            <span className="text-muted-foreground">From:</span>
            <Select value={sourceSessionId} onValueChange={setSourceSessionId}>
              <SelectTrigger className="h-7 text-xs w-28 bg-card border-border-subtle">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                {sessions.map((s) => (
                  <SelectItem key={s._id} value={s._id} className="text-xs">
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />

          <div className="flex items-center gap-1.5 text-xs font-medium px-2">
            <span className="text-muted-foreground">To:</span>
            <Select value={targetSessionId} onValueChange={setTargetSessionId}>
              <SelectTrigger className="h-7 text-xs w-28 bg-card border-border-subtle">
                <SelectValue placeholder="Target" />
              </SelectTrigger>
              <SelectContent>
                {sessions.map((s) => (
                  <SelectItem
                    key={s._id}
                    value={s._id}
                    disabled={s._id === sourceSessionId}
                    className="text-xs"
                  >
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </PageHeader>

      {/* Main Tabs */}
      <Tabs defaultValue="classes" className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="shrink-0 flex items-center justify-between border-b border-border-subtle pb-2">
          <TabsList className="bg-surface">
            <TabsTrigger value="classes" className="text-xs flex items-center gap-1.5">
              <Copy className="w-3.5 h-3.5" />
              Step 1: Classes & Subjects Rollover
            </TabsTrigger>
            <TabsTrigger value="students" className="text-xs flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5" />
              Step 2: Student Promotion Register
            </TabsTrigger>
          </TabsList>

          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs text-muted-foreground"
            onClick={() => {
              refetchPreview();
              refetchCandidates();
            }}
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1" />
            Refresh
          </Button>
        </div>

        {/* TAB 1: CLASSES & SUBJECTS ROLLOVER */}
        <TabsContent value="classes" className="flex-1 min-h-0 overflow-y-auto mt-2 space-y-3 pr-0.5">
          <Card className="border-border-subtle bg-card shadow-2xs">
            <CardHeader className="pb-3 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Layers className="w-4 h-4 text-primary" />
                    Copy Academic Structure ({sourceSessionName} &rarr; {targetSessionName})
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Clones all classes, sections, and subjects (with PrePrimary/Standard categories and evaluation types) into the target session without students.
                  </CardDescription>
                </div>

                <Button
                  size="sm"
                  className="h-8 text-xs shadow-2xs"
                  disabled={
                    copyClassesMutation.isPending ||
                    !sourceSessionId ||
                    !targetSessionId ||
                    sourceSessionId === targetSessionId
                  }
                  onClick={() =>
                    copyClassesMutation.mutate({ sourceSessionId, targetSessionId })
                  }
                >
                  <Copy className="w-3.5 h-3.5 mr-1.5" />
                  {copyClassesMutation.isPending ? "Copying..." : "Copy Classes to Target"}
                </Button>
              </div>
            </CardHeader>

            <CardContent>
              {isPreviewLoading ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  Analyzing academic session structures...
                </div>
              ) : !preview?.classes?.length ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No classes found in source session {sourceSessionName}.
                </div>
              ) : (
                <div className="rounded-lg border border-border-subtle overflow-hidden">
                  <Table>
                    <TableHeader className="bg-surface">
                      <TableRow>
                        <TableHead className="text-xs font-semibold">Source Class</TableHead>
                        <TableHead className="text-xs font-semibold">Category</TableHead>
                        <TableHead className="text-xs font-semibold">Subjects</TableHead>
                        <TableHead className="text-xs font-semibold">Enrolled Students</TableHead>
                        <TableHead className="text-xs font-semibold">Target Session Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {preview.classes.map((c) => {
                        const existsInTarget = !!c.existingTargetClassId;
                        return (
                          <TableRow key={c.sourceClassId} className="hover:bg-surface/50">
                            <TableCell className="font-semibold text-xs text-foreground">
                              {c.sourceClassName}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={`text-[10px] ${
                                  c.category === "PrePrimary"
                                    ? "bg-purple-50 text-purple-700 border-purple-200"
                                    : "bg-blue-50 text-blue-700 border-blue-200"
                                }`}
                              >
                                {c.category}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {c.subjectCount} subjects
                            </TableCell>
                            <TableCell className="text-xs font-medium">
                              {c.studentCount} students
                            </TableCell>
                            <TableCell>
                              {existsInTarget ? (
                                <Badge variant="secondary" className="text-[10px] flex items-center gap-1 w-fit">
                                  <CheckCircle2 className="w-3 h-3 text-success" />
                                  Already Exists in {targetSessionName}
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-[10px] flex items-center gap-1 w-fit bg-primary/5 text-primary border-primary/20">
                                  <Sparkles className="w-3 h-3 text-primary" />
                                  Ready to Copy
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: STUDENT PROMOTION REGISTER */}
        <TabsContent value="students" className="flex-1 min-h-0 flex flex-col gap-2 mt-2 overflow-hidden">
          {/* Class Selectors & Batch Actions Top Bar */}
          <Card className="p-3 bg-card border-border-subtle shadow-2xs shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-foreground">Source Class:</span>
                <Select
                  value={selectedSourceClassId}
                  onValueChange={(val) => {
                    setSelectedSourceClassId(val);
                  }}
                >
                  <SelectTrigger className="h-8 text-xs w-44 bg-surface border-border-subtle font-medium">
                    <SelectValue placeholder="Select Class" />
                  </SelectTrigger>
                  <SelectContent>
                    {preview?.classes?.map((c) => (
                      <SelectItem key={c.sourceClassId} value={c.sourceClassId} className="text-xs">
                        {c.sourceClassName} ({c.studentCount} students)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <ArrowRight className="w-3.5 h-3.5 text-muted-foreground mx-1" />

                <span className="text-xs font-semibold text-foreground">Default Target Class:</span>
                <Select
                  value={defaultTargetClassId}
                  onValueChange={handleApplyTargetClassToAll}
                >
                  <SelectTrigger className="h-8 text-xs w-44 bg-surface border-border-subtle font-medium">
                    <SelectValue placeholder="Select Target Class" />
                  </SelectTrigger>
                  <SelectContent>
                    {preview?.classes
                      ?.filter((c) => !!c.existingTargetClassId)
                      .map((c) => (
                        <SelectItem
                          key={c.existingTargetClassId}
                          value={c.existingTargetClassId!}
                          className="text-xs"
                        >
                          {c.sourceClassName} ({targetSessionName})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Quick Batch Actions */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-[11px] px-2"
                  onClick={() => handleSetAllAction("promote")}
                >
                  <UserCheck className="w-3 h-3 mr-1 text-success" />
                  All Promote
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-[11px] px-2"
                  onClick={() => handleSetAllAction("repeat")}
                >
                  <RefreshCw className="w-3 h-3 mr-1 text-accent-gold" />
                  All Repeat
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-[11px] px-2"
                  onClick={() => handleSetAllAction("passed_out")}
                >
                  <GraduationCap className="w-3 h-3 mr-1 text-purple-600" />
                  All Passed Out
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-7 text-[11px] px-2"
                  onClick={handleAutoAssignRolls}
                >
                  <ListChecks className="w-3 h-3 mr-1" />
                  Auto-Rolls (1..N)
                </Button>
              </div>
            </div>
          </Card>

          {/* Student Roster Promotion Table */}
          <div className="flex-1 min-h-0 overflow-y-auto border border-border-subtle rounded-lg bg-card shadow-2xs">
            {isCandidatesLoading ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Loading students for promotion...
              </div>
            ) : studentDrafts.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                No students enrolled in this class for session {sourceSessionName}.
              </div>
            ) : (
              <Table>
                <TableHeader className="bg-surface sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="text-xs font-semibold w-12 text-center">Cur. Roll</TableHead>
                    <TableHead className="text-xs font-semibold">Student</TableHead>
                    <TableHead className="text-xs font-semibold w-40">Academic Action</TableHead>
                    <TableHead className="text-xs font-semibold w-48">Target Class</TableHead>
                    <TableHead className="text-xs font-semibold w-24">New Roll</TableHead>
                    <TableHead className="text-xs font-semibold">Remarks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {studentDrafts.map((draft) => {
                    const isEnrolling = ["promote", "repeat", "jump"].includes(draft.action);
                    const collisionKey = `${draft.targetClassId}::${draft.newRollNumber.trim().toLowerCase()}`;
                    const isDuplicate = isEnrolling && (rollCollisions.get(collisionKey) || 0) > 1;

                    return (
                      <TableRow key={draft.studentId} className="hover:bg-surface/50">
                        <TableCell className="text-center font-bold text-xs text-muted-foreground">
                          {draft.currentRollNumber}
                        </TableCell>

                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-7 w-7 rounded-md">
                              <AvatarImage src={draft.image_url} alt={draft.name} />
                              <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
                                {draft.name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                {draft.name}
                                {draft.isAlreadyEnrolled && (
                                  <Badge variant="outline" className="text-[9px] px-1 py-0 bg-blue-50 text-blue-700 border-blue-200">
                                    Already Enrolled in {targetSessionName}
                                  </Badge>
                                )}
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                S/O: {draft.fatherName || "—"} | S.No: {draft.serialNumber}
                              </div>
                            </div>
                          </div>
                        </TableCell>

                        {/* Action Selection */}
                        <TableCell>
                          <Select
                            value={draft.action}
                            onValueChange={(val: PromotionAction) =>
                              updateDraft(draft.studentId, { action: val })
                            }
                          >
                            <SelectTrigger className="h-7 text-xs bg-surface border-border-subtle font-medium">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="promote" className="text-xs text-success">
                                🟢 Promote
                              </SelectItem>
                              <SelectItem value="repeat" className="text-xs text-accent-gold">
                                🟡 Repeat Class
                              </SelectItem>
                              <SelectItem value="jump" className="text-xs text-info">
                                🔵 Class Jump
                              </SelectItem>
                              <SelectItem value="passed_out" className="text-xs text-purple-600">
                                🟣 Passed Out
                              </SelectItem>
                              <SelectItem value="left_school" className="text-xs text-destructive">
                                🔴 Left School / TC
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>

                        {/* Target Class Selection */}
                        <TableCell>
                          {isEnrolling ? (
                            <Select
                              value={draft.targetClassId}
                              onValueChange={(val) =>
                                updateDraft(draft.studentId, { targetClassId: val })
                              }
                            >
                              <SelectTrigger className="h-7 text-xs bg-surface border-border-subtle">
                                <SelectValue placeholder="Pick Class" />
                              </SelectTrigger>
                              <SelectContent>
                                {preview?.classes
                                  ?.filter((c) => !!c.existingTargetClassId)
                                  .map((c) => (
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
                          ) : (
                            <span className="text-xs text-muted-foreground italic px-2">—</span>
                          )}
                        </TableCell>

                        {/* New Roll Number Input */}
                        <TableCell>
                          {isEnrolling ? (
                            <div className="relative">
                              <Input
                                value={draft.newRollNumber}
                                onChange={(e) =>
                                  updateDraft(draft.studentId, {
                                    newRollNumber: e.target.value,
                                  })
                                }
                                className={`h-7 text-xs font-bold text-center px-1 ${
                                  isDuplicate
                                    ? "border-destructive focus-visible:ring-destructive bg-destructive/10"
                                    : "bg-surface border-border-subtle"
                                }`}
                              />
                              {isDuplicate && (
                                <span
                                  title="Duplicate roll number in target class"
                                  className="absolute -right-2 -top-1 text-destructive"
                                >
                                  <AlertTriangle className="w-3.5 h-3.5 fill-destructive text-white" />
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground italic px-2">—</span>
                          )}
                        </TableCell>

                        {/* Remarks */}
                        <TableCell>
                          <Input
                            placeholder="Optional notes..."
                            value={draft.remarks}
                            onChange={(e) =>
                              updateDraft(draft.studentId, { remarks: e.target.value })
                            }
                            className="h-7 text-xs bg-surface border-border-subtle"
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </div>

          {/* Bottom Execution Bar */}
          <Card className="p-2.5 bg-card border-border-subtle shadow-2xs shrink-0 flex items-center justify-between">
            <div className="text-xs text-muted-foreground flex items-center gap-3">
              <span>
                Total Students: <strong className="text-foreground">{studentDrafts.length}</strong>
              </span>
              <span>
                Promoting:{" "}
                <strong className="text-success">
                  {studentDrafts.filter((d) => d.action === "promote").length}
                </strong>
              </span>
              <span>
                Repeating:{" "}
                <strong className="text-accent-gold">
                  {studentDrafts.filter((d) => d.action === "repeat").length}
                </strong>
              </span>
              <span>
                Jumping:{" "}
                <strong className="text-info">
                  {studentDrafts.filter((d) => d.action === "jump").length}
                </strong>
              </span>
              <span>
                Leaving/Passed Out:{" "}
                <strong className="text-purple-600">
                  {studentDrafts.filter((d) => ["passed_out", "left_school"].includes(d.action)).length}
                </strong>
              </span>
              {hasDuplicateRolls && (
                <span className="text-destructive font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Duplicate roll numbers!
                </span>
              )}
            </div>

            <Button
              size="sm"
              className="h-8 text-xs font-semibold shadow-2xs"
              disabled={
                promoteStudentsMutation.isPending ||
                studentDrafts.length === 0 ||
                hasDuplicateRolls
              }
              onClick={handleExecutePromotions}
            >
              <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
              {promoteStudentsMutation.isPending
                ? "Processing Promotions..."
                : `Commit Promotions to ${targetSessionName}`}
            </Button>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
