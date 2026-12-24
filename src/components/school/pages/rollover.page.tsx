"use client";

import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  ArrowLeft,
  GraduationCap,
  CheckCircle2,
  RefreshCw,
  UserCheck,
  Layers,
  ListChecks,
  Eye,
  Plus,
  AlertTriangle,
  Loader2,
  Check,
  Calendar,
  LogOut,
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
import { useModal } from "@/stores/modal.store";
import { TargetRosterPreviewDialog } from "@/components/school/rollover/target-roster-preview-dialog";
import { StudentPromotionRow } from "@/components/school/rollover/student-promotion-row";
import { toast } from "sonner";

interface ServerDraftRow {
  studentId: string;
  sourceClassId: string;
  targetClassId?: string | null;
  action: PromotionAction;
  newRollNumber?: string;
  remarks?: string;
  name?: string;
  currentRollNumber?: string;
  serialNumber?: number;
  fatherName?: string;
  image_url?: string;
  isAlreadyEnrolled?: boolean;
}

interface RolloverJobMapping {
  sourceClassId: string;
  targetClassId?: string | null;
  action?: "mapped" | "skip";
}

interface ActiveRolloverJob {
  _id: string;
  sourceSessionId: string | { _id: string; name?: string };
  targetSessionId: string | { _id: string; name?: string };
  status: "SETUP" | "STARTED" | "CLASSES_COPIED" | "STUDENTS_MAPPED" | "COMPLETED";
  classMappings?: RolloverJobMapping[];
}

function normalizeRollStr(roll: string): string {
  const trimmed = (roll || "").trim();
  const num = parseInt(trimmed, 10);
  if (!isNaN(num) && (String(num) === trimmed.replace(/^0+/, "") || trimmed === "0")) {
    return String(num);
  }
  return trimmed.toLowerCase();
}

const STEPS = [
  { id: 1, label: "1. Setup" },
  { id: 2, label: "2. Classes" },
  { id: 3, label: "3. Students" },
  { id: 4, label: "4. Verify" },
] as const;

