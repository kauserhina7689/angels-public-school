/* eslint-disable */
// @ts-nocheck
"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ChevronDown,
  ArrowRight,
  GraduationCap,
  CheckCircle2,
  RefreshCw,
  UserCheck,
  Layers,
  ListChecks,
  Eye,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { useSessions } from "@/features/session";
import {
  useRolloverPreview,
  useCopyClasses,
  useStudentsForPromotion,
  PromotionAction,
  StudentPromotionDraftState,
  useActiveRolloverJob,
  useStartRolloverJob,
  useUpdateRolloverJobStatus,
  useCancelRolloverJob,
  useRolloverDrafts,
  useAllRolloverDrafts,
  useSaveRolloverDrafts,
  useExecuteRolloverJob,
} from "@/features/rollover";
import { useSessionStore } from "@/stores/session.store";
import { TargetRosterPreviewDialog } from "@/components/school/rollover/target-roster-preview-dialog";
import { StudentPromotionRow } from "@/components/school/rollover/student-promotion-row";
import { toast } from "sonner";

export default function RolloverPage() {
  const { data: sessionsData } = useSessions();
  const sessions = useMemo(() => sessionsData || [], [sessionsData]);
  const currentSessionId = useSessionStore((s) => s.sessionId);

  const [sourceSessionId, setSourceSessionId] = useState<string>("");
  const [targetSessionId, setTargetSessionId] = useState<string>("");

  const { data: job, isLoading: jobLoading } = useActiveRolloverJob();
  const startJob = useStartRolloverJob();
  const cancelJob = useCancelRolloverJob();
  const updateJobStatus = useUpdateRolloverJobStatus();
  const executeJob = useExecuteRolloverJob();

  const [currentStep, setCurrentStep] = useState(1);

  // Sync sessions & step from active job
  useEffect(() => {
    if (job) {
      const srcId =
        typeof job.sourceSessionId === "object" && job.sourceSessionId?._id
          ? String(job.sourceSessionId._id)
          : String(job.sourceSessionId || "");
      const tgtId =
        typeof job.targetSessionId === "object" && job.targetSessionId?._id
          ? String(job.targetSessionId._id)
          : String(job.targetSessionId || "");

      setSourceSessionId(srcId);
      setTargetSessionId(tgtId);

      if (job.status === "SETUP" || job.status === "STARTED") setCurrentStep(2);
      if (job.status === "CLASSES_COPIED") setCurrentStep(3);
      if (job.status === "STUDENTS_MAPPED") setCurrentStep(4);
    } else {
      if (sessions.length > 0 && !sourceSessionId) {
        const active = sessions.find((s) => s._id === currentSessionId) || sessions[0];
        setSourceSessionId(active._id);
        const activeIdx = sessions.findIndex((s) => s._id === active._id);
        if (activeIdx !== -1 && activeIdx < sessions.length - 1) {
          setTargetSessionId(sessions[activeIdx + 1]._id);
        } else if (sessions.length > 1) {
          const other = sessions.find((s) => s._id !== active._id);
          if (other) setTargetSessionId(other._id);
        }
      }
      setCurrentStep(1);
    }
  }, [job, sessions, currentSessionId]);

  const { data: preview, isLoading: isPreviewLoading } = useRolloverPreview(
    sourceSessionId,
    targetSessionId
  );
  const copyClassesMutation = useCopyClasses();

  // Selected classes to copy in Step 2
  const [selectedClassIds, setSelectedClassIds] = useState<Set<string>>(new Set());

  // Initialize selectedClassIds with classes that don't already exist in target
  useEffect(() => {
    if (preview?.classes) {
      const initial = new Set<string>();
      preview.classes.forEach((c) => {
        // By default, select classes that need to be copied (not already existing)
        if (!c.existingTargetClassId) {
          initial.add(c.sourceClassId);
        }
      });
      setSelectedClassIds(initial);
    }
  }, [preview]);

  const [selectedSourceClassId, setSelectedSourceClassId] = useState<string>("");
  useEffect(() => {
    if (preview?.classes && preview.classes.length > 0 && !selectedSourceClassId) {
      setSelectedSourceClassId(preview.classes[0].sourceClassId);
    }
  }, [preview, selectedSourceClassId]);

  const { data: candidateStudentsData, isLoading: isCandidatesLoading } = useStudentsForPromotion(
    sourceSessionId,
    selectedSourceClassId,
    targetSessionId
  );

  // Read mapped target class for selected source class from job.classMappings
  const defaultTargetClassId = useMemo(() => {
    if (!job?.classMappings || !selectedSourceClassId) return "";
    const mapping = job.classMappings.find(
      (m: any) => String(m.sourceClassId) === String(selectedSourceClassId)
    );
    return mapping?.targetClassId ? String(mapping.targetClassId) : "";
  }, [job, selectedSourceClassId]);

  const { data: serverDrafts, isFetching: isDraftsFetching } = useRolloverDrafts(
    job?._id || "",
    selectedSourceClassId
  );
  const { data: allJobDrafts = [] } = useAllRolloverDrafts(job?._id || "");
  const saveDraftsMutation = useSaveRolloverDrafts();

  const [studentDrafts, setStudentDrafts] = useState<StudentPromotionDraftState[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [isTargetPreviewOpen, setIsTargetPreviewOpen] = useState(false);

  // Guards to avoid race conditions and blank resets
  const loadedClassIdRef = useRef<string>("");
  const isDirtyRef = useRef<boolean>(false);

  // Clear selections when class changes
  useEffect(() => {
    setSelectedStudentIds(new Set());
  }, [selectedSourceClassId]);

  // Populate drafts reliably when class or candidateStudentsData or serverDrafts change
  useEffect(() => {
    if (!job || !selectedSourceClassId || !candidateStudentsData) {
      setStudentDrafts([]);
      loadedClassIdRef.current = "";
      return;
    }

    // If server drafts exist for this class
    if (serverDrafts && serverDrafts.length > 0) {
      const candidateMap = new Map(candidateStudentsData.map((s) => [s._id, s]));
      const mergedDrafts = serverDrafts.map((d: any) => {
        const studentInfo = candidateMap.get(String(d.studentId));
        return {
          studentId: String(d.studentId),
          name: d.name || studentInfo?.name || "Student",
          currentRollNumber: d.currentRollNumber || studentInfo?.currentRollNumber || "—",
          serialNumber: d.serialNumber ?? studentInfo?.serialNumber ?? 0,
          fatherName: d.fatherName || studentInfo?.fatherName || "",
          image_url: d.image_url || studentInfo?.image_url || "",
          action: d.action || ("promote" as PromotionAction),
          targetClassId: d.targetClassId ? String(d.targetClassId) : defaultTargetClassId,
          newRollNumber: d.newRollNumber || "",
          remarks: d.remarks || "",
          isAlreadyEnrolled:
            d.isAlreadyEnrolled ?? studentInfo?.isAlreadyEnrolledInTargetSession ?? false,
        };
      });
      setStudentDrafts(mergedDrafts);
      loadedClassIdRef.current = selectedSourceClassId;
      isDirtyRef.current = false;
      return;
    }

    // If no server drafts exist yet, initialize from candidates
    if (candidateStudentsData && candidateStudentsData.length > 0) {
      const targetId = defaultTargetClassId;
      let startRoll = preview?.targetClassStats?.[targetId]?.maxNumericRoll || 0;

      // Also account for other drafts targeting this class
      for (const d of allJobDrafts) {
        if (
          String(d.sourceClassId) !== selectedSourceClassId &&
          String(d.targetClassId) === targetId &&
          ["promote", "repeat", "jump"].includes(d.action)
        ) {
          const num = parseInt(d.newRollNumber, 10);
          if (!isNaN(num) && num > startRoll) startRoll = num;
        }
      }

      let currentRollCount = startRoll;
      const initialDrafts = candidateStudentsData.map((s) => {
        let assignedRoll = "";
        if (targetId) {
          currentRollCount += 1;
          assignedRoll = String(currentRollCount);
        }
        return {
          studentId: s._id,
          name: s.name,
          currentRollNumber: s.currentRollNumber,
          serialNumber: s.serialNumber,
          fatherName: s.fatherName,
          image_url: s.image_url,
          action: "promote" as PromotionAction,
          targetClassId: targetId,
          newRollNumber: assignedRoll,
          remarks: "",
          isAlreadyEnrolled: s.isAlreadyEnrolledInTargetSession,
        };
      });

      setStudentDrafts(initialDrafts);
      loadedClassIdRef.current = selectedSourceClassId;
      isDirtyRef.current = false;

      // Save initial draft to DB once generated
      if (job?._id) {
        saveDraftsMutation.mutate({
          jobId: job._id,
          sourceClassId: selectedSourceClassId,
          drafts: initialDrafts,
        });
      }
    } else {
      setStudentDrafts([]);
      loadedClassIdRef.current = selectedSourceClassId;
    }
  }, [
    job?._id,
    selectedSourceClassId,
    serverDrafts,
    candidateStudentsData,
    defaultTargetClassId,
  ]);

  // Debounced auto-save ONLY when user makes changes (isDirtyRef is true)
  useEffect(() => {
    if (
      !job ||
      !selectedSourceClassId ||
      studentDrafts.length === 0 ||
      loadedClassIdRef.current !== selectedSourceClassId ||
      !isDirtyRef.current
    ) {
      return;
    }

    const timer = setTimeout(() => {
      saveDraftsMutation.mutate(
        {
          jobId: job._id,
          sourceClassId: selectedSourceClassId,
          drafts: studentDrafts,
        },
        {
          onSuccess: () => {
            isDirtyRef.current = false;
          },
        }
      );
    }, 600);

    return () => clearTimeout(timer);
  }, [studentDrafts, job, selectedSourceClassId]);

  const normalizeRollStr = (roll: string) => {
    const trimmed = (roll || "").trim();
    const num = parseInt(trimmed, 10);
    if (!isNaN(num) && (String(num) === trimmed.replace(/^0+/, "") || trimmed === "0")) {
      return String(num);
    }
    return trimmed.toLowerCase();
  };

  const handleStartJob = () => {
    if (!sourceSessionId || !targetSessionId) return toast.error("Select both sessions");
    if (sourceSessionId === targetSessionId)
      return toast.error("Source and Target cannot be same");
    startJob.mutate(
      { sourceSessionId, targetSessionId },
      {
        onSuccess: () => {
          toast.success("Rollover job started");
        },
      }
    );
  };

  const handleCopyClasses = () => {
    const classIdsToCopy = Array.from(selectedClassIds);
    if (classIdsToCopy.length === 0) {
      toast.error("Please select at least one class to copy.");
      return;
    }
    copyClassesMutation.mutate(
      { sourceSessionId, targetSessionId, classIds: classIdsToCopy },
      {
        onSuccess: () => {
          updateJobStatus.mutate({ jobId: job._id, status: "CLASSES_COPIED" });
        },
      }
    );
  };

  const handleFinishMapping = () => {
    updateJobStatus.mutate({ jobId: job._id, status: "STUDENTS_MAPPED" });
  };

  const handleFinalize = () => {
    executeJob.mutate(
      { jobId: job._id },
      {
        onSuccess: () => {
          toast.success("Rollover finalized!");
          setCurrentStep(1);
        },
      }
    );
  };

  const updateDraft = useCallback(
    (studentId: string, patch: Partial<StudentPromotionDraftState>) => {
      isDirtyRef.current = true;
      setStudentDrafts((prev) =>
        prev.map((d) => (d.studentId === studentId ? { ...d, ...patch } : d))
      );
    },
    []
  );

  const handleToggleOne = useCallback((studentId: string, checked: boolean) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(studentId);
      else next.delete(studentId);
      return next;
    });
  }, []);

  const handleToggleAll = (checked: boolean) => {
    if (checked) {
      setSelectedStudentIds(new Set(studentDrafts.map((d) => d.studentId)));
    } else {
      setSelectedStudentIds(new Set());
    }
  };

  const availableTargetClasses = useMemo(() => {
    if (preview?.allTargetClasses && preview.allTargetClasses.length > 0) {
      return preview.allTargetClasses.map((c) => ({ id: c._id, name: c.class_name }));
    }
    if (!preview?.classes) return [];
    const seen = new Map<string, string>();
    preview.classes.forEach((c) => {
      const id = c.suggestedNextClassId ?? c.existingTargetClassId;
      const name = c.suggestedNextClassName ?? c.sourceClassName;
      if (id && !seen.has(id)) seen.set(id, name);
    });
    return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
  }, [preview]);

  // Helper to calculate starting roll accounting for both DB and all drafts
  const calculateStartingRollForClass = useCallback(
    (targetClassId: string, liveStudents?: StudentPromotionDraftState[]) => {
      let maxRoll = preview?.targetClassStats?.[targetClassId]?.maxNumericRoll || 0;

      for (const d of allJobDrafts) {
        if (
          String(d.sourceClassId) !== selectedSourceClassId &&
          String(d.targetClassId) === targetClassId &&
          ["promote", "repeat", "jump"].includes(d.action)
        ) {
          const num = parseInt(d.newRollNumber, 10);
          if (!isNaN(num) && num > maxRoll) maxRoll = num;
        }
      }

      const currentList = liveStudents || [];
      for (const d of currentList) {
        if (
          d.targetClassId === targetClassId &&
          ["promote", "repeat", "jump"].includes(d.action)
        ) {
          const num = parseInt(d.newRollNumber, 10);
          if (!isNaN(num) && num > maxRoll) maxRoll = num;
        }
      }

      return maxRoll;
    },
    [preview?.targetClassStats, allJobDrafts, selectedSourceClassId]
  );

  // Apply target class to ALL students in current class and update job mapping in DB
  const handleApplyTargetClassToAll = useCallback(
    (targetId: string) => {
      isDirtyRef.current = true;
      setStudentDrafts((prev) => {
        const counters = new Map<string, number>();
        return prev.map((d) => {
          if (!["promote", "repeat", "jump"].includes(d.action)) return d;
          const effectiveTarget = targetId || d.targetClassId;
          if (!effectiveTarget) return { ...d, targetClassId: targetId };
          if (!counters.has(effectiveTarget)) {
            counters.set(
              effectiveTarget,
              calculateStartingRollForClass(effectiveTarget, [])
            );
          }
          const nextRoll = (counters.get(effectiveTarget) ?? 0) + 1;
          counters.set(effectiveTarget, nextRoll);
          return {
            ...d,
            targetClassId: effectiveTarget,
            newRollNumber: String(nextRoll),
          };
        });
      });

      // Also persist class mapping in active job in backend
      if (job?._id && selectedSourceClassId) {
        updateJobStatus.mutate({
          jobId: job._id,
          sourceClassId: selectedSourceClassId,
          targetClassId: targetId || null,
        });
      }
    },
    [calculateStartingRollForClass, job?._id, selectedSourceClassId, updateJobStatus]
  );

  // Auto assign roll numbers (1..N) sequentially
  const handleAutoAssignRolls = () => {
    isDirtyRef.current = true;
    const counters = new Map<string, number>();
    setStudentDrafts((prev) =>
      prev.map((d) => {
        if (["promote", "repeat", "jump"].includes(d.action) && d.targetClassId) {
          if (!counters.has(d.targetClassId)) {
            counters.set(
              d.targetClassId,
              calculateStartingRollForClass(d.targetClassId, [])
            );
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

  // Batch action handlers
  const handleSetSelectedAction = (action: PromotionAction) => {
    if (selectedStudentIds.size === 0) {
      toast.info("Please select students first");
      return;
    }
    isDirtyRef.current = true;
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

  const handleSetSelectedTargetClass = useCallback(
    (targetId: string) => {
      if (selectedStudentIds.size === 0) return;
      isDirtyRef.current = true;
      setStudentDrafts((prev) => {
        const counters = new Map<string, number>();
        return prev.map((d) => {
          if (!selectedStudentIds.has(d.studentId)) return d;
          if (!["promote", "repeat", "jump"].includes(d.action)) return d;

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
    },
    [selectedStudentIds, calculateStartingRollForClass]
  );

  // Roll collisions check
  const rollCollisions = useMemo(() => {
    const counts = new Map<string, number>();
    const crossClassCounts = new Map<string, number>();

    // Current draft
    studentDrafts.forEach((d) => {
      if (!["promote", "repeat", "jump"].includes(d.action) || !d.targetClassId || !d.newRollNumber)
        return;
      const k = `${d.targetClassId}::${normalizeRollStr(d.newRollNumber)}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    });

    // Other class drafts in active job
    for (const d of allJobDrafts) {
      if (String(d.sourceClassId) === selectedSourceClassId) continue;
      if (!["promote", "repeat", "jump"].includes(d.action) || !d.targetClassId || !d.newRollNumber)
        continue;
      const k = `${d.targetClassId}::${normalizeRollStr(d.newRollNumber)}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
      crossClassCounts.set(k, (crossClassCounts.get(k) ?? 0) + 1);
    }

    return { counts, crossClassCounts };
  }, [studentDrafts, allJobDrafts, selectedSourceClassId]);

  const sourceSessionName = useMemo(
    () => sessions.find((s) => s._id === sourceSessionId)?.name || "Source",
    [sessions, sourceSessionId]
  );
  const targetSessionName = useMemo(
    () => sessions.find((s) => s._id === targetSessionId)?.name || "Target",
    [sessions, targetSessionId]
  );

  // Classes that already have saved drafts in DB
  const mappedClassIds = useMemo(() => {
    return new Set(allJobDrafts.map((d) => String(d.sourceClassId)));
  }, [allJobDrafts]);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 sm:gap-2.5 p-4">
      <PageHeader
        title="Session Rollover Wizard"
        description="Step-by-step rollover of sessions, classes, and students"
      />

      <div className="flex items-center justify-between mb-4 bg-surface p-4 rounded-lg border border-border-subtle shrink-0">
        <div className="flex gap-4">
          <Badge variant={currentStep >= 1 ? "default" : "outline"}>1. Setup</Badge>
          <Badge variant={currentStep >= 2 ? "default" : "outline"}>2. Classes</Badge>
          <Badge variant={currentStep >= 3 ? "default" : "outline"}>3. Students</Badge>
          <Badge variant={currentStep >= 4 ? "default" : "outline"}>4. Verify</Badge>
        </div>
        {job && (
          <Button
            variant="destructive"
            size="sm"
            onClick={() => cancelJob.mutate(job._id)}
            disabled={cancelJob.isPending}
          >
            {cancelJob.isPending ? "Cancelling..." : "Cancel Job"}
          </Button>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        {currentStep === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Setup Sessions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Select value={sourceSessionId} onValueChange={setSourceSessionId} disabled={!!job}>
                  <SelectTrigger className="w-64">
                    <SelectValue placeholder="Source Session" />
                  </SelectTrigger>
                  <SelectContent>
                    {sessions.map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <ArrowRight className="w-4 h-4" />
                <Select value={targetSessionId} onValueChange={setTargetSessionId} disabled={!!job}>
                  <SelectTrigger className="w-64">
                    <SelectValue placeholder="Target Session" />
                  </SelectTrigger>
                  <SelectContent>
                    {sessions.map((s) => (
                      <SelectItem key={s._id} value={s._id} disabled={s._id === sourceSessionId}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {!job && (
                <Button onClick={handleStartJob} disabled={startJob.isPending}>
                  {startJob.isPending ? "Starting..." : "Start Rollover"}
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {currentStep === 2 && (
          <Card className="flex flex-col h-full min-h-0 overflow-hidden border-border-subtle shadow-xs">
            <CardHeader className="py-3 px-5 border-b border-border-subtle bg-surface/50 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-semibold">Copy Academic Structure</CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Select the classes you want to copy over to the target session. Existing classes will be preserved.
                  </p>
                </div>
                {preview?.classes && (
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs font-medium">
                      {selectedClassIds.size} of {preview.classes.length} classes selected
                    </Badge>
                  </div>
                )}
              </div>
            </CardHeader>

            <CardContent className="flex-1 min-h-0 flex flex-col p-0 overflow-hidden">
              {isPreviewLoading ? (
                <div className="flex items-center justify-center flex-1 p-8 text-sm text-muted-foreground">
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin text-primary" />
                  Loading session structure preview...
                </div>
              ) : (
                <>
                  <div className="flex-1 min-h-0 overflow-y-auto">
                    <Table>
                      <TableHeader className="sticky top-0 bg-background/95 backdrop-blur-xs z-10 shadow-[0_1px_0_0_hsl(var(--border))]">
                        <TableRow>
                          <TableHead className="w-12 text-center">
                            <Checkbox
                              checked={
                                preview?.classes && preview.classes.length > 0
                                  ? selectedClassIds.size === preview.classes.length
                                    ? true
                                    : selectedClassIds.size > 0
                                    ? "indeterminate"
                                    : false
                                  : false
                              }
                              onCheckedChange={(checked) => {
                                if (checked === true) {
                                  setSelectedClassIds(
                                    new Set(preview?.classes?.map((c) => c.sourceClassId) || [])
                                  );
                                } else {
                                  setSelectedClassIds(new Set());
                                }
                              }}
                              aria-label="Select all classes"
                            />
                          </TableHead>
                          <TableHead>Source Class</TableHead>
                          <TableHead>Target Status</TableHead>
                          <TableHead className="text-right">Action Plan</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {preview?.classes?.map((c) => {
                          const isSelected = selectedClassIds.has(c.sourceClassId);
                          const isExisting = !!c.existingTargetClassId;

                          return (
                            <TableRow
                              key={c.sourceClassId}
                              className={`cursor-pointer transition-colors ${
                                isSelected ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/40"
                              }`}
                              onClick={() => {
                                setSelectedClassIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(c.sourceClassId)) {
                                    next.delete(c.sourceClassId);
                                  } else {
                                    next.add(c.sourceClassId);
                                  }
                                  return next;
                                });
                              }}
                            >
                              <TableCell
                                className="w-12 text-center"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={(checked) => {
                                    setSelectedClassIds((prev) => {
                                      const next = new Set(prev);
                                      if (checked) {
                                        next.add(c.sourceClassId);
                                      } else {
                                        next.delete(c.sourceClassId);
                                      }
                                      return next;
                                    });
                                  }}
                                  aria-label={`Select ${c.sourceClassName}`}
                                />
                              </TableCell>
                              <TableCell className="font-medium">
                                <div className="flex items-center gap-2">
                                  <span>{c.sourceClassName}</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                {isExisting ? (
                                  <Badge
                                    variant="outline"
                                    className="text-success border-success/30 bg-success/10 font-normal"
                                  >
                                    Already Exists in Target
                                  </Badge>
                                ) : (
                                  <Badge
                                    variant="outline"
                                    className="text-amber-600 border-amber-300 bg-amber-50 font-normal"
                                  >
                                    New Class
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                {isExisting ? (
                                  <span className="text-xs text-muted-foreground">Will preserve existing</span>
                                ) : isSelected ? (
                                  <span className="text-xs text-primary font-medium">Will copy structure</span>
                                ) : (
                                  <span className="text-xs text-muted-foreground/60 italic">Excluded</span>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Pinned Bottom Action Bar */}
                  <div className="flex items-center justify-between gap-3 p-3.5 border-t border-border-subtle bg-surface shrink-0">
                    <div className="text-xs text-muted-foreground">
                      {selectedClassIds.size === 0 ? (
                        <span className="text-amber-600 font-medium">No classes selected.</span>
                      ) : (
                        <span>
                          Ready to copy <strong>{selectedClassIds.size}</strong> selected classes.
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="default"
                        size="sm"
                        onClick={handleCopyClasses}
                        disabled={copyClassesMutation.isPending || selectedClassIds.size === 0}
                      >
                        {copyClassesMutation.isPending ? "Copying..." : `Copy (${selectedClassIds.size}) Classes`}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateJobStatus.mutate({ jobId: job._id, status: "CLASSES_COPIED" })}
                        disabled={updateJobStatus.isPending}
                      >
                        Skip & Proceed to Students →
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {currentStep === 3 && (
          <div className="flex gap-4 h-full min-h-0 overflow-hidden">
            {/* LEFT COLUMN: Source Classes Sidebar */}
            <Card className="w-60 shrink-0 flex flex-col border-border-subtle bg-card shadow-2xs overflow-hidden">
              <div className="p-3 border-b border-border-subtle bg-surface/50 shrink-0">
                <h3 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-primary" />
                  Source Classes
                </h3>
              </div>
              <ScrollArea className="flex-1 p-1.5">
                <div className="flex flex-col gap-1">
                  {preview?.classes?.map((c) => {
                    const isSelected = selectedSourceClassId === c.sourceClassId;
                    const isMapped = mappedClassIds.has(c.sourceClassId);
                    return (
                      <button
                        key={c.sourceClassId}
                        onClick={() => setSelectedSourceClassId(c.sourceClassId)}
                        className={`flex items-center justify-between p-2 rounded text-xs transition-colors ${
                          isSelected
                            ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                            : isMapped
                            ? "bg-success/10 text-success hover:bg-success/15 font-medium border border-success/20"
                            : "hover:bg-surface text-muted-foreground"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 truncate pr-2">
                          {isMapped && (
                            <CheckCircle2
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isSelected ? "text-primary-foreground" : "text-success"
                              }`}
                            />
                          )}
                          <span className="truncate">{c.sourceClassName}</span>
                        </div>
                        <Badge
                          variant={isSelected ? "secondary" : "outline"}
                          className={`text-[9px] px-1 py-0 h-4 shrink-0 ${
                            isSelected
                              ? "bg-primary-foreground/20 text-primary-foreground border-transparent"
                              : isMapped
                              ? "bg-success/20 text-success border-success/30"
                              : ""
                          }`}
                        >
                          {isMapped ? "Done" : c.studentCount}
                        </Badge>
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
            </Card>

            {/* RIGHT COLUMN: Toolbar + Student Roster Table */}
            <div className="flex-1 flex flex-col min-h-0 gap-2 overflow-hidden">
              {/* Batch Actions & Default Target Bar */}
              <Card className="p-3 bg-card border-border-subtle shadow-2xs shrink-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      Default Target Class:
                    </span>
                    <Select
                      value={defaultTargetClassId}
                      onValueChange={handleApplyTargetClassToAll}
                    >
                      <SelectTrigger className="h-8 text-xs w-48 bg-surface border-border-subtle font-medium">
                        <SelectValue placeholder="Select Target Class" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableTargetClasses.map((c) => (
                          <SelectItem key={c.id} value={c.id} className="text-xs">
                            {c.name} ({targetSessionName})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <div className="w-px h-4 bg-border-subtle mx-1" />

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
                  </div>

                  {/* Batch Selection Controls */}
                  <div className="flex items-center gap-1.5 flex-wrap h-8">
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
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] px-2 border-border-subtle hover:bg-surface"
                            >
                              Move to Class... <ChevronDown className="w-3 h-3 ml-1 text-muted-foreground" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48 max-h-60 overflow-y-auto">
                            {availableTargetClasses.length === 0 && (
                              <div className="p-2 text-xs text-muted-foreground">
                                No classes available
                              </div>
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
                      <span className="text-xs text-muted-foreground italic px-2">
                        Select students to apply batch actions
                      </span>
                    )}

                    <Button
                      size="sm"
                      className="h-8 text-xs ml-2 bg-primary font-medium"
                      onClick={handleFinishMapping}
                    >
                      Done Mapping →
                    </Button>
                  </div>
                </div>
              </Card>

              {/* Student Roster Promotion Table */}
              <div className="flex-1 min-h-0 overflow-y-auto border border-border-subtle rounded-lg bg-card shadow-2xs">
                {isCandidatesLoading || isDraftsFetching ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    Loading students for promotion...
                  </div>
                ) : studentDrafts.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground">
                    No students enrolled in this class for session {sourceSessionName}.
                  </div>
                ) : (
                  <Table>
                    <TableHeader className="bg-surface sticky top-0 z-10 shadow-xs">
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
                        <TableHead className="text-xs font-semibold w-12 text-center">
                          Cur. Roll
                        </TableHead>
                        <TableHead className="text-xs font-semibold">Student</TableHead>
                        <TableHead className="text-xs font-semibold w-40">
                          Academic Action
                        </TableHead>
                        <TableHead className="text-xs font-semibold w-48">
                          Target Class
                        </TableHead>
                        <TableHead className="text-xs font-semibold w-24">New Roll</TableHead>
                        <TableHead className="text-xs font-semibold">Remarks</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {studentDrafts.map((draft) => {
                        const isEnrolling = ["promote", "repeat", "jump"].includes(draft.action);
                        const collisionKey = `${draft.targetClassId}::${normalizeRollStr(
                          draft.newRollNumber
                        )}`;
                        const totalCount = rollCollisions?.counts?.get(collisionKey) || 0;
                        const crossCount =
                          rollCollisions?.crossClassCounts?.get(collisionKey) || 0;

                        const isDuplicate = isEnrolling && totalCount - crossCount > 1;
                        const isCrossClassDuplicate = isEnrolling && crossCount > 0;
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
            </div>
          </div>
        )}

        {currentStep === 4 && (
          <Card>
            <CardHeader>
              <CardTitle>Verify & Complete Rollover</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-lg bg-surface border border-border-subtle flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-sm">Review Promotion Details</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    Total classes mapped with drafts: {mappedClassIds.size} of {preview?.classes?.length || 0}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Total student promotion drafts ready to execute: {allJobDrafts.length}
                  </p>
                </div>
                <Button
                  onClick={handleFinalize}
                  disabled={executeJob.isPending || allJobDrafts.length === 0}
                  className="bg-primary"
                >
                  {executeJob.isPending ? "Executing Promotions..." : "Finalize & Promote Students"}
                </Button>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setCurrentStep(3)}>
                  ← Back to Student Mapping
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <TargetRosterPreviewDialog
        open={isTargetPreviewOpen}
        onOpenChange={setIsTargetPreviewOpen}
        targetSessionId={targetSessionId}
        targetSessionName={targetSessionName}
        sourceSessionId={sourceSessionId}
        classes={preview?.classes}
        allTargetClasses={availableTargetClasses}
        initialTargetClassId=""
        externalDrafts={allJobDrafts}
      />
    </div>
  );
}
