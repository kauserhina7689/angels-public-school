"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { User2, Loader2 } from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import DatePicker from "@/components/common/DatePicker";
import { bloodGroups, formatDateLocal } from "@/lib/utils";
import { useIsModalOpen, useModal, useModalProps } from "@/stores/modal.store";
import { studentFormSchema, StudentFormData, useSaveStudent } from "@/features/student";
import { useClasses } from "@/features/class";

const EMPTY_VALUES: StudentFormData = {
  name: "",
  fatherName: "",
  motherName: "",
  address: "",
  serialNumber: 0,
  class_id: "",
  rollnumber: 0,
  mobileNumber: 0,
  adhaarNumber: 0,
  dob: formatDateLocal(new Date()),
  bloodGroup: "AB−",
  _id: "new",
  file: null as unknown as File,
};

const textFields: { name: keyof Omit<StudentFormData, "file">; label: string; type?: string }[] = [
  { name: "name", label: "Name" },
  { name: "fatherName", label: "Father's Name" },
  { name: "motherName", label: "Mother's Name" },
  { name: "address", label: "Address" },
  { name: "mobileNumber", label: "Mobile Number", type: "number" },
  { name: "adhaarNumber", label: "Aadhaar Number", type: "number" },
  { name: "serialNumber", label: "Serial Number", type: "number" },
  { name: "rollnumber", label: "Roll Number", type: "number" },
];

export function StudentFormModal() {
  const isOpen = useIsModalOpen("student.upsert");
  const { closeModal, openModal } = useModal();
  const props = useModalProps("student.upsert");
  const student = props?.student;
  const { data: classes = [] } = useClasses();
  const saveStudent = useSaveStudent();
  const [preview, setPreview] = useState<string | null>(null);
  const [classChangeConfirmed, setClassChangeConfirmed] = useState(false);

  const form = useForm<StudentFormData>({
    resolver: zodResolver(studentFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  useEffect(() => {
    if (!isOpen) return;
    setClassChangeConfirmed(false);
    if (student) {
      const { _id, dob, image_url, image_public_id, class_id, ...rest } = student;
      form.reset({
        ...rest,
        class_id,
        dob: formatDateLocal(dob),
        _id,
        file: { image_public_id, image_url },
      });
      setPreview(image_url);
    } else {
      form.reset({ ...EMPTY_VALUES, class_id: classes[0]?._id ?? "" });
      setPreview(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, student]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      form.setValue("file", file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const onSubmit = (data: StudentFormData) => {
    saveStudent.mutate(
      { ...data, oldClassId: student?.class_id || "new" },
      {
        onSuccess: () => {
          form.reset(EMPTY_VALUES);
          setPreview(null);
        },
        onError: (error) => {
          error.errors?.forEach((err) =>
            form.setError(err.field as keyof StudentFormData, { message: err.message })
          );
        },
      }
    );
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(state) => {
        if (!state) {
          closeModal("student.upsert");
          form.reset(EMPTY_VALUES);
          setPreview(null);
        }
      }}
    >
      <DialogContent className="max-w-3xl w-[95vw] sm:w-full max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl">
        <DialogHeader className="p-6 pb-4 border-b border-border-subtle shrink-0">
          <DialogTitle>{student ? "Edit Student" : "Add New Student"}</DialogTitle>
          <DialogDescription>Create or update a student profile.</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col flex-1 min-h-0 overflow-hidden"
          >
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="file"
                  render={() => (
                    <FormItem className="md:col-span-2">
                      <FormLabel
                        htmlFor="studentImage"
                        className="relative h-28 rounded-full overflow-hidden aspect-square border-2 border-dashed border-border-subtle hover:border-primary cursor-pointer mx-auto flex items-center justify-center bg-surface transition-colors"
                      >
                        {preview ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={preview}
                            alt="Student preview"
                            className="object-cover absolute rounded-full inset-0 h-full w-full"
                          />
                        ) : (
                          <div className="h-full w-full rounded-full flex flex-col items-center justify-center text-muted-foreground">
                            <User2 className="h-10 w-10 mb-1" />
                            <span className="text-[10px]">Photo</span>
                          </div>
                        )}
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                          id="studentImage"
                        />
                      </FormLabel>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {textFields.map(({ name, label, type = "text" }) => (
                  <FormField
                    key={name}
                    control={form.control}
                    name={name as keyof StudentFormData}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{label}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={label}
                            type={type}
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            {...(field as any)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
                <FormField
                  control={form.control}
                  name="class_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Class</FormLabel>
                      <Select
                        onValueChange={(value) => {
                          if (value !== student?.class_id && student && !classChangeConfirmed) {
                            openModal("class.change.confirm", {
                              pendingClassId: value,
                              onConfirm: (classId) => {
                                setClassChangeConfirmed(true);
                                field.onChange(classId);
                              },
                            });
                          } else {
                            field.onChange(value);
                          }
                        }}
                        defaultValue={field.value}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select a class" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {classes.map((c) => (
                            <SelectItem key={c._id} value={c._id}>
                              {c.class_name}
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
                  name="bloodGroup"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Blood group</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select a blood group" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {bloodGroups.map((c) => (
                            <SelectItem key={c} value={c}>
                              {c}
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
                  name="dob"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date of birth</FormLabel>
                      <FormControl>
                        <DatePicker
                          value={field.value}
                          onChange={(date) => field.onChange(formatDateLocal(date!))}
                          className="w-full"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <DialogFooter className="p-4 sm:p-6 border-t border-border-subtle bg-surface/40 shrink-0 flex items-center justify-end gap-2">
              <Button
                type="button"
                onClick={() => closeModal("student.upsert")}
                variant="outline"
                disabled={saveStudent.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveStudent.isPending}>
                {saveStudent.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Register Student
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
