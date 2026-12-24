"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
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
import { Plus, Trash2, BookOpen, Loader2, Sparkles } from "lucide-react";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsModalOpen, useModal, useModalProps } from "@/stores/modal.store";
import { classFormSchema, ClassFormData, useSaveClass } from "@/features/class";
import { useResultTemplates } from "@/features/result-templates";
import { useUsers } from "@/features/users";
import { Checkbox } from "@/components/ui/checkbox";

const EMPTY_VALUES: ClassFormData = {
  class_name: "",
  category: "Standard",
  resultTemplateId: "",
  teacherIds: [],
  _id: "new",
  subjects: [
    { name: "Mathematics", evaluationType: "number", _id: "new" },
    { name: "English", evaluationType: "number", _id: "new" },
    { name: "Science", evaluationType: "number", _id: "new" },
  ],
};

const commonSubjectPresets = [
  "Mathematics",
  "English",
  "Science",
  "Social Science",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
  "Hindi",
];

export function ClassFormModal() {
  const isOpen = useIsModalOpen("class.upsert");
  const { closeModal } = useModal();
  const props = useModalProps("class.upsert");
  const cls = props?.class;
  const saveClass = useSaveClass();

  const form = useForm<ClassFormData>({
    resolver: zodResolver(classFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  const { data: users = [] } = useUsers();
  const { data: resultTemplates = [] } = useResultTemplates();
  const teachers = users.filter((u) => u.role === "teacher" && u.isActive);

  const selectedTemplateId = form.watch("resultTemplateId");
  const selectedTemplate = resultTemplates.find((t) => t._id === selectedTemplateId);

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "subjects",
  });

  useEffect(() => {
    if (!isOpen) return;
    const defaultTpl = resultTemplates.find((t) => t.isDefault) || resultTemplates[0];
    form.reset(
      cls
        ? {
            class_name: cls.class_name,
            category: cls.category || "Standard",
            resultTemplateId: cls.resultTemplateId || "",
            teacherIds: cls.teacherIds || [],
            subjects: cls.subjects.map((s) => ({
              ...s,
              evaluationType: s.evaluationType || "number",
              isOptional: s.isOptional || false,
              examMaxMarks: s.examMaxMarks ? { ...s.examMaxMarks } : undefined,
            })),
            _id: cls._id,
          }
        : {
            ...EMPTY_VALUES,
            resultTemplateId: defaultTpl?._id || "",
          }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, cls]);

  const isEditing = cls && cls._id !== "new";

  const onSubmit = (data: ClassFormData) => {
    saveClass.mutate(data, {
      onSuccess: () => form.reset(EMPTY_VALUES),
      onError: (error) => {
        error.errors?.forEach((err) =>
          form.setError(err.field as keyof ClassFormData, { message: err.message })
        );
      },
    });
  };

  const currentSubjectNames = form.watch("subjects")?.map((s) => s.name.trim().toLowerCase()) || [];

  const handleAddPreset = (presetName: string) => {
    if (!currentSubjectNames.includes(presetName.toLowerCase())) {
      append({ name: presetName, evaluationType: "number", isOptional: false, _id: "new" });
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(state) => {
        if (!state) {
          closeModal("class.upsert");
          form.reset(EMPTY_VALUES);
        }
      }}
    >
      <DialogContent className="max-w-xl w-[95vw] sm:w-full rounded-2xl p-0 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b border-border-subtle shrink-0 space-y-1">
          <div className="flex items-center gap-2 text-primary font-semibold text-xs tracking-wide uppercase">
            <BookOpen className="w-3.5 h-3.5" />
            Class Management
          </div>
          <DialogTitle className="text-xl font-bold text-foreground">
            {isEditing ? `Edit Class ${cls?.class_name}` : "Create New Class"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Define the class section name and configure its assigned curriculum subjects.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              <FormField
                control={form.control}
                name="class_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-foreground">
                      Class & Section Name
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g. 10th-A, Grade 9-B, Nursery"
                        type="text"
                        className="bg-surface h-10 border-border-subtle focus-visible:ring-primary"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription className="text-[11px] text-muted-foreground">
                      Unique name for this class group in the active academic session.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-semibold text-foreground">Class Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-surface h-10 border-border-subtle">
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Standard">Standard (Class 1-12)</SelectItem>
                        <SelectItem value="PrePrimary">Pre-Primary (Nursery, LKG, UKG)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormDescription className="text-[11px] text-muted-foreground">
                      Legacy classification kept for grouping &amp; fallback compatibility.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {resultTemplates.length > 0 && (
                <FormField
                  control={form.control}
                  name="resultTemplateId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold text-foreground">
                        Result Format / Template
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value || ""}
                      >
                        <FormControl>
                          <SelectTrigger className="bg-surface h-10 border-border-subtle">
                            <SelectValue placeholder="Select a result format" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {resultTemplates.map((tpl) => (
                            <SelectItem key={tpl._id} value={tpl._id}>
                              {tpl.name} ({tpl.exams.length} exams{tpl.isDefault ? " · Default" : ""})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription className="text-[11px] text-muted-foreground">
                        Controls exams, max marks, columns, and grading scale for this class.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <FormField
                control={form.control}
                name="teacherIds"
                render={({ field }) => {
                  const selectedCount = field.value?.length || 0;
                  return (
                    <FormItem>
                      <div className="flex items-center justify-between">
                        <FormLabel className="text-xs font-semibold text-foreground">
                          Assigned Class Teachers
                        </FormLabel>
                        <span className="text-[10px] text-muted-foreground font-medium">
                          {selectedCount}/2 selected
                        </span>
                      </div>
                      <FormDescription className="text-[11px] text-muted-foreground">
                        Assign up to two active teachers responsible for this class section.
                      </FormDescription>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {teachers.length === 0 ? (
                          <div className="col-span-full py-4 px-3 border border-dashed rounded-xl text-center text-xs text-muted-foreground bg-surface/50">
                            No active teachers available. Add teachers in Staff Management first.
                          </div>
                        ) : (
                          teachers.map((teacher) => {
                            const isChecked = field.value?.includes(teacher._id);
                            const isDisabled = !isChecked && selectedCount >= 2;

                            return (
                              <label
                                key={teacher._id}
                                className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer ${
                                  isChecked
                                    ? "bg-primary-subtle/50 border-primary/40 text-foreground"
                                    : isDisabled
                                    ? "bg-muted/40 border-border-subtle opacity-50 cursor-not-allowed"
                                    : "bg-surface border-border-subtle hover:border-border text-foreground"
                                }`}
                              >
                                <Checkbox
                                  checked={isChecked}
                                  disabled={isDisabled}
                                  onCheckedChange={(checked) => {
                                    const current = field.value || [];
                                    if (checked) {
                                      field.onChange([...current, teacher._id]);
                                    } else {
                                      field.onChange(
                                        current.filter((id: string) => id !== teacher._id)
                                      );
                                    }
                                  }}
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-medium truncate">{teacher.name}</p>
                                  <p className="text-[10px] font-mono text-muted-foreground truncate">
                                    {teacher.mobileNumber}
                                  </p>
                                </div>
                              </label>
                            );
                          })
                        )}
                      </div>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <FormLabel className="text-xs font-semibold text-foreground">
                    Subjects ({fields.length})
                  </FormLabel>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => append({ name: "", evaluationType: "number", _id: "new" })}
                    className="h-7 px-2.5 text-xs text-primary hover:bg-primary-subtle"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add Subject
                  </Button>
                </div>

                <div>
                  <p className="text-[11px] text-muted-foreground mb-1.5 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-accent-gold" />
                    Quick add common subjects:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {commonSubjectPresets.map((preset) => {
                      const isAdded = currentSubjectNames.includes(preset.toLowerCase());
                      return (
                        <button
                          key={preset}
                          type="button"
                          disabled={isAdded}
                          onClick={() => handleAddPreset(preset)}
                          className={`text-xs px-2 py-0.5 rounded-md border transition-all ${
                            isAdded
                              ? "bg-muted text-muted-foreground/50 border-transparent cursor-not-allowed"
                              : "bg-surface hover:bg-primary-subtle hover:text-primary hover:border-primary/30 border-border-subtle text-foreground cursor-pointer"
                          }`}
                        >
                          + {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {form.formState.errors.subjects && (
                  <p className="text-xs text-destructive font-medium">
                    {form.formState.errors.subjects.message || form.formState.errors.subjects.root?.message}
                  </p>
                )}

                <div className="space-y-2">
                  {fields.length === 0 ? (
                    <div className="text-center py-6 border border-dashed rounded-xl text-xs text-muted-foreground">
                      No subjects added yet. Click &quot;Add Subject&quot; or use quick presets above.
                    </div>
                  ) : (
                    fields.map((field, index) => (
                      <FormField
                        key={field.id}
                        control={form.control}
                        name={`subjects.${index}.name`}
                        render={({ field: subjectField }) => (
                          <FormItem className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground font-mono w-5 text-center shrink-0">
                                {index + 1}.
                              </span>
                              <FormControl>
                                <Input
                                  placeholder={`Subject #${index + 1} (e.g. Science)`}
                                  className="bg-surface h-9 text-xs border-border-subtle flex-1 min-w-[120px]"
                                  {...subjectField}
                                />
                              </FormControl>
                              <FormField
                                control={form.control}
                                name={`subjects.${index}.evaluationType` as const}
                                render={({ field: typeField }) => (
                                  <Select onValueChange={typeField.onChange} defaultValue={typeField.value || "number"}>
                                    <FormControl>
                                      <SelectTrigger className="w-[110px] h-9 text-xs bg-surface border-border-subtle shrink-0">
                                        <SelectValue placeholder="Type" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="number">Number</SelectItem>
                                      <SelectItem value="grade">Grade</SelectItem>
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name={`subjects.${index}.isOptional` as const}
                                render={({ field: optionalField }) => (
                                  <label className="flex items-center gap-1.5 h-9 px-2 rounded-md border border-border-subtle bg-surface hover:bg-muted cursor-pointer shrink-0">
                                    <Checkbox
                                      checked={optionalField.value || false}
                                      onCheckedChange={optionalField.onChange}
                                      className="h-3.5 w-3.5"
                                    />
                                    <span className="text-[10px] font-medium text-muted-foreground whitespace-nowrap">Optional</span>
                                  </label>
                                )}
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive-subtle shrink-0"
                                onClick={() => remove(index)}
                                title="Delete Subject"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                            {selectedTemplate && selectedTemplate.exams.length > 0 && (
                              <details className="ml-7 mt-1">
                                <summary className="text-[10px] text-muted-foreground hover:text-primary cursor-pointer select-none">
                                  Custom max marks (optional)
                                </summary>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1.5 pb-1">
                                  {selectedTemplate.exams
                                    .slice()
                                    .sort((a, b) => a.order - b.order)
                                    .map((exam) => {
                                      const currentMap = form.watch(`subjects.${index}.examMaxMarks`) || {};
                                      const overrideVal = currentMap[exam.key];
                                      return (
                                        <div key={exam.key} className="space-y-0.5">
                                          <label className="text-[10px] text-muted-foreground truncate block">
                                            {exam.shortLabel || exam.label}
                                          </label>
                                          <Input
                                            type="number"
                                            min={0}
                                            placeholder={`Def: ${exam.maxMarks} (0=N/A)`}
                                            className="h-7 text-xs font-mono bg-card"
                                            value={overrideVal ?? ""}
                                            onChange={(e) => {
                                              const prev = form.getValues(`subjects.${index}.examMaxMarks`) || {};
                                              const next = { ...prev };
                                              const raw = e.target.value;
                                              if (raw === "" || Number(raw) < 0) {
                                                delete next[exam.key];
                                              } else {
                                                next[exam.key] = Number(raw);
                                              }
                                              form.setValue(
                                                `subjects.${index}.examMaxMarks`,
                                                Object.keys(next).length > 0 ? next : undefined
                                              );
                                            }}
                                          />
                                        </div>
                                      );
                                    })}
                                </div>
                              </details>
                            )}
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ))
                  )}
                </div>
              </div>
            </div>

            <DialogFooter className="p-4 sm:p-6 border-t border-border-subtle bg-surface/40 shrink-0 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => closeModal("class.upsert")}
                disabled={saveClass.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saveClass.isPending} className="min-w-[120px]">
                {saveClass.isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Saving...
                  </>
                ) : isEditing ? (
                  "Update Class"
                ) : (
                  "Save Class"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
