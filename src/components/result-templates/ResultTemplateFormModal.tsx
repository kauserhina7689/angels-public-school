"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowDown, ArrowUp, Loader2, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { useIsModalOpen, useModal, useModalProps } from "@/stores/modal.store";
import {
  DEFAULT_RESULT_COLUMNS,
  DEFAULT_RESULT_RULES,
  GRADING_SCALE,
  LEGACY_STANDARD_EXAMS,
  slugifyExamKey,
} from "@/config/exams.config";
import {
  resultTemplateFormSchema,
  ResultTemplateFormValues,
  useCreateResultTemplate,
  useUpdateResultTemplate,
} from "@/features/result-templates";

const EMPTY_VALUES: ResultTemplateFormValues = {
  name: "",
  isDefault: false,
  exams: LEGACY_STANDARD_EXAMS.map((e, idx) => ({
    key: e.key,
    label: e.label,
    shortLabel: e.shortLabel || "",
    maxMarks: e.maxMarks,
    order: idx,
    includeInTotal: e.includeInTotal,
    group: e.group || "",
  })),
  columns: { ...DEFAULT_RESULT_COLUMNS },
  rules: {
    excludeGradeSubjectsFromTotal: DEFAULT_RESULT_RULES.excludeGradeSubjectsFromTotal,
    passPercentage: DEFAULT_RESULT_RULES.passPercentage,
    gradingScale: GRADING_SCALE.map((b) => ({ ...b })),
  },
};

const COLUMN_TOGGLES: { key: keyof ResultTemplateFormValues["columns"]; label: string; hint: string }[] = [
  { key: "showMaxMarksPerExam", label: "Show Max Marks per Exam", hint: "Display MAX + OBT sub-columns" },
  { key: "showSubjectTotal", label: "Show Subject Total", hint: "Right-most total column per subject" },
  { key: "showSubjectGrade", label: "Show Subject Grade", hint: "Grade column calculated from grading scale" },
  { key: "showGroupSubtotals", label: "Show Group Subtotals", hint: "Subtotal column for grouped exams (e.g. Term 1)" },
  { key: "showExamTotalsRow", label: "Show Grand Total Row", hint: "Bottom summary row with exam totals" },
  { key: "showExamPercentageRow", label: "Show Percentage Row", hint: "Percentage row below Grand Total" },
  { key: "showAttendance", label: "Show Attendance Block", hint: "Working days, present days & %" },
  { key: "showPosition", label: "Show Position / Rank", hint: "Class rank in result summary" },
  { key: "showRemarks", label: "Show Teacher Remarks", hint: "Editable remarks row on report card" },
];

