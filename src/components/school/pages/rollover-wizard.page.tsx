"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";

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
import { useRolloverStore } from "@/stores/rollover.store";
import { TargetRosterPreviewDialog } from "@/components/school/rollover/target-roster-preview-dialog";
import { StudentPromotionRow } from "@/components/school/rollover/student-promotion-row";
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
  Eye,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

export default function RolloverPage() {
  const { data: sessionsData } = useSessions();

  const normalizeRollStr = (roll: string) => {
    const trimmed = (roll || "").trim();
    const num = parseInt(trimmed, 10);
    if (!isNaN(num) && (String(num) === trimmed.replace(/^0+/, "") || trimmed === "0")) {
      return String(num);
    }
    return trimmed.toLowerCase();
  };
  const sessions = useMemo(() => sessionsData || [], [sessionsData]);
  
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
    data: candidateStudentsData,
    isLoading: isCandidatesLoading,
    refetch: refetchCandidates,
  } = useStudentsForPromotion(sourceSessionId, selectedSourceClassId, targetSessionId);

  const initializedTargetForSource = React.useRef<string>("");

  // Set suggested default target class whenever source class changes
  useEffect(() => {
    if (selectedSourceClassId && preview?.classes && initializedTargetForSource.current !== selectedSourceClassId) {
      const found = preview.classes.find((c) => c.sourceClassId === selectedSourceClassId);
      if (found?.suggestedNextClassId) {
        setDefaultTargetClassId(found.suggestedNextClassId);
      } else if (found?.existingTargetClassId) {
        setDefaultTargetClassId(found.existingTargetClassId);
      } else {
        setDefaultTargetClassId("");
      }
      initializedTargetForSource.current = selectedSourceClassId;
    }
  }, [selectedSourceClassId, preview]);

  const saveDraft = useRolloverStore((s) => s.saveDraft);
  const getDraft = useRolloverStore((s) => s.getDraft);
  const clearDraft = useRolloverStore((s) => s.clearDraft);
  const clearAllDrafts = useRolloverStore((s) => s.clearAllDrafts);

  const [studentDrafts, setStudentDrafts] = useState<StudentPromotionDraftState[]>([]);
  const [loadedClassId, setLoadedClassId] = useState<string>("");
  const [promotedClassIds, setPromotedClassIds] = useState<Set<string>>(new Set());
  const draftKey = `${sourceSessionId}_${targetSessionId}_${selectedSourceClassId}`;

  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isTargetPreviewOpen, setIsTargetPreviewOpen] = useState(false);

  // Clear selections when class changes
  useEffect(() => {
    setSelectedStudentIds(new Set());
  }, [selectedSourceClassId, candidateStudentsData]);

  // Helper to calculate starting roll accounting for both DB and other stored drafts for the target class
  const calculateStartingRollForClass = useCallback(
    (targetClassId: string, liveStudents?: StudentPromotionDraftState[]) => {
      let maxRoll = preview?.targetClassStats?.[targetClassId]?.maxNumericRoll || 0;

      const allDrafts = useRolloverStore.getState().drafts;
      for (const [key, draftVal] of Object.entries(allDrafts)) {
        if (key === draftKey) continue;
        const parts = key.split("_");
        if (parts.length >= 3 && parts[0] === sourceSessionId && parts[1] === targetSessionId) {
          const dList = Array.isArray(draftVal) ? draftVal : draftVal?.students || [];
          for (const d of dList) {
            if (d.targetClassId === targetClassId && ["promote", "repeat", "jump"].includes(d.action)) {
              const num = parseInt(d.newRollNumber, 10);
              if (!isNaN(num) && num > maxRoll) {
                maxRoll = num;
              }
            }
          }
        }
      }
      
      const currentList = liveStudents || [];
      for (const d of currentList) {
        if (d.targetClassId === targetClassId && ["promote","repeat","jump"].includes(d.action)) {
          const num = parseInt(d.newRollNumber, 10);
          if (!isNaN(num) && num > maxRoll) maxRoll = num;
        }
      }

      return maxRoll;
    },
    [preview?.targetClassStats, draftKey, sourceSessionId, targetSessionId]
  );

  // Populate drafts when candidates load
  useEffect(() => {
    if (!selectedSourceClassId || !sourceSessionId || !targetSessionId) {
      setStudentDrafts([]);
      setLoadedClassId("");
      return;
    }

    const existingDraft = getDraft(draftKey);

    // Check if draft exists and belongs to the candidates of this class
    if (existingDraft && existingDraft.length > 0 && candidateStudentsData) {
      const candidateIds = new Set(candidateStudentsData.map((c) => c._id));
      const isValidDraft = existingDraft.every((d) => candidateIds.has(d.studentId));

      if (isValidDraft) {
        setStudentDrafts(existingDraft);
        setLoadedClassId(selectedSourceClassId);
        return;
      } else {
        clearDraft(draftKey);
      }
    }

    if (candidateStudentsData && candidateStudentsData.length > 0) {
      const counters = new Map<string, number>();

      const newDrafts = candidateStudentsData.map((s) => {
        const tId = defaultTargetClassId || "";
        let nextRoll = 0;
        if (tId) {
          if (!counters.has(tId)) {
            counters.set(tId, calculateStartingRollForClass(tId, []));
          }
          const currentMax = counters.get(tId) || 0;
          nextRoll = currentMax + 1;
          counters.set(tId, nextRoll);
        }
        return {
          studentId: s._id,
          name: s.name,
          currentRollNumber: s.currentRollNumber,
          serialNumber: s.serialNumber,
          fatherName: s.fatherName,
          image_url: s.image_url,
          action: "promote" as PromotionAction,
          targetClassId: tId,
          newRollNumber: nextRoll > 0 ? String(nextRoll) : "",
          remarks: "",
          isAlreadyEnrolled: s.isAlreadyEnrolledInTargetSession,
        };
      });
      
      setStudentDrafts(newDrafts);
      setLoadedClassId(selectedSourceClassId);
    } else {
      setStudentDrafts([]);
      setLoadedClassId("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    candidateStudentsData,
    draftKey,
    // explicitly NOT including defaultTargetClassId so changing it doesn't overwrite drafts with stale Zustand data
    preview?.targetClassStats,
    selectedSourceClassId,
    sourceSessionId,
    targetSessionId,
    clearDraft,
    getDraft,
    calculateStartingRollForClass,
  ]);

  // Auto-save drafts to local storage ONLY when loadedClassId strictly matches selectedSourceClassId
  useEffect(() => {
    if (!studentDrafts.length || !selectedSourceClassId || loadedClassId !== selectedSourceClassId) return;
    const timer = setTimeout(() => {
      saveDraft(draftKey, studentDrafts);
    }, 500);
    return () => clearTimeout(timer);
  }, [studentDrafts, draftKey, saveDraft, selectedSourceClassId, loadedClassId]);

  // Quick batch actions for selected rows
  const handleSetSelectedAction = (action: PromotionAction) => {
    if (selectedStudentIds.size === 0) {
      toast.info("Please select students first");
      return;
    }
    setStudentDrafts((prev) =>
      prev.map((d) => {
        if (!selectedStudentIds.has(d.studentId)) return d;
        return {
          ...d,
          action,
          ...(action === "repeat" && preview?.classes
            ? {
                targetClassId:
                  preview.classes.find((c) => c.sourceClassId === selectedSourceClassId)
                    ?.existingTargetClassId || d.targetClassId,
              }
            : {}),
        };
      })
    );
    setSelectedStudentIds(new Set());
  };

  const handleSetSelectedTargetClass = useCallback((targetId: string) => {
    if (selectedStudentIds.size === 0) return;
    setStudentDrafts((prev) => {
      const counters = new Map<string, number>();
      return prev.map((d) => {
        if (!selectedStudentIds.has(d.studentId)) return d;
        if (!["promote","repeat","jump"].includes(d.action)) return d;

        if (!counters.has(targetId)) {
          counters.set(targetId, calculateStartingRollForClass(targetId, prev));
        }
        const nextRoll = (counters.get(targetId) ?? 0) + 1;
        counters.set(targetId, nextRoll);

        return { ...d, targetClassId: targetId, newRollNumber: String(nextRoll) };
      });
    });
    setSelectedStudentIds(new Set());
    toast.success("Target class updated for selected students");
  }, [selectedStudentIds, calculateStartingRollForClass]);

  const handleAutoAssignRolls = () => {
    const counters = new Map<string, number>();

    setStudentDrafts((prev) =>
      prev.map((d) => {
        if (["promote", "repeat", "jump"].includes(d.action) && d.targetClassId) {
          if (!counters.has(d.targetClassId)) {
            counters.set(d.targetClassId, calculateStartingRollForClass(d.targetClassId, studentDrafts));
          }
          const currentMax = counters.get(d.targetClassId) || 0;
          const nextRoll = currentMax + 1;
          counters.set(d.targetClassId, nextRoll);
          return { ...d, newRollNumber: String(nextRoll) };
        }
        return d;
      })
    );
    toast.info("Auto-assigned roll numbers seamlessly sequencing with all drafts & enrolled records");
  };

  const handleApplyTargetClassToAll = useCallback((targetId: string) => {
    setDefaultTargetClassId(targetId);
    setStudentDrafts((prev) => {
      const counters = new Map<string, number>();
      return prev.map((d) => {
        if (!["promote","repeat","jump"].includes(d.action)) return d;
        const effectiveTarget = targetId || d.targetClassId;
        if (!effectiveTarget) return { ...d, targetClassId: targetId };
        if (!counters.has(effectiveTarget)) {
          counters.set(effectiveTarget, calculateStartingRollForClass(effectiveTarget, []));
        }
        const nextRoll = (counters.get(effectiveTarget) ?? 0) + 1;
        counters.set(effectiveTarget, nextRoll);
        return { ...d, targetClassId: effectiveTarget, newRollNumber: String(nextRoll) };
      });
    });
  }, [calculateStartingRollForClass]);

  const updateDraft = useCallback((studentId: string, patch: Partial<StudentPromotionDraftState>) => {
    setStudentDrafts((prev) =>
      prev.map((d) => (d.studentId === studentId ? { ...d, ...patch } : d))
    );
  }, []);

  const handleToggleAll = (checked: boolean) => {
    if (checked) {
      setSelectedStudentIds(new Set(studentDrafts.map((d) => d.studentId)));
    } else {
      setSelectedStudentIds(new Set());
    }
  };

  const handleToggleOne = useCallback((studentId: string, checked: boolean) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(studentId);
      else next.delete(studentId);
      return next;
    });
  }, []);

  // Roll number collision check in current draft
  const rollCollisions = useMemo(() => {
    const counts = new Map<string, number>();
    const crossClassCounts = new Map<string, number>();

    // Current class draft
    studentDrafts.forEach((d) => {
      if (!["promote","repeat","jump"].includes(d.action) || !d.targetClassId || !d.newRollNumber) return;
      const k = `${d.targetClassId}::${normalizeRollStr(d.newRollNumber)}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    });

    // Other class drafts in same session pair
    const allDrafts = useRolloverStore.getState().drafts;
    for (const [key, val] of Object.entries(allDrafts)) {
      if (key === draftKey) continue;
      const parts = key.split("_");
      if (parts.length < 3 || parts[0] !== sourceSessionId || parts[1] !== targetSessionId) continue;
      const list = Array.isArray(val) ? val : val?.students ?? [];
      list.forEach((d: StudentPromotionDraftState) => {
        if (!["promote","repeat","jump"].includes(d.action) || !d.targetClassId || !d.newRollNumber) return;
        const k = `${d.targetClassId}::${normalizeRollStr(d.newRollNumber)}`;
        counts.set(k, (counts.get(k) ?? 0) + 1);
        crossClassCounts.set(k, (crossClassCounts.get(k) ?? 0) + 1);
      });
    }
    return { counts, crossClassCounts };
  }, [studentDrafts, draftKey, sourceSessionId, targetSessionId]);

  const hasDuplicateRolls = useMemo(() => {
    for (const count of rollCollisions.counts.values()) {
      if (count > 1) return true;
    }
    return false;
  }, [rollCollisions]);

  const hasCrossClassDuplicates = useMemo(() => {
    for (const [k, count] of rollCollisions.crossClassCounts.entries()) {
      const currentClassUsesIt = studentDrafts.some(d => ["promote","repeat","jump"].includes(d.action) && d.targetClassId && normalizeRollStr(d.newRollNumber) === k.split("::")[1] && d.targetClassId === k.split("::")[0]);
      if (currentClassUsesIt && count > 0) return true;
    }
    return false;
  }, [rollCollisions.crossClassCounts, studentDrafts]);

  // Promote mutation
  const availableTargetClasses = useMemo(() => {
    if (preview?.allTargetClasses && preview.allTargetClasses.length > 0) {
      return preview.allTargetClasses.map((c) => ({ id: c._id, name: c.class_name }));
    }
    // Fallback just in case
    if (!preview?.classes) return [];
    const seen = new Map<string, string>();
    preview.classes.forEach((c) => {
      const id = c.suggestedNextClassId ?? c.existingTargetClassId;
      const name = c.suggestedNextClassName ?? c.sourceClassName;
      if (id && !seen.has(id)) seen.set(id, name);
    });
    return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
  }, [preview]);

  const promoteStudentsMutation = usePromoteStudents();

  const handleExecutePromotions = () => {
    if (!sourceSessionId || !targetSessionId || !selectedSourceClassId) {
      toast.error("Please select source and target sessions and a source class");
      return;
    }

    if (hasDuplicateRolls || hasCrossClassDuplicates) {
      toast.error("Roll number collisions detected. Please fix them before proceeding.");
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

    setIsConfirmModalOpen(true);
  };

  const confirmPromotions = () => {
    promoteStudentsMutation.mutate(
      {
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
      },
      {
        onSuccess: () => {
          setPromotedClassIds((prev) => new Set(prev).add(selectedSourceClassId));
          clearDraft(draftKey);
          setIsConfirmModalOpen(false);
        },
      }
    );
  };

  const sourceSessionName = useMemo(() => sessions.find((s) => s._id === sourceSessionId)?.name || "Source", [sessions, sourceSessionId]);
  const targetSessionName = useMemo(() => sessions.find((s) => s._id === targetSessionId)?.name || "Target", [sessions, targetSessionId]);
  const selectedSourceClassName = useMemo(() => 
    preview?.classes?.find((c) => c.sourceClassId === selectedSourceClassId)?.sourceClassName || "Selected Class",
    [preview?.classes, selectedSourceClassId]
  );

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @md/main:gap-2.5">
      <PageHeader
        title="Session Rollover & Student Promotion"
        description="Clone class structures and transition students across academic years"
      >
        {/* Source & Target Session Selector in Header */}
        <div className="flex flex-wrap items-center gap-2 bg-surface p-1 rounded-lg border border-border-subtle w-full @2xl/main:w-auto">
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
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2">
          <TabsList className="bg-surface overflow-x-auto max-w-full">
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
              <div className="flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-3">
                <div className="min-w-0">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Layers className="w-4 h-4 text-primary shrink-0" />
                    Copy Academic Structure ({sourceSessionName} &rarr; {targetSessionName})
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Clones all classes, sections, and subjects (with PrePrimary/Standard categories and evaluation types) into the target session without students.
                  </CardDescription>
                </div>

                <Button
                  size="sm"
                  className="h-8 text-xs shadow-2xs w-full @2xl/main:w-auto shrink-0"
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
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Classes rollover preview"
                  className="rounded-lg border border-border-subtle overflow-x-auto"
                >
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
        <TabsContent value="students" className="flex-1 min-h-0 flex flex-col @4xl/main:flex-row gap-3 @4xl/main:gap-4 mt-2 overflow-hidden">
          
          {/* LEFT COLUMN: Source Class Sidebar */}
          <Card className="w-full @4xl/main:w-56 shrink-0 flex flex-col border-border-subtle bg-card shadow-2xs overflow-hidden max-h-44 @4xl/main:max-h-none">
            <div className="p-3 border-b border-border-subtle bg-surface/50">
              <h3 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-primary" />
                Source Classes
              </h3>
            </div>
            <ScrollArea className="flex-1">
              <div className="flex flex-col p-1.5 gap-0.5">
                {preview?.classes?.map((c) => {
                  const isPromoted = promotedClassIds.has(c.sourceClassId);
                  const isSelected = selectedSourceClassId === c.sourceClassId;

                  return (
                    <button
                      key={c.sourceClassId}
                      onClick={() => setSelectedSourceClassId(c.sourceClassId)}
                      className={`flex items-center justify-between p-2 text-left rounded-md text-xs transition-all ${
                        isSelected
                          ? "bg-primary text-primary-foreground font-medium shadow-md"
                          : isPromoted
                          ? "bg-success/10 text-success hover:bg-success/15 font-medium border border-success/20"
                          : "hover:bg-surface text-muted-foreground"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate pr-2">
                        {isPromoted && <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-primary-foreground" : "text-success"}`} />}
                        <span className="truncate">{c.sourceClassName}</span>
                      </div>
                      <Badge
                        variant={isSelected ? "secondary" : isPromoted ? "outline" : "outline"}
                        className={`text-[9px] px-1 py-0 h-4 shrink-0 ${
                          isSelected
                            ? "bg-primary-foreground/20 text-primary-foreground border-transparent"
                            : isPromoted
                            ? "bg-success/20 text-success border-success/30"
                            : ""
                        }`}
                      >
                        {isPromoted ? "Done" : c.studentCount}
                      </Badge>
                    </button>
                  );
                })}
                {!preview?.classes?.length && (
                  <div className="p-4 text-center text-xs text-muted-foreground italic">
                    No classes available
                  </div>
                )}
              </div>
            </ScrollArea>
          </Card>

          {/* RIGHT COLUMN: Main Content */}
          <div className="flex-1 flex flex-col min-h-0 gap-2 overflow-hidden">
            {/* Batch Actions & Default Target Bar */}
            <Card className="p-3 bg-card border-border-subtle shadow-2xs shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">Default Target Class:</span>
                  <Select
                    value={defaultTargetClassId}
                    onValueChange={handleApplyTargetClassToAll}
                  >
                    <SelectTrigger className="h-8 text-xs w-44 bg-surface border-border-subtle font-medium">
                      <SelectValue placeholder="Select Target Class" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableTargetClasses.map((c) => (
                          <SelectItem
                            key={c.id}
                            value={c.id}
                            className="text-xs"
                          >
                            {c.name} ({targetSessionName})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>

                  <div className="hidden @2xl/main:block w-px h-4 bg-border-subtle mx-1" />

                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-7 text-[11px] px-2"
                    onClick={handleAutoAssignRolls}
                  >
                    <ListChecks className="w-3 h-3 mr-1" />
                    Auto-Rolls (1..N)
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-[11px] px-2 bg-primary/5 text-primary border-primary/20 hover:bg-primary/10 hover:text-primary"
                    onClick={() => setIsTargetPreviewOpen(true)}
                  >
                    <Eye className="w-3 h-3 mr-1" />
                    Preview Target Roster
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-[11px] px-1.5 text-muted-foreground hover:text-destructive"
                    onClick={() => {
                      clearAllDrafts();
                      setStudentDrafts([]);
                      setLoadedClassId("");
                      toast.info("Cleared all unsaved drafts from local storage");
                    }}
                    title="Clear all saved drafts"
                  >
                    <RotateCcw className="w-3 h-3 mr-1" />
                    Reset Drafts
                  </Button>
                </div>

                {/* Quick Batch Actions */}
                <div className="flex items-center gap-1.5 flex-wrap min-h-8">
                  {selectedStudentIds.size > 0 ? (
                    <div className="flex items-center gap-1.5 animate-in fade-in zoom-in-95 duration-200">
                      <Badge variant="secondary" className="mr-1 text-[10px] px-1.5 h-6">
                        {selectedStudentIds.size} selected
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px] px-2 border-success/30 hover:bg-success/10 hover:text-success"
                        onClick={() => handleSetSelectedAction("promote")}
                      >
                        <UserCheck className="w-3 h-3 mr-1 text-success" />
                        Promote
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px] px-2 border-accent-gold/30 hover:bg-accent-gold/10 hover:text-accent-gold"
                        onClick={() => handleSetSelectedAction("repeat")}
                      >
                        <RefreshCw className="w-3 h-3 mr-1 text-accent-gold" />
                        Repeat
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px] px-2 border-purple-600/30 hover:bg-purple-600/10 hover:text-purple-600"
                        onClick={() => handleSetSelectedAction("passed_out")}
                      >
                        <GraduationCap className="w-3 h-3 mr-1 text-purple-600" />
                        Passed Out
                      </Button>
                      
                      <div className="w-px h-4 bg-border-subtle mx-1" />
                      
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className="h-7 text-[11px] px-2 border-border-subtle hover:bg-surface">
                            Move to Class... <ChevronDown className="w-3 h-3 ml-1 text-muted-foreground" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 max-h-60 overflow-y-auto">
                          {availableTargetClasses.length === 0 && (
                            <div className="p-2 text-xs text-muted-foreground">No classes available</div>
                          )}
                          {availableTargetClasses.map((c) => (
                            <DropdownMenuItem 
                              key={c.id} 
                              onClick={() => handleSetSelectedTargetClass(c.id)}
                              className="text-xs cursor-pointer"
                            >
                              {c.name}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground italic px-2">Select students to apply batch actions</span>
                  )}
                </div>
              </div>
            </Card>

            {/* Student Roster Promotion Table */}
            <div
              tabIndex={0}
              role="region"
              aria-label="Student promotion register"
              className="flex-1 min-h-0 overflow-y-auto overflow-x-auto border border-border-subtle rounded-lg bg-card shadow-2xs"
            >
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
                  <TableHeader className="bg-surface sticky top-0 z-10 shadow-sm">
                    <TableRow>
                      <TableHead className="w-10 text-center">
                        <Checkbox
                          checked={
                            studentDrafts.length > 0 &&
                            selectedStudentIds.size === studentDrafts.length
                          }
                          onCheckedChange={(c) => handleToggleAll(!!c)}
                        />
                      </TableHead>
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
                      const collisionKey = `${draft.targetClassId}::${normalizeRollStr(draft.newRollNumber)}`;
                      
                      const totalCount = rollCollisions.counts.get(collisionKey) || 0;
                      const crossCount = rollCollisions.crossClassCounts.get(collisionKey) || 0;
                      
                      const isDuplicate = isEnrolling && (totalCount - crossCount > 1);
                      const isCrossClassDuplicate = isEnrolling && (crossCount > 0);
                      const isSelected = selectedStudentIds.has(draft.studentId);

                      return (
                        <StudentPromotionRow
                          key={draft.studentId}
                          draft={draft}
                          isSelected={isSelected}
                          isDuplicate={isDuplicate}
                          isCrossClassDuplicate={isCrossClassDuplicate}
                          availableTargetClasses={availableTargetClasses}
                          targetSessionName={targetSessionName}
                          onUpdate={updateDraft}
                          onToggle={handleToggleOne}
                        />
                      );
                    })}
                </TableBody>
              </Table>
            )}
          </div>

          {/* Bottom Execution Bar */}
          <Card className="p-2.5 bg-card border-border-subtle shadow-2xs shrink-0 flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-2.5">
            <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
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
              {hasDuplicateRolls && !hasCrossClassDuplicates && (
                <span className="text-destructive font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Duplicate roll numbers!
                </span>
              )}
              {hasCrossClassDuplicates && (
                <span className="text-amber-500 font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Cross-class collision!
                </span>
              )}
            </div>

            <Button
              size="sm"
              className="h-8 text-xs font-semibold shadow-2xs w-full @2xl/main:w-auto shrink-0"
              disabled={
                promoteStudentsMutation.isPending ||
                studentDrafts.length === 0 ||
                hasDuplicateRolls || hasCrossClassDuplicates
              }
              onClick={handleExecutePromotions}
            >
              <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
              {promoteStudentsMutation.isPending
                ? "Processing Promotions..."
                : `Commit Promotions to ${targetSessionName}`}
            </Button>
          </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Summary Confirmation Modal */}
      <Dialog open={isConfirmModalOpen} onOpenChange={setIsConfirmModalOpen}>
        <DialogContent className="w-full max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirm Promotions for {selectedSourceClassName}</DialogTitle>
            <DialogDescription>
              You are about to commit promotion records for <strong>{selectedSourceClassName}</strong> into <strong>{targetSessionName}</strong>.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 space-y-3">
            <div className="flex justify-between items-center text-sm border-b pb-2">
              <span className="text-muted-foreground">Promoting:</span>
              <strong className="text-success">{studentDrafts.filter((d) => d.action === "promote").length} students</strong>
            </div>
            <div className="flex justify-between items-center text-sm border-b pb-2">
              <span className="text-muted-foreground">Repeating Class:</span>
              <strong className="text-accent-gold">{studentDrafts.filter((d) => d.action === "repeat").length} students</strong>
            </div>
            <div className="flex justify-between items-center text-sm border-b pb-2">
              <span className="text-muted-foreground">Class Jump:</span>
              <strong className="text-info">{studentDrafts.filter((d) => d.action === "jump").length} students</strong>
            </div>
            <div className="flex justify-between items-center text-sm border-b pb-2">
              <span className="text-muted-foreground">Leaving / Passed Out:</span>
              <strong className="text-purple-600">
                {studentDrafts.filter((d) => ["passed_out", "left_school"].includes(d.action)).length} students
              </strong>
            </div>
            
            <div className="mt-4 p-3 bg-primary/5 rounded-md text-xs text-primary border border-primary/20">
              <p className="font-semibold mb-1">Target Session: {targetSessionName}</p>
              <p>Roll numbers have been verified and are ready to be assigned.</p>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-primary hover:text-primary hover:bg-primary/10"
                onClick={() => setIsTargetPreviewOpen(true)}
              >
                <Eye className="w-3.5 h-3.5 mr-1" />
                Inspect Target Class Projected Roster
              </Button>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsConfirmModalOpen(false)}
              disabled={promoteStudentsMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmPromotions}
              disabled={promoteStudentsMutation.isPending}
            >
              {promoteStudentsMutation.isPending ? "Executing..." : "Confirm & Execute"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Target Class Projected Roster Preview Modal */}
      <TargetRosterPreviewDialog
        open={isTargetPreviewOpen}
        onOpenChange={setIsTargetPreviewOpen}
        targetSessionId={targetSessionId}
        targetSessionName={targetSessionName}
        sourceSessionId={sourceSessionId}
        classes={preview?.classes}
        initialTargetClassId={defaultTargetClassId}
      />
    </div>
  );
}
