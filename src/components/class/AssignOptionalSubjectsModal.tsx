"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useIsModalOpen, useModal, useModalProps } from "@/stores/modal.store";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { PopulatedClass } from "@/features/class";

// Dummy query to fetch students for this class - assuming an endpoint exists or we can just fetch populated classes
export function AssignOptionalSubjectsModal() {
  const isOpen = useIsModalOpen("class.optional_subjects");
  const { closeModal } = useModal();
  const props = useModalProps("class.optional_subjects");
  const cls = props?.class; // ClassSummary
  
  const queryClient = useQueryClient();
  const [selections, setSelections] = useState<Record<string, string[]>>({});

  // Fetch populated class to get students
  const { data: populatedClasses, isLoading } = useQuery({
    queryKey: ["classes", "populated"],
    queryFn: async () => {
      const res = await fetch("/api/classes/populated");
      if (!res.ok) throw new Error("Failed to fetch classes");
      return res.json() as Promise<PopulatedClass[]>;
    },
    enabled: isOpen && !!cls,
  });

  const students = useMemo(() => {
    const activePopulatedClass = populatedClasses?.find(c => c._id === cls?._id);
    return activePopulatedClass?.students || [];
  }, [populatedClasses, cls?._id]);

  const optionalSubjects = cls?.subjects?.filter((s) => s.isOptional) || [];

  useEffect(() => {
    if (isOpen && students.length > 0) {
      const initial: Record<string, string[]> = {};
      students.forEach(s => {
        initial[s._id] = s.optionalSubjects || [];
      });
      setSelections(initial);
    }
  }, [isOpen, students]);

  const updateMutation = useMutation({
    mutationFn: async (payload: { sessionId: string; assignments: { studentId: string; optionalSubjects: string[] }[] }) => {
      if (!cls?._id) return;
      const res = await fetch(`/api/classes/${cls._id}/optional-subjects`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to save assignments");
      return res.json();
    },
    onSuccess: () => {
      toast.success("Optional subjects updated successfully");
      queryClient.invalidateQueries({ queryKey: ["classes"] });
      closeModal("class.optional_subjects");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to save assignments");
    }
  });

  const handleSave = () => {
    if (!cls?.session) return;
    const assignments = Object.keys(selections).map(studentId => ({
      studentId,
      optionalSubjects: selections[studentId]
    }));
    updateMutation.mutate({ sessionId: cls.session, assignments });
  };

  const toggleSubject = (studentId: string, subjectId: string) => {
    setSelections(prev => {
      const current = prev[studentId] || [];
      if (current.includes(subjectId)) {
        return { ...prev, [studentId]: current.filter(id => id !== subjectId) };
      }
      return { ...prev, [studentId]: [...current, subjectId] };
    });
  };

  if (!cls) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(state) => !state && closeModal("class.optional_subjects")}>
      <DialogContent className="max-w-4xl w-[95vw] rounded-2xl p-0 max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b border-border-subtle shrink-0">
          <div className="flex items-center gap-2 text-primary font-semibold text-xs tracking-wide uppercase mb-1">
            <UserCheck className="w-3.5 h-3.5" />
            Assign Subjects
          </div>
          <DialogTitle className="text-xl font-bold">
            Optional Subjects: {cls.class_name}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Select which optional subjects each student is taking.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-0">
          {isLoading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : optionalSubjects.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              This class has no subjects marked as optional.
            </div>
          ) : students.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              No students enrolled in this class.
            </div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead className="bg-surface sticky top-0 shadow-sm z-10">
                <tr>
                  <th className="p-3 border-b text-left font-medium">Roll No</th>
                  <th className="p-3 border-b text-left font-medium">Student Name</th>
                  {optionalSubjects.map((sub) => (
                    <th key={sub._id} className="p-3 border-b text-center font-medium">
                      {sub.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student._id} className="border-b hover:bg-muted/30 transition-colors">
                    <td className="p-3 text-muted-foreground">{student.rollnumber}</td>
                    <td className="p-3 font-medium">{student.name}</td>
                    {optionalSubjects.map((sub) => {
                      const isSelected = selections[student._id]?.includes(sub._id);
                      return (
                        <td key={sub._id} className="p-3 text-center">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleSubject(student._id, sub._id)}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <DialogFooter className="p-4 border-t border-border-subtle bg-surface/40">
          <Button variant="outline" onClick={() => closeModal("class.optional_subjects")}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={updateMutation.isPending || optionalSubjects.length === 0 || students.length === 0}
          >
            {updateMutation.isPending ? "Saving..." : "Save Assignments"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