export default function RolloverPage() {
  const { data: sessionsData } = useSessions();
  const sessions = useMemo(() => sessionsData || [], [sessionsData]);
  const currentSessionId = useSessionStore((s) => s.sessionId);
  const { openModal } = useModal();

  const [sourceSessionId, setSourceSessionId] = useState<string>("");
  const [targetSessionId, setTargetSessionId] = useState<string>("");

  const { data: rawJob } = useActiveRolloverJob();
  const job = rawJob as ActiveRolloverJob | null | undefined;
  const startJob = useStartRolloverJob();
  const cancelJob = useCancelRolloverJob();
  const updateJobStatus = useUpdateRolloverJobStatus();
  const executeJob = useExecuteRolloverJob();

  const [currentStep, setCurrentStep] = useState(1);
  const [isConfirmExecuteOpen, setIsConfirmExecuteOpen] = useState(false);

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
        const activeDate = new Date(active.startDate).getTime();
        const nextChrono = [...sessions]
          .filter((s) => new Date(s.startDate).getTime() > activeDate)
          .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())[0];
        if (nextChrono) {
          setTargetSessionId(nextChrono._id);
        }
      }
      setCurrentStep(1);
    }
  }, [job, sessions, currentSessionId, sourceSessionId]);

  const { data: preview, isLoading: isPreviewLoading } = useRolloverPreview(
    sourceSessionId,
    targetSessionId
  );
  const copyClassesMutation = useCopyClasses();

  // Selected classes to copy in Step 2
  const [selectedClassIds, setSelectedClassIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (preview?.classes) {
      const initial = new Set<string>();
      preview.classes.forEach((c) => {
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

  const defaultTargetClassId = useMemo(() => {
    if (!job?.classMappings || !selectedSourceClassId) return "";
    const mapping = job.classMappings.find(
      (m) => String(m.sourceClassId) === String(selectedSourceClassId)
    );
    return mapping?.targetClassId ? String(mapping.targetClassId) : "";
  }, [job, selectedSourceClassId]);

  const { data: rawServerDrafts, isFetching: isDraftsFetching } = useRolloverDrafts(
    job?._id || "",
    selectedSourceClassId
  );
  const serverDrafts = rawServerDrafts as ServerDraftRow[] | undefined;
  const { data: rawAllJobDrafts = [] } = useAllRolloverDrafts(job?._id || "");
  const allJobDrafts = rawAllJobDrafts as ServerDraftRow[];
  const saveDraftsMutation = useSaveRolloverDrafts();

  const [studentDrafts, setStudentDrafts] = useState<StudentPromotionDraftState[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [isTargetPreviewOpen, setIsTargetPreviewOpen] = useState(false);

  const loadedClassIdRef = useRef<string>("");
  const isDirtyRef = useRef<boolean>(false);

  useEffect(() => {
    setSelectedStudentIds(new Set());
  }, [selectedSourceClassId]);

  // Populate drafts when class, candidates, or serverDrafts change
  useEffect(() => {
    if (!job || !selectedSourceClassId || !candidateStudentsData) {
      setStudentDrafts([]);
      loadedClassIdRef.current = "";
      return;
    }

    if (serverDrafts && serverDrafts.length > 0) {
      const candidateMap = new Map(candidateStudentsData.map((s) => [s._id, s]));
      const mergedDrafts: StudentPromotionDraftState[] = serverDrafts.map((d) => {
        const studentInfo = candidateMap.get(String(d.studentId));
        return {
          studentId: String(d.studentId),
          name: d.name || studentInfo?.name || "Student",
          currentRollNumber: d.currentRollNumber || studentInfo?.currentRollNumber || "—",
          serialNumber: d.serialNumber ?? studentInfo?.serialNumber ?? 0,
          fatherName: d.fatherName || studentInfo?.fatherName || "",
          image_url: d.image_url || studentInfo?.image_url || "",
          action: d.action || "promote",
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

    if (candidateStudentsData.length > 0) {
      const targetId = defaultTargetClassId;
      const sourcePreview = preview?.classes?.find(
        (c) => c.sourceClassId === selectedSourceClassId
      );
      const defaultAction: PromotionAction =
        !targetId && sourcePreview?.isTerminalClass ? "passed_out" : "promote";
      let startRoll = preview?.targetClassStats?.[targetId]?.maxNumericRoll || 0;

      for (const d of allJobDrafts) {
        if (
          String(d.sourceClassId) !== selectedSourceClassId &&
          String(d.targetClassId) === targetId &&
          ["promote", "repeat", "jump"].includes(d.action)
        ) {
          const num = parseInt(d.newRollNumber || "", 10);
          if (!isNaN(num) && num > startRoll) startRoll = num;
        }
      }

      let currentRollCount = startRoll;
      const initialDrafts: StudentPromotionDraftState[] = candidateStudentsData.map((s) => {
        let assignedRoll = "";
        if (defaultAction === "promote" && targetId) {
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
          action: defaultAction,
          targetClassId: defaultAction === "promote" ? targetId : "",
          newRollNumber: assignedRoll,
          remarks: "",
          isAlreadyEnrolled: s.isAlreadyEnrolledInTargetSession,
        };
      });

      setStudentDrafts(initialDrafts);
      loadedClassIdRef.current = selectedSourceClassId;
      isDirtyRef.current = false;

      if (job._id) {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?._id, selectedSourceClassId, serverDrafts, candidateStudentsData, defaultTargetClassId]);

  // Debounced auto-save when user edits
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentDrafts, job?._id, selectedSourceClassId]);

  const sourceSession = useMemo(
    () => sessions.find((s) => s._id === sourceSessionId),
    [sessions, sourceSessionId]
  );
  const targetSession = useMemo(
    () => sessions.find((s) => s._id === targetSessionId),
    [sessions, targetSessionId]
  );

  const sourceSessionName = sourceSession?.name || "Source";
  const targetSessionName = targetSession?.name || "Target";

  const isChronologicallyInvalid = useMemo(() => {
    if (!sourceSession || !targetSession || sourceSessionId === targetSessionId) return false;
    return new Date(targetSession.startDate).getTime() <= new Date(sourceSession.startDate).getTime();
  }, [sourceSession, targetSession, sourceSessionId, targetSessionId]);

  const handleCreateTargetSession = () => {
    openModal("session.upsert", {
      onCreated: (created) => {
        setTargetSessionId(created._id);
      },
    });
  };

  const handleStartJob = () => {
    if (!sourceSessionId || !targetSessionId) return toast.error("Select both sessions");
    if (sourceSessionId === targetSessionId)
      return toast.error("Source and target sessions must be different");
    if (isChronologicallyInvalid) {
      return toast.error(
        `Target session (${targetSessionName}) must start after source session (${sourceSessionName}).`
      );
    }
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
    if (!job) return;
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

  const calculateStartingRollForClass = useCallback(
    (targetClassId: string, liveStudents?: StudentPromotionDraftState[]) => {
      let maxRoll = preview?.targetClassStats?.[targetClassId]?.maxNumericRoll || 0;

      for (const d of allJobDrafts) {
        if (
          String(d.sourceClassId) !== selectedSourceClassId &&
          String(d.targetClassId) === targetClassId &&
          ["promote", "repeat", "jump"].includes(d.action)
        ) {
          const num = parseInt(d.newRollNumber || "", 10);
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
          const nextRoll = (counters.get(d.targetClassId) || 0) + 1;
          counters.set(d.targetClassId, nextRoll);
          return { ...d, newRollNumber: String(nextRoll) };
        }
        return d;
      })
    );
    toast.info("Auto-assigned roll numbers seamlessly sequencing with drafts & target roster");
  };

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

  // Roll collisions for current class draft
  const rollCollisions = useMemo(() => {
    const counts = new Map<string, number>();
    const crossClassCounts = new Map<string, number>();

    studentDrafts.forEach((d) => {
      if (!["promote", "repeat", "jump"].includes(d.action) || !d.targetClassId || !d.newRollNumber)
        return;
      const k = `${d.targetClassId}::${normalizeRollStr(d.newRollNumber)}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    });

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

  const currentClassIssues = useMemo(() => {
    let missingTarget = 0;
    let missingRoll = 0;
    let duplicates = 0;

    for (const d of studentDrafts) {
      if (!["promote", "repeat", "jump"].includes(d.action)) continue;
      if (!d.targetClassId) missingTarget++;
      if (!d.newRollNumber?.trim()) missingRoll++;
      if (d.targetClassId && d.newRollNumber?.trim()) {
        const k = `${d.targetClassId}::${normalizeRollStr(d.newRollNumber)}`;
        if ((rollCollisions.counts.get(k) || 0) > 1) duplicates++;
      }
    }

    return { missingTarget, missingRoll, duplicates, total: missingTarget + missingRoll + duplicates };
  }, [studentDrafts, rollCollisions]);

  // Step 4 Preflight summary across ALL job drafts
  const jobPreflight = useMemo(() => {
    const stats = {
      promote: 0,
      repeat: 0,
      jump: 0,
      passed_out: 0,
      left_school: 0,
      missingTarget: 0,
      missingRoll: 0,
      duplicateRolls: 0,
    };
    const seenRolls = new Map<string, number>();

    for (const d of allJobDrafts) {
      if (d.action in stats) {
        stats[d.action as PromotionAction]++;
      }
      if (["promote", "repeat", "jump"].includes(d.action)) {
        if (!d.targetClassId) stats.missingTarget++;
        if (!d.newRollNumber?.trim()) stats.missingRoll++;
        if (d.targetClassId && d.newRollNumber?.trim()) {
          const k = `${String(d.targetClassId)}::${normalizeRollStr(d.newRollNumber)}`;
          seenRolls.set(k, (seenRolls.get(k) || 0) + 1);
        }
      }
    }

    for (const count of seenRolls.values()) {
      if (count > 1) stats.duplicateRolls++;
    }

    const mappedClassIds = new Set(allJobDrafts.map((d) => String(d.sourceClassId)));
    const unmappedClassesWithStudents = (preview?.classes || []).filter(
      (c) => c.studentCount > 0 && !mappedClassIds.has(c.sourceClassId)
    );

    const hasBlockingErrors =
      allJobDrafts.length === 0 ||
      stats.missingTarget > 0 ||
      stats.missingRoll > 0 ||
      stats.duplicateRolls > 0;

    return { stats, mappedClassIds, unmappedClassesWithStudents, hasBlockingErrors };
  }, [allJobDrafts, preview?.classes]);

  const handleFinishMapping = () => {
    if (!job) return;
    if (currentClassIssues.total > 0) {
      toast.error("Please fix missing target classes, roll numbers, or collisions in this class first.");
      return;
    }
    updateJobStatus.mutate({ jobId: job._id, status: "STUDENTS_MAPPED" });
  };

  const handleFinalize = () => {
    if (!job) return;
    executeJob.mutate(
      { jobId: job._id },
      {
        onSuccess: (res) => {
          setIsConfirmExecuteOpen(false);
          const data = res?.data;
          if (data) {
            toast.success(
              `Rollover complete: ${data.promotedCount} promoted, ${data.repeatedCount} repeated, ${data.jumpedCount} jumped, ${data.passedOutCount} passed out, ${data.leftSchoolCount} left school.`
            );
          } else {
            toast.success("Rollover finalized!");
          }
          setCurrentStep(1);
        },
      }
    );
  };

  const totalSourceStudents = useMemo(
    () => (preview?.classes || []).reduce((sum, c) => sum + c.studentCount, 0),
    [preview?.classes]
  );

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2.5 @md/main:gap-3">
      <PageHeader
        title="Session Rollover Wizard"
        description="Step-by-step rollover of sessions, classes, result formats, and student promotions"
      >
        {!job && (
          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={handleCreateTargetSession}>
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            New Session
          </Button>
        )}
      </PageHeader>

      {/* Step Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-surface px-3 py-2.5 @2xl/main:px-4 rounded-xl border border-border-subtle shrink-0">
        <div className="flex flex-wrap items-center gap-1.5 @md/main:gap-2">
          {STEPS.map((step, idx) => (
            <React.Fragment key={step.id}>
              <Badge
                variant={
                  currentStep === step.id
                    ? "default"
                    : currentStep > step.id
                    ? "secondary"
                    : "outline"
                }
                className="text-[11px] font-medium px-2.5 py-0.5"
              >
                {currentStep > step.id && <Check className="w-3 h-3 mr-1 text-success" />}
                {step.label}
              </Badge>
              {idx < STEPS.length - 1 && (
                <ArrowRight className="w-3 h-3 text-muted-foreground hidden @md/main:inline" />
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {job && (
            <Button
              variant="destructive"
              size="sm"
              className="h-7 text-xs"
              onClick={() => {
                if (window.confirm("Cancel this rollover job and discard all unsaved mapping drafts?")) {
                  cancelJob.mutate(job._id);
                }
              }}
              disabled={cancelJob.isPending}
            >
              {cancelJob.isPending ? "Cancelling..." : "Cancel Job"}
            </Button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {/* STEP 1: SETUP SESSIONS */}
        {currentStep === 1 && (
          <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pb-2">
            <Card className="border-border-subtle bg-card shadow-2xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  Setup Academic Sessions
                </CardTitle>
                <CardDescription className="text-xs">
                  Select the source academic year to roll over from and the target year to transition into. You can also create a new target session right here.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {sessions.length < 2 && (
                  <div className="flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-2 p-3 rounded-lg border border-warning-border bg-warning-subtle text-warning-subtle-foreground text-xs">
                    <span>
                      You need a target academic session to roll over into. Create the upcoming session to get started.
                    </span>
                    <Button size="sm" variant="default" className="h-7 text-xs shrink-0" onClick={handleCreateTargetSession}>
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Create Target Session
                    </Button>
                  </div>
                )}

                <div className="grid grid-cols-1 @2xl/main:grid-cols-[1fr_auto_1fr] gap-3 items-end">
                  <div className="space-y-1.5 min-w-0">
                    <label className="text-xs font-semibold text-foreground block">
                      Source Session (From)
                    </label>
                    <Select value={sourceSessionId} onValueChange={setSourceSessionId} disabled={!!job}>
                      <SelectTrigger className="w-full h-10 bg-surface">
                        <SelectValue placeholder="Select Source Session" />
                      </SelectTrigger>
                      <SelectContent>
                        {sessions.map((s) => (
                          <SelectItem key={s._id} value={s._id}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="hidden @2xl/main:flex items-center justify-center pb-2.5">
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </div>

                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-foreground">
                        Target Session (To)
                      </label>
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        className="h-auto p-0 text-xs text-primary font-medium"
                        onClick={handleCreateTargetSession}
                        disabled={!!job}
                      >
                        <Plus className="w-3 h-3 mr-0.5" />
                        Create New Session
                      </Button>
                    </div>
                    <Select value={targetSessionId} onValueChange={setTargetSessionId} disabled={!!job}>
                      <SelectTrigger className="w-full h-10 bg-surface">
                        <SelectValue placeholder="Select Target Session" />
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
                </div>

                {isChronologicallyInvalid && (
                  <div className="flex items-center gap-2 p-3 rounded-lg border border-destructive-border bg-destructive-subtle text-destructive-subtle-foreground text-xs">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      Target session <strong>{targetSessionName}</strong> must start after source session{" "}
                      <strong>{sourceSessionName}</strong>.
                    </span>
                  </div>
                )}

                {preview && !isChronologicallyInvalid && (
                  <div className="grid grid-cols-1 @md/main:grid-cols-3 gap-2.5 pt-1">
                    <div className="p-3 rounded-lg border border-border-subtle bg-surface/60">
                      <p className="text-[11px] text-muted-foreground">Source Classes</p>
                      <p className="text-lg font-bold text-foreground">{preview.classes.length}</p>
                    </div>
                    <div className="p-3 rounded-lg border border-border-subtle bg-surface/60">
                      <p className="text-[11px] text-muted-foreground">Enrolled Students</p>
                      <p className="text-lg font-bold text-foreground">{totalSourceStudents}</p>
                    </div>
                    <div className="p-3 rounded-lg border border-border-subtle bg-surface/60">
                      <p className="text-[11px] text-muted-foreground">Existing in {targetSessionName}</p>
                      <p className="text-lg font-bold text-foreground">
                        {preview.classes.filter((c) => c.existingTargetClassId).length} classes
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border-subtle">
                  <Button
                    onClick={handleStartJob}
                    disabled={
                      startJob.isPending ||
                      !sourceSessionId ||
                      !targetSessionId ||
                      sourceSessionId === targetSessionId ||
                      isChronologicallyInvalid
                    }
                    className="w-full @md/main:w-auto"
                  >
                    {startJob.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                        Starting...
                      </>
                    ) : (
                      <>
                        Start Rollover ({sourceSessionName} → {targetSessionName})
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* STEP 2: COPY CLASSES */}
        {currentStep === 2 && job && (
          <Card className="flex flex-col flex-1 min-h-0 overflow-hidden border-border-subtle shadow-xs">
            <CardHeader className="py-3 px-4 @2xl/main:px-5 border-b border-border-subtle bg-surface/50 shrink-0">
              <div className="flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-2">
                <div className="min-w-0">
                  <CardTitle className="text-base font-semibold">
                    Copy Academic Structure ({sourceSessionName} → {targetSessionName})
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Select classes to copy into {targetSessionName}. Linked Result Formats and per-subject max mark overrides are cloned automatically.
                  </p>
                </div>
                {preview?.classes && (
                  <Badge variant="outline" className="text-xs font-medium w-fit shrink-0">
                    {selectedClassIds.size} of {preview.classes.length} selected
                  </Badge>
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
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label="Classes rollover preview"
                    className="flex-1 min-h-0 overflow-y-auto overflow-x-auto focus:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
                  >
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
                          <TableHead className="min-w-[140px]">Source Class</TableHead>
                          <TableHead className="min-w-[100px]">Students</TableHead>
                          <TableHead className="min-w-[160px]">Target Status</TableHead>
                          <TableHead className="text-right min-w-[140px]">Action Plan</TableHead>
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
                                  if (next.has(c.sourceClassId)) next.delete(c.sourceClassId);
                                  else next.add(c.sourceClassId);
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
                                      if (checked) next.add(c.sourceClassId);
                                      else next.delete(c.sourceClassId);
                                      return next;
                                    });
                                  }}
                                  aria-label={`Select ${c.sourceClassName}`}
                                />
                              </TableCell>
                              <TableCell className="font-medium text-xs">{c.sourceClassName}</TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {c.studentCount} students
                              </TableCell>
                              <TableCell>
                                {isExisting ? (
                                  <Badge
                                    variant="outline"
                                    className="text-success border-success/30 bg-success/10 font-normal text-[11px]"
                                  >
                                    Already Exists in Target
                                  </Badge>
                                ) : (
                                  <Badge
                                    variant="outline"
                                    className="text-amber-600 border-amber-300 bg-amber-50 font-normal text-[11px]"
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
                  <div className="flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-2.5 p-3.5 border-t border-border-subtle bg-surface shrink-0">
                    <div className="text-xs text-muted-foreground">
                      {selectedClassIds.size === 0 ? (
                        <span className="text-amber-600 font-medium">No classes selected.</span>
                      ) : (
                        <span>
                          Ready to copy <strong>{selectedClassIds.size}</strong> selected classes.
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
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
                        Skip &amp; Proceed to Students →
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* STEP 3: STUDENT MAPPING */}
        {currentStep === 3 && job && (
          <div className="flex flex-col @4xl/main:flex-row gap-3 @4xl/main:gap-4 flex-1 min-h-0 overflow-hidden">
            {/* Source Classes Sidebar */}
            <Card className="w-full @4xl/main:w-60 shrink-0 flex flex-col border-border-subtle bg-card shadow-2xs overflow-hidden max-h-44 @4xl/main:max-h-none">
              <div className="p-2.5 @4xl/main:p-3 border-b border-border-subtle bg-surface/50 shrink-0 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-primary" />
                  Source Classes
                </h3>
                <span className="text-[10px] text-muted-foreground font-mono">
                  {jobPreflight.mappedClassIds.size}/{preview?.classes?.length || 0}
                </span>
              </div>
              <ScrollArea className="flex-1 p-1.5">
                <div className="flex flex-row @4xl/main:flex-col gap-1 overflow-x-auto @4xl/main:overflow-x-visible">
                  {preview?.classes?.map((c) => {
                    const isSelected = selectedSourceClassId === c.sourceClassId;
                    const isMapped = jobPreflight.mappedClassIds.has(c.sourceClassId);
                    return (
                      <button
                        key={c.sourceClassId}
                        onClick={() => setSelectedSourceClassId(c.sourceClassId)}
                        className={`flex items-center justify-between gap-2 p-2 rounded text-xs transition-colors shrink-0 @4xl/main:w-full ${
                          isSelected
                            ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                            : isMapped
                            ? "bg-success/10 text-success hover:bg-success/15 font-medium border border-success/20"
                            : "hover:bg-surface text-muted-foreground"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 truncate">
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

            {/* Right Pane: Toolbar + Student Table */}
            <div className="flex-1 flex flex-col min-h-0 gap-2 overflow-hidden">
              <Card className="p-3 bg-card border-border-subtle shadow-2xs shrink-0 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-foreground">Default Target:</span>
                    <Select
                      value={defaultTargetClassId}
                      onValueChange={handleApplyTargetClassToAll}
                    >
                      <SelectTrigger className="h-8 text-xs w-full @md/main:w-48 bg-surface border-border-subtle font-medium">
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
                      Preview Target
                    </Button>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-[11px] px-2 text-muted-foreground"
                      onClick={() => updateJobStatus.mutate({ jobId: job._id, status: "SETUP" })}
                      disabled={updateJobStatus.isPending}
                    >
                      <ArrowLeft className="w-3 h-3 mr-1" />
                      Back to Classes
                    </Button>

                    <span className="text-[10px] text-muted-foreground font-medium">
                      {saveDraftsMutation.isPending ? "Saving..." : "Drafts saved"}
                    </span>

                    <Button
                      size="sm"
                      className="h-8 text-xs bg-primary font-medium"
                      onClick={handleFinishMapping}
                      disabled={updateJobStatus.isPending || currentClassIssues.total > 0}
                    >
                      Done Mapping →
                    </Button>
                  </div>
                </div>

                {/* Batch Selection Row */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-border-subtle/60 min-h-7">
                  {selectedStudentIds.size > 0 ? (
                    <>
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
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-[11px] px-2 border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => handleSetSelectedAction("left_school")}
                      >
                        <LogOut className="w-3 h-3 mr-1 text-destructive" />
                        Left School
                      </Button>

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
                    </>
                  ) : (
                    <span className="text-[11px] text-muted-foreground italic">
                      Select students to apply batch actions
                    </span>
                  )}

                  {currentClassIssues.total > 0 && (
                    <span className="ml-auto text-[11px] text-destructive font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {currentClassIssues.duplicates > 0 && `${currentClassIssues.duplicates} roll conflict(s)`}
                      {currentClassIssues.missingTarget > 0 && ` ${currentClassIssues.missingTarget} missing target`}
                      {currentClassIssues.missingRoll > 0 && ` ${currentClassIssues.missingRoll} missing roll`}
                    </span>
                  )}
                </div>
              </Card>

              {/* Student Roster Promotion Table */}
              <div
                tabIndex={0}
                role="region"
                aria-label="Student promotion register"
                className="flex-1 min-h-0 overflow-y-auto overflow-x-auto border border-border-subtle rounded-lg bg-card shadow-2xs focus:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
              >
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
                        <TableHead className="text-xs font-semibold w-14 text-center">Cur. Roll</TableHead>
                        <TableHead className="text-xs font-semibold min-w-[160px]">Student</TableHead>
                        <TableHead className="text-xs font-semibold w-40">Academic Action</TableHead>
                        <TableHead className="text-xs font-semibold w-48">Target Class</TableHead>
                        <TableHead className="text-xs font-semibold w-24">New Roll</TableHead>
                        <TableHead className="text-xs font-semibold min-w-[140px]">Remarks</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {studentDrafts.map((draft) => {
                        const isEnrolling = ["promote", "repeat", "jump"].includes(draft.action);
                        const collisionKey = `${draft.targetClassId}::${normalizeRollStr(
                          draft.newRollNumber
                        )}`;
                        const totalCount = rollCollisions.counts.get(collisionKey) || 0;
                        const crossCount = rollCollisions.crossClassCounts.get(collisionKey) || 0;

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

        {/* STEP 4: VERIFY & EXECUTE */}
        {currentStep === 4 && job && (
          <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pb-2">
            <Card className="border-border-subtle bg-card shadow-2xs">
              <CardHeader className="pb-3 border-b border-border-subtle">
                <CardTitle className="text-base font-bold">
                  Verify &amp; Complete Rollover ({sourceSessionName} → {targetSessionName})
                </CardTitle>
                <CardDescription className="text-xs">
                  Review the summary of all drafted student actions before committing them to {targetSessionName}.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 @2xl/main:p-5 space-y-4">
                <div className="grid grid-cols-2 @md/main:grid-cols-3 @4xl/main:grid-cols-5 gap-2.5">
                  <div className="p-3 rounded-lg border border-success-border bg-success-subtle/40 text-center">
                    <p className="text-xl font-bold font-mono text-success-subtle-foreground">
                      {jobPreflight.stats.promote}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Promoting</p>
                  </div>
                  <div className="p-3 rounded-lg border border-warning-border bg-warning-subtle/40 text-center">
                    <p className="text-xl font-bold font-mono text-warning-subtle-foreground">
                      {jobPreflight.stats.repeat}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Repeating</p>
                  </div>
                  <div className="p-3 rounded-lg border border-info-border bg-info-subtle/40 text-center">
                    <p className="text-xl font-bold font-mono text-info-subtle-foreground">
                      {jobPreflight.stats.jump}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Class Jump</p>
                  </div>
                  <div className="p-3 rounded-lg border border-border-subtle bg-surface text-center">
                    <p className="text-xl font-bold font-mono text-foreground">
                      {jobPreflight.stats.passed_out}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Passed Out</p>
                  </div>
                  <div className="p-3 rounded-lg border border-border-subtle bg-surface text-center">
                    <p className="text-xl font-bold font-mono text-foreground">
                      {jobPreflight.stats.left_school}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Left School</p>
                  </div>
                </div>

                {jobPreflight.hasBlockingErrors && (
                  <div className="p-3 rounded-lg border border-destructive-border bg-destructive-subtle text-destructive-subtle-foreground text-xs space-y-1">
                    <p className="font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Resolve these issues before finalizing:
                    </p>
                    <ul className="list-disc pl-5 space-y-0.5">
                      {allJobDrafts.length === 0 && <li>No student promotion drafts have been created yet.</li>}
                      {jobPreflight.stats.missingTarget > 0 && (
                        <li>{jobPreflight.stats.missingTarget} student(s) are missing a target class.</li>
                      )}
                      {jobPreflight.stats.missingRoll > 0 && (
                        <li>{jobPreflight.stats.missingRoll} student(s) are missing a new roll number.</li>
                      )}
                      {jobPreflight.stats.duplicateRolls > 0 && (
                        <li>{jobPreflight.stats.duplicateRolls} duplicate roll number collision(s) found across drafts.</li>
                      )}
                    </ul>
                  </div>
                )}

                {jobPreflight.unmappedClassesWithStudents.length > 0 && (
                  <div className="p-3 rounded-lg border border-warning-border bg-warning-subtle text-warning-subtle-foreground text-xs">
                    <strong className="font-semibold">Note:</strong>{" "}
                    {jobPreflight.unmappedClassesWithStudents.length} class(es) with students have not been mapped yet:{" "}
                    {jobPreflight.unmappedClassesWithStudents.map((c) => c.sourceClassName).join(", ")}.
                  </div>
                )}

                <div className="flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-3 pt-2 border-t border-border-subtle">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateJobStatus.mutate({ jobId: job._id, status: "CLASSES_COPIED" })}
                      disabled={updateJobStatus.isPending}
                    >
                      <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                      Back to Student Mapping
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsTargetPreviewOpen(true)}
                    >
                      <Eye className="w-3.5 h-3.5 mr-1.5" />
                      Preview Target Roster
                    </Button>
                  </div>

                  <Button
                    onClick={() => setIsConfirmExecuteOpen(true)}
                    disabled={executeJob.isPending || jobPreflight.hasBlockingErrors}
                    className="bg-primary w-full @2xl/main:w-auto"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-1.5" />
                    Finalize &amp; Promote Students ({allJobDrafts.length})
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Confirm Final Execution Dialog */}
      <Dialog open={isConfirmExecuteOpen} onOpenChange={setIsConfirmExecuteOpen}>
        <DialogContent className="w-full max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Confirm Rollover Execution</DialogTitle>
            <DialogDescription>
              This will commit <strong>{allJobDrafts.length}</strong> student transition(s) from{" "}
              <strong>{sourceSessionName}</strong> into <strong>{targetSessionName}</strong> inside a database transaction.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 text-xs text-muted-foreground space-y-1">
            <p>• Promoting: <strong className="text-foreground">{jobPreflight.stats.promote}</strong></p>
            <p>• Repeating: <strong className="text-foreground">{jobPreflight.stats.repeat}</strong></p>
            <p>• Class Jump: <strong className="text-foreground">{jobPreflight.stats.jump}</strong></p>
            <p>• Passed Out / Left School: <strong className="text-foreground">{jobPreflight.stats.passed_out + jobPreflight.stats.left_school}</strong></p>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsConfirmExecuteOpen(false)}
              disabled={executeJob.isPending}
            >
              Cancel
            </Button>
            <Button onClick={handleFinalize} disabled={executeJob.isPending}>
              {executeJob.isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Executing...
                </>
              ) : (
                "Confirm & Execute"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TargetRosterPreviewDialog
        open={isTargetPreviewOpen}
        onOpenChange={setIsTargetPreviewOpen}
        targetSessionId={targetSessionId}
        targetSessionName={targetSessionName}
        sourceSessionId={sourceSessionId}
        classes={preview?.classes}
        allTargetClasses={availableTargetClasses}
        initialTargetClassId=""
        externalDrafts={allJobDrafts as unknown as Record<string, unknown>[]}
      />
    </div>
  );
}
