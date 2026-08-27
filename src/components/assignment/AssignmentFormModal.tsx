"use client";

import { useState, useMemo } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Upload, X, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { deleteFromCloudinary, uploadCloudinary } from "@/lib/cloudinary";
import { useIsModalOpen, useModal } from "@/stores/modal.store";
import { useClasses } from "@/features/class";
import { assignmentFormSchema, AssignmentFormData, useCreateAssignment } from "@/features/assignment";

const EMPTY_VALUES: AssignmentFormData = { class_id: "", assignments: [] };

export function AssignmentFormModal() {
  const isOpen = useIsModalOpen("assignment.create");
  const { closeModal } = useModal();
  const { data: classes = [] } = useClasses();
  const createAssignment = useCreateAssignment();
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const formattedClassesMap = useMemo(() => {
    return classes.reduce<Record<string, (typeof classes)[0]>>((map, cls) => {
      map[cls._id] = cls;
      return map;
    }, {});
  }, [classes]);

  const form = useForm<AssignmentFormData>({
    resolver: zodResolver(assignmentFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "assignments",
  });

  const selectedClassId = form.watch("class_id");
  const selectedClass = selectedClassId ? formattedClassesMap[selectedClassId] : null;

  const addAssignmentRow = () => {
    append({
      title: "",
      description: "",
      file: { image_public_id: "", image_url: "", name: "", size: 0 },
      subject: "",
    });
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDraggedIndex(index);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDraggedIndex(null);
  };

  const handleDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDraggedIndex(null);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) handleFileSelect(droppedFile, index);
  };

  const handleFileSelect = async (selectedFile: File, index: number) => {
    const maxSize = 4 * 1024 * 1024; // 4MB
    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
      "image/webp",
    ];

    if (selectedFile.size > maxSize) {
      form.setError(`assignments.${index}.file`, { message: "File must be less than 4MB" });
      return;
    }
    if (!allowedTypes.includes(selectedFile.type)) {
      form.setError(`assignments.${index}.file`, {
        message: "Only PDF, DOC, DOCX, and image files are allowed",
      });
      return;
    }

    const currentFile = form.watch(`assignments.${index}.file`);
    if (currentFile?.image_public_id) {
      await deleteFromCloudinary(currentFile.image_public_id);
    }
    const { public_id, secure_url } = await uploadCloudinary(selectedFile);
    form.setValue(`assignments.${index}.file`, {
      image_public_id: public_id,
      image_url: secure_url,
      name: selectedFile.name,
      size: selectedFile.size,
    });
    form.clearErrors(`assignments.${index}.file`);
  };

  const onSubmit = (data: AssignmentFormData) => {
    createAssignment.mutate(data, {
      onSuccess: () => form.reset(EMPTY_VALUES),
      onError: (error) => {
        error.errors?.forEach((err) =>
          form.setError(err.field as keyof AssignmentFormData, { message: err.message })
        );
      },
    });
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(state) => {
        if (!state) {
          closeModal("assignment.create");
          form.reset(EMPTY_VALUES);
        }
      }}
    >
      <DialogContent className="max-w-4xl w-[95vw] sm:w-full max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl">
        <DialogHeader className="p-6 pb-4 border-b border-border-subtle shrink-0">
          <DialogTitle className="text-xl font-bold text-foreground">Send New Assignment</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Post an assignment to a selected class.
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          <Form {...form}>
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="class_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel htmlFor="class">Select Class</FormLabel>
                    <Select
                      onValueChange={(value) => {
                        field.onChange(value);
                        form.setValue("assignments", []);
                      }}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full" id="class">
                          <SelectValue placeholder="Choose class" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.values(formattedClassesMap).map((cls) => (
                          <SelectItem key={cls._id} value={cls._id}>
                            {cls.class_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {selectedClass && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-semibold text-foreground">Subject Assignments</h3>
                    <Button type="button" onClick={addAssignmentRow} variant="outline" size="sm">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Assignment
                    </Button>
                  </div>

                  {fields.length === 0 && (
                    <div className="text-center py-8 border-2 border-dashed border-border-subtle rounded-xl">
                      <p className="text-sm text-muted-foreground">
                        No assignments added yet. Click &quot;Add Assignment&quot; to start.
                      </p>
                    </div>
                  )}
                  <div className="grid sm:grid-cols-2 gap-4">
                    {fields.map((field, index) => {
                      const currentFile = form.watch(`assignments.${index}.file`);

                      return (
                        <div
                          key={field.id}
                          className="border border-border-subtle rounded-xl p-4 space-y-4 bg-surface"
                        >
                          <div className="flex justify-between items-center">
                            <h4 className="font-medium text-sm">Assignment {index + 1}</h4>
                            {fields.length > 1 && (
                              <Button
                                type="button"
                                onClick={() => remove(index)}
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:text-destructive hover:bg-destructive-subtle"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>

                          <FormField
                            control={form.control}
                            name={`assignments.${index}.subject`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Subject</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="w-full">
                                      <SelectValue placeholder="Choose subject" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {selectedClass.subjects.map((subject) => (
                                      <SelectItem key={subject._id} value={subject.name}>
                                        {subject.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`assignments.${index}.title`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Assignment Title</FormLabel>
                                <FormControl>
                                  <Input placeholder="Enter assignment title" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`assignments.${index}.description`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Description</FormLabel>
                                <FormControl>
                                  <Textarea
                                    placeholder="Enter assignment description and instructions"
                                    className="min-h-20"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`assignments.${index}.file`}
                            render={({
                              // eslint-disable-next-line @typescript-eslint/no-unused-vars
                              field: { onChange, value, ...field },
                            }) => (
                              <FormItem>
                                <FormLabel>Upload File (Optional)</FormLabel>
                                <FormControl>
                                  <div
                                    className={cn(
                                      "cursor-pointer transition-colors",
                                      draggedIndex === index && "bg-primary-subtle rounded-xl"
                                    )}
                                    onDrop={(e) => handleDrop(e, index)}
                                    onDragOver={(e) => handleDragOver(e, index)}
                                    onDragLeave={handleDragLeave}
                                    onClick={() => document.getElementById(`file-${index}`)?.click()}
                                  >
                                    {currentFile?.image_public_id ? (
                                      <div className="w-full p-2 bg-card border border-border-subtle rounded-xl flex justify-between items-center">
                                        <p className="text-xs font-medium">
                                          {currentFile.name}{" "}
                                          <span className="text-xs ml-2 text-muted-foreground">
                                            {(currentFile.size / (1024 * 1024)).toFixed(2)}MB
                                          </span>
                                        </p>
                                        <Button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            form.setValue(`assignments.${index}.file`, {
                                              image_public_id: "",
                                              image_url: "",
                                              name: "",
                                              size: 0,
                                            });
                                          }}
                                          variant="ghost"
                                          size="sm"
                                          type="button"
                                        >
                                          <X className="w-4 h-4" />
                                        </Button>
                                      </div>
                                    ) : (
                                      <div className="border-2 border-dashed border-border-subtle rounded-xl p-4 text-center hover:border-primary transition-colors">
                                        <Upload className="w-5 h-5 text-muted-foreground mx-auto mb-1" />
                                        <p className="text-xs text-foreground font-medium">
                                          Click to upload or drag and drop
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                          PDF, DOC, DOCX, Images up to 4MB
                                        </p>
                                      </div>
                                    )}
                                    <Input
                                      id={`file-${index}`}
                                      type="file"
                                      accept=".pdf,.doc,.docx,image/jpeg,image/jpg,image/png,image/gif,image/webp"
                                      className="hidden"
                                      onChange={(e) => {
                                        const selectedFile = e.target.files?.[0];
                                        if (selectedFile) handleFileSelect(selectedFile, index);
                                      }}
                                      {...field}
                                    />
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {form.formState.errors.assignments?.root && (
                    <p className="text-xs text-destructive font-medium">
                      {form.formState.errors.assignments.root.message}
                    </p>
                  )}
                </div>
              )}
            </div>
          </Form>
        </div>
        <DialogFooter className="p-4 sm:p-6 border-t border-border-subtle bg-surface/40 shrink-0 flex items-center justify-end gap-2">
          <Button variant="outline" type="button" onClick={() => closeModal("assignment.create")}>
            Cancel
          </Button>
          <Button
            onClick={form.handleSubmit(onSubmit)}
            type="button"
            disabled={!selectedClass || fields.length === 0 || createAssignment.isPending}
          >
            Send Assignments
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