export function ResultTemplateFormModal() {
  const isOpen = useIsModalOpen("resultTemplate.upsert");
  const { closeModal } = useModal();
  const props = useModalProps("resultTemplate.upsert");
  const template = props?.template;
  const isEditing = Boolean(template?._id);

  const createMutation = useCreateResultTemplate();
  const updateMutation = useUpdateResultTemplate();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const form = useForm<ResultTemplateFormValues>({
    resolver: zodResolver(resultTemplateFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  const examArray = useFieldArray({ control: form.control, name: "exams" });
  const gradeArray = useFieldArray({ control: form.control, name: "rules.gradingScale" });

  useEffect(() => {
    if (!isOpen) return;
    if (template) {
      form.reset({
        name: template.name,
        isDefault: template.isDefault,
        exams: template.exams
          .slice()
          .sort((a, b) => a.order - b.order)
          .map((e, idx) => ({
            key: e.key,
            label: e.label,
            shortLabel: e.shortLabel || "",
            maxMarks: e.maxMarks,
            order: idx,
            includeInTotal: e.includeInTotal !== false,
            group: e.group || "",
          })),
        columns: { ...DEFAULT_RESULT_COLUMNS, ...template.columns },
        rules: {
          excludeGradeSubjectsFromTotal: template.rules.excludeGradeSubjectsFromTotal,
          passPercentage: template.rules.passPercentage,
          gradingScale: template.rules.gradingScale.map((b) => ({ ...b })),
        },
      });
    } else {
      form.reset(EMPTY_VALUES);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, template]);

  const handleAddExam = () => {
    const existingKeys = new Set(form.getValues("exams").map((e) => e.key.toLowerCase()));
    let idx = form.getValues("exams").length + 1;
    let key = `exam_${idx}`;
    while (existingKeys.has(key.toLowerCase())) {
      idx += 1;
      key = `exam_${idx}`;
    }
    examArray.append({
      key,
      label: "",
      shortLabel: "",
      maxMarks: 100,
      order: examArray.fields.length,
      includeInTotal: true,
      group: "",
    });
  };

  const handleMoveExam = (from: number, to: number) => {
    if (to < 0 || to >= examArray.fields.length) return;
    examArray.move(from, to);
  };

  const onSubmit = (values: ResultTemplateFormValues) => {
    const normalizedExams = values.exams.map((e, idx) => ({
      ...e,
      key: e.key.trim() || slugifyExamKey(e.label),
      shortLabel: e.shortLabel?.trim() || undefined,
      group: e.group?.trim() || undefined,
      order: idx,
    }));

    const payload = {
      name: values.name.trim(),
      isDefault: values.isDefault,
      exams: normalizedExams,
      columns: values.columns,
      rules: values.rules,
    };

    if (isEditing && template) {
      updateMutation.mutate({ id: template._id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          closeModal("resultTemplate.upsert");
          form.reset(EMPTY_VALUES);
        }
      }}
    >
      <DialogContent className="max-w-3xl w-[96vw] sm:w-full rounded-2xl p-0 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="p-5 pb-3 border-b border-border-subtle shrink-0 space-y-1">
          <div className="flex items-center gap-2 text-primary font-semibold text-xs tracking-wide uppercase">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Result Format Builder
          </div>
          <DialogTitle className="text-lg sm:text-xl font-bold text-foreground">
            {isEditing ? `Edit "${template?.name}"` : "Create Result Format Template"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Configure exams, default max marks, optional groups, report card columns, and grading rules.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel className="text-xs font-semibold">Template Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. Standard (1st–8th), Senior Secondary"
                          className="h-9 bg-surface text-sm"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="isDefault"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border border-border-subtle bg-surface px-3 h-9 space-y-0">
                      <FormLabel className="text-xs font-medium cursor-pointer">Default Format</FormLabel>
                      <FormControl>
                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <Tabs defaultValue="exams" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="exams" className="text-xs">
                    Exams ({examArray.fields.length})
                  </TabsTrigger>
                  <TabsTrigger value="columns" className="text-xs">
                    Columns & Layout
                  </TabsTrigger>
                  <TabsTrigger value="grading" className="text-xs">
                    Rules & Grading
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="exams" className="space-y-3 pt-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      Define ordered exam columns. Leave <span className="font-medium">Group</span> blank for flat columns.
                    </p>
                    <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={handleAddExam}>
                      <Plus className="w-3.5 h-3.5 mr-1" /> Add Exam
                    </Button>
                  </div>

                  {form.formState.errors.exams && (
                    <p className="text-xs text-destructive font-medium">
                      {form.formState.errors.exams.message || form.formState.errors.exams.root?.message}
                    </p>
                  )}

                  <div className="space-y-2">
                    {examArray.fields.map((item, idx) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl border border-border-subtle bg-surface/50 space-y-2"
                      >
                        <div className="grid grid-cols-12 gap-2 items-start">
                          <FormField
                            control={form.control}
                            name={`exams.${idx}.label`}
                            render={({ field }) => (
                              <FormItem className="col-span-12 sm:col-span-4 space-y-1">
                                <FormLabel className="text-[10px] text-muted-foreground">Exam Label</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder="e.g. Unit Test 1"
                                    className="h-8 text-xs bg-card"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`exams.${idx}.shortLabel`}
                            render={({ field }) => (
                              <FormItem className="col-span-4 sm:col-span-2 space-y-1">
                                <FormLabel className="text-[10px] text-muted-foreground">Short Label</FormLabel>
                                <FormControl>
                                  <Input placeholder="UT-1" className="h-8 text-xs bg-card" {...field} />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`exams.${idx}.maxMarks`}
                            render={({ field }) => (
                              <FormItem className="col-span-4 sm:col-span-2 space-y-1">
                                <FormLabel className="text-[10px] text-muted-foreground">Max Marks</FormLabel>
                                <FormControl>
                                  <Input
                                    type="number"
                                    min={1}
                                    className="h-8 text-xs font-mono bg-card"
                                    {...field}
                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`exams.${idx}.group`}
                            render={({ field }) => (
                              <FormItem className="col-span-4 sm:col-span-2 space-y-1">
                                <FormLabel className="text-[10px] text-muted-foreground">Group (Opt.)</FormLabel>
                                <FormControl>
                                  <Input placeholder="Term 1" className="h-8 text-xs bg-card" {...field} />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                          <div className="col-span-12 sm:col-span-2 flex items-center justify-end gap-1 sm:pt-5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              disabled={idx === 0}
                              onClick={() => handleMoveExam(idx, idx - 1)}
                              title="Move up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              disabled={idx === examArray.fields.length - 1}
                              onClick={() => handleMoveExam(idx, idx + 1)}
                              title="Move down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              disabled={examArray.fields.length <= 1}
                              onClick={() => examArray.remove(idx)}
                              title="Remove exam"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] font-mono text-muted-foreground">
                            Key: {form.watch(`exams.${idx}.key`)}
                          </span>
                          <FormField
                            control={form.control}
                            name={`exams.${idx}.includeInTotal`}
                            render={({ field }) => (
                              <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                                <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                Include in Grand Total &amp; %
                              </label>
                            )}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="columns" className="pt-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {COLUMN_TOGGLES.map((col) => (
                      <FormField
                        key={col.key}
                        control={form.control}
                        name={`columns.${col.key}`}
                        render={({ field }) => (
                          <FormItem className="flex items-center justify-between rounded-xl border border-border-subtle bg-surface/50 p-3 space-y-0">
                            <div className="pr-3">
                              <FormLabel className="text-xs font-medium cursor-pointer block">{col.label}</FormLabel>
                              <FormDescription className="text-[10px]">{col.hint}</FormDescription>
                            </div>
                            <FormControl>
                              <Switch checked={field.value} onCheckedChange={field.onChange} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="grading" className="space-y-4 pt-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField
                      control={form.control}
                      name="rules.passPercentage"
                      render={({ field }) => (
                        <FormItem className="rounded-xl border border-border-subtle bg-surface/50 p-3">
                          <FormLabel className="text-xs font-medium">Pass Percentage (%)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              className="h-8 w-28 font-mono text-xs bg-card mt-1"
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="rules.excludeGradeSubjectsFromTotal"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between rounded-xl border border-border-subtle bg-surface/50 p-3 space-y-0">
                          <div className="pr-3">
                            <FormLabel className="text-xs font-medium cursor-pointer block">
                              Exclude Grade Subjects
                            </FormLabel>
                            <FormDescription className="text-[10px]">
                              Do not add grade-only subjects to Grand Total / %
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">Grading Scale</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => gradeArray.append({ min: 0, max: 100, grade: "" })}
                      >
                        <Plus className="w-3 h-3 mr-1" /> Add Band
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {gradeArray.fields.map((item, idx) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-2 p-2 rounded-lg border border-border-subtle bg-surface/40"
                        >
                          <Input
                            type="number"
                            placeholder="Min"
                            className="h-8 w-16 text-xs font-mono bg-card"
                            {...form.register(`rules.gradingScale.${idx}.min`, { valueAsNumber: true })}
                          />
                          <span className="text-xs text-muted-foreground">–</span>
                          <Input
                            type="number"
                            placeholder="Max"
                            className="h-8 w-16 text-xs font-mono bg-card"
                            {...form.register(`rules.gradingScale.${idx}.max`, { valueAsNumber: true })}
                          />
                          <Input
                            placeholder="Grade"
                            className="h-8 flex-1 text-xs font-semibold bg-card"
                            {...form.register(`rules.gradingScale.${idx}.grade`)}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                            disabled={gradeArray.fields.length <= 1}
                            onClick={() => gradeArray.remove(idx)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            <DialogFooter className="p-4 border-t border-border-subtle bg-surface/40 shrink-0 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => closeModal("resultTemplate.upsert")}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isPending} className="min-w-[130px]">
                {isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Saving...
                  </>
                ) : isEditing ? (
                  "Update Format"
                ) : (
                  "Create Format"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
