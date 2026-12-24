"use client";

import { useState } from "react";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useAssignTemplateClasses,
  useCreateResultTemplate,
  useDeleteResultTemplate,
  useResultTemplates,
  ResultTemplateWithClasses,
} from "@/features/result-templates";
import { useClasses } from "@/features/class";
import { useModal } from "@/stores/modal.store";
import { useSessionStore } from "@/stores/session.store";
import { Calendar, Copy, Edit, Link2, Loader2, Plus, SlidersHorizontal, Trash2 } from "lucide-react";

export default function ResultTemplatesPage() {
  const { data: templates = [], isLoading } = useResultTemplates();
  const { data: classes = [] } = useClasses();
  const { openModal } = useModal();
  const createTemplate = useCreateResultTemplate();
  const deleteTemplate = useDeleteResultTemplate();
  const assignClasses = useAssignTemplateClasses();

  const sessionId = useSessionStore((s) => s.sessionId);
  const sessions = useSessionStore((s) => s.sessions);
  const activeSessionName = sessions.find((s) => s._id === sessionId)?.name;

  const [assigningTemplate, setAssigningTemplate] = useState<ResultTemplateWithClasses | null>(null);
  const [selectedClassIds, setSelectedClassIds] = useState<Set<string>>(new Set());

  const openAssignDialog = (tpl: ResultTemplateWithClasses) => {
    setAssigningTemplate(tpl);
    setSelectedClassIds(new Set(tpl.linkedClasses.map((c) => c._id)));
  };

  const toggleClassId = (classId: string) => {
    setSelectedClassIds((prev) => {
      const next = new Set(prev);
      if (next.has(classId)) next.delete(classId);
      else next.add(classId);
      return next;
    });
  };

  const handleSaveAssignment = () => {
    if (!assigningTemplate) return;
    assignClasses.mutate(
      { id: assigningTemplate._id, classIds: Array.from(selectedClassIds) },
      { onSuccess: () => setAssigningTemplate(null) }
    );
  };

  const handleClone = (tpl: ResultTemplateWithClasses) => {
    createTemplate.mutate({
      cloneFromId: tpl._id,
      name: `${tpl.name} (Copy)`,
      isDefault: false,
    });
  };

  const handleDelete = (tpl: ResultTemplateWithClasses) => {
    if (tpl.linkedClasses.length > 0) return;
    if (!window.confirm(`Delete result format "${tpl.name}"?`)) return;
    deleteTemplate.mutate(tpl._id);
  };

  const templateNameById = new Map(templates.map((t) => [t._id, t.name]));

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-3">
      <PageHeader
        title="Result Formats"
        description={
          activeSessionName
            ? `Exam structures, max marks & grading rules for session ${activeSessionName}`
            : "Configure session-scoped exam structures, max marks, columns, and grading rules"
        }
      >
        <Button size="sm" onClick={() => openModal("resultTemplate.upsert", {})}>
          <Plus className="w-4 h-4 mr-1.5" />
          New Format
        </Button>
      </PageHeader>

      <div className="flex-1 min-h-0 overflow-y-auto pb-6 pr-0.5 space-y-4">
        {activeSessionName && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground bg-surface border border-border-subtle rounded-lg px-3 py-2">
            <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>
              Viewing formats for session <strong className="text-foreground">{activeSessionName}</strong>.
              Switch sessions from the sidebar to manage another year, or click{" "}
              <strong className="text-foreground">Assign Classes</strong> on any card to link classes.
            </span>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 @6xl/main:grid-cols-2 gap-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <Card key={i} className="p-5 space-y-3">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-64" />
                <Skeleton className="h-28 w-full" />
              </Card>
            ))}
          </div>
        ) : templates.length === 0 ? (
          <Card className="border-dashed border-2 flex flex-col items-center justify-center p-10 text-center bg-card gap-3">
            <SlidersHorizontal className="w-8 h-8 text-muted-foreground" />
            <div className="space-y-1">
              <p className="text-sm font-semibold">No result formats configured for this session</p>
              <p className="text-xs text-muted-foreground">
                Create a result format template to customize exams, max marks, columns, and grading rules.
              </p>
            </div>
            <Button size="sm" onClick={() => openModal("resultTemplate.upsert", {})}>
              <Plus className="w-4 h-4 mr-1.5" />
              Create Format
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 @6xl/main:grid-cols-2 gap-4">
            {templates.map((tpl) => {
              const sortedExams = tpl.exams.slice().sort((a, b) => a.order - b.order);
              const totalDefaultMarks = sortedExams.reduce(
                (sum, e) => sum + (e.includeInTotal !== false ? e.maxMarks : 0),
                0
              );

              return (
                <Card key={tpl._id} className="border-border-subtle bg-card flex flex-col overflow-hidden">
                  <CardHeader className="p-4 @2xl/main:p-5 pb-3 border-b border-border-subtle space-y-3 bg-surface/40">
                    <div className="flex flex-col @2xl/main:flex-row @2xl/main:items-start @2xl/main:justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <CardTitle className="text-base font-bold text-foreground">
                            {tpl.name}
                          </CardTitle>
                          {tpl.isDefault && (
                            <Badge variant="secondary" className="text-[10px] font-semibold">
                              Default
                            </Badge>
                          )}
                        </div>
                        <CardDescription className="text-xs">
                          {sortedExams.length} exam{sortedExams.length === 1 ? "" : "s"} &middot; Total{" "}
                          {totalDefaultMarks} marks &middot; Pass {tpl.rules.passPercentage}%
                        </CardDescription>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs bg-card"
                          onClick={() => openAssignDialog(tpl)}
                        >
                          <Link2 className="w-3.5 h-3.5 mr-1.5" />
                          Assign Classes
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs bg-card"
                          onClick={() => openModal("resultTemplate.upsert", { template: tpl })}
                        >
                          <Edit className="w-3.5 h-3.5 mr-1" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="Clone format"
                          disabled={createTemplate.isPending}
                          onClick={() => handleClone(tpl)}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          title={
                            tpl.linkedClasses.length > 0
                              ? "Unassign linked classes before deleting"
                              : "Delete format"
                          }
                          disabled={tpl.linkedClasses.length > 0 || deleteTemplate.isPending}
                          onClick={() => handleDelete(tpl)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-4 @2xl/main:p-5 space-y-4 flex-1">
                    {/* Exams Mini Table */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                        Exams Structure
                      </p>
                      <div
                        tabIndex={0}
                        role="region"
                        aria-label="Exams structure table"
                        className="rounded-lg border border-border-subtle overflow-x-auto"
                      >
                        <Table>
                          <TableHeader className="bg-surface/70">
                            <TableRow>
                              <TableHead className="h-8 text-[11px] font-semibold">Exam</TableHead>
                              <TableHead className="h-8 text-[11px] font-semibold">Short</TableHead>
                              <TableHead className="h-8 text-[11px] font-semibold text-right">Max</TableHead>
                              <TableHead className="h-8 text-[11px] font-semibold">Group</TableHead>
                              <TableHead className="h-8 text-[11px] font-semibold text-center">In Total</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {sortedExams.map((exam) => (
                              <TableRow key={exam.key} className="hover:bg-surface/40">
                                <TableCell className="py-1.5 text-xs font-medium">{exam.label}</TableCell>
                                <TableCell className="py-1.5 text-xs text-muted-foreground">
                                  {exam.shortLabel || "—"}
                                </TableCell>
                                <TableCell className="py-1.5 text-xs font-mono text-right font-semibold">
                                  {exam.maxMarks}
                                </TableCell>
                                <TableCell className="py-1.5 text-xs text-muted-foreground">
                                  {exam.group || "—"}
                                </TableCell>
                                <TableCell className="py-1.5 text-xs text-center">
                                  {exam.includeInTotal !== false ? "Yes" : "No"}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                          <TableFooter className="bg-surface/50">
                            <TableRow>
                              <TableCell colSpan={2} className="py-1.5 text-xs font-semibold">
                                Grand Total (Default)
                              </TableCell>
                              <TableCell className="py-1.5 text-xs font-mono text-right font-bold text-primary">
                                {totalDefaultMarks}
                              </TableCell>
                              <TableCell colSpan={2} />
                            </TableRow>
                          </TableFooter>
                        </Table>
                      </div>
                    </div>

                    {/* Linked Classes */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                          Linked Classes ({tpl.linkedClasses.length})
                        </p>
                      </div>
                      {tpl.linkedClasses.length === 0 ? (
                        <p className="text-xs text-muted-foreground italic py-1">
                          No classes linked yet. Click &ldquo;Assign Classes&rdquo; above to link classes.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {tpl.linkedClasses.map((cls) => (
                            <Badge key={cls._id} variant="secondary" className="text-[11px] font-medium">
                              {cls.class_name}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Assign Classes Dialog */}
      <Dialog open={Boolean(assigningTemplate)} onOpenChange={(open) => !open && setAssigningTemplate(null)}>
        <DialogContent className="max-w-lg w-[95vw] sm:w-full rounded-2xl p-0 max-h-[85vh] flex flex-col overflow-hidden">
          <DialogHeader className="p-5 pb-3 border-b border-border-subtle shrink-0">
            <DialogTitle className="text-base sm:text-lg font-bold">
              Assign Classes to &ldquo;{assigningTemplate?.name}&rdquo;
            </DialogTitle>
            <DialogDescription className="text-xs">
              Select which classes in {activeSessionName || "this session"} should use this result format.
              Unchecked classes previously using this format will revert to the default format.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2">
            {classes.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">
                No classes found in this session.
              </p>
            ) : (
              classes
                .slice()
                .sort((a, b) => a.class_name.localeCompare(b.class_name))
                .map((cls) => {
                  const checked = selectedClassIds.has(cls._id);
                  const currentTplName =
                    cls.resultTemplateId && cls.resultTemplateId !== assigningTemplate?._id
                      ? templateNameById.get(cls.resultTemplateId)
                      : null;

                  return (
                    <label
                      key={cls._id}
                      className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                        checked
                          ? "bg-primary-subtle/50 border-primary/40"
                          : "bg-surface border-border-subtle hover:border-border"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Checkbox checked={checked} onCheckedChange={() => toggleClassId(cls._id)} />
                        <span className="text-sm font-medium truncate">{cls.class_name}</span>
                      </div>
                      {currentTplName && (
                        <Badge variant="outline" className="text-[10px] font-normal shrink-0">
                          Currently: {currentTplName}
                        </Badge>
                      )}
                    </label>
                  );
                })
            )}
          </div>

          <DialogFooter className="p-4 border-t border-border-subtle bg-surface/40 shrink-0 flex items-center justify-between sm:justify-end gap-2">
            <span className="text-xs text-muted-foreground mr-auto">
              {selectedClassIds.size} selected
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={assignClasses.isPending}
              onClick={() => setAssigningTemplate(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={assignClasses.isPending}
              onClick={handleSaveAssignment}
              className="min-w-[110px]"
            >
              {assignClasses.isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Saving...
                </>
              ) : (
                "Save Classes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
