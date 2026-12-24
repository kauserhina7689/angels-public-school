"use client";

import { useEffect, useMemo, useState } from "react";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BookOpen, Printer } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  buildLegacyTemplateDTO,
  getSortedTemplateExams,
  resolveSubjectExamMaxMarks,
} from "@/config/exams.config";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useClasses } from "@/features/class";
import { useResultTemplates } from "@/features/result-templates";

function MarkspageSelector({
  currentClass,
  currentSubject,
}: {
  classes?: {
    session: string;
    class_name: string;
    _id: string;
    students: string[];
    subjects: {
      name: string;
      _id: string;
    }[];
  }[];
  currentClass?: string;
  currentSubject?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: classes = [], isLoading } = useClasses();
  const { data: templates = [] } = useResultTemplates();

  const [selectedClass, setSelectedClass] = useState(
    currentClass || classes[0]?._id || ""
  );

  useEffect(() => {
    if (!selectedClass && classes.length > 0) {
      setSelectedClass(classes[0]._id);
    }
  }, [classes, selectedClass]);

  const [selectedExam, setSelectedExam] = useState(
    searchParams.get("exam") || ""
  );

  const activeClass = useMemo(() => {
    return classes.find((c) => c._id === selectedClass);
  }, [classes, selectedClass]);

  const activeTemplate = useMemo(() => {
    if (!activeClass) return null;
    if (activeClass.resultTemplateId) {
      const matched = templates.find((t) => t._id === activeClass.resultTemplateId);
      if (matched) return matched;
    }
    const preferredCode = activeClass.category === "PrePrimary" ? "pre_primary" : "standard";
    const byCode = templates.find((t) => t.code === preferredCode);
    if (byCode) return byCode;
    const def = templates.find((t) => t.isDefault);
    if (def) return def;
    return buildLegacyTemplateDTO(activeClass.session, activeClass.category);
  }, [activeClass, templates]);

  const examOptions = useMemo(() => {
    return getSortedTemplateExams(activeTemplate);
  }, [activeTemplate]);

  const subjects = useMemo(() => {
    return activeClass?.subjects ?? [];
  }, [activeClass]);

  const [selectedSubject, setSelectedSubject] = useState(
    currentSubject || subjects[0]?._id || ""
  );

  const activeSubject = useMemo(() => {
    return subjects.find((s) => s._id === selectedSubject);
  }, [subjects, selectedSubject]);

  useEffect(() => {
    if (subjects.length > 0 && !subjects.find((s) => s._id === selectedSubject)) {
      setSelectedSubject(subjects[0]?._id || "");
    }
  }, [subjects, selectedSubject]);

  useEffect(() => {
    if (examOptions.length > 0 && !examOptions.find((e) => e.key === selectedExam)) {
      setSelectedExam(examOptions[0].key);
    }
  }, [examOptions, selectedExam]);

  useEffect(() => {
    const currentClassName = searchParams.get("classname");
    const currentExam = searchParams.get("exam");
    const currentSub = searchParams.get("subject");

    if (
      (selectedClass && currentClassName !== selectedClass) ||
      (selectedExam && currentExam !== selectedExam) ||
      (selectedSubject && currentSub !== selectedSubject)
    ) {
      const params = new URLSearchParams(searchParams.toString());
      if (selectedClass) params.set("classname", selectedClass);
      if (selectedExam) params.set("exam", selectedExam);
      if (selectedSubject) params.set("subject", selectedSubject);

      router.replace(`?${params.toString()}`, { scroll: false });
    }
  }, [selectedClass, selectedExam, selectedSubject, searchParams, router]);

  return (
    <CardHeader className="shrink-0 border-b border-border-subtle p-3 @2xl/main:p-4">
      <div className="flex flex-col gap-3 @2xl/main:flex-row @2xl/main:items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 bg-primary-subtle rounded-lg border border-primary/20 shrink-0">
            <BookOpen className="w-5 h-5 text-primary" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-base font-semibold">Student Marks Register</CardTitle>
            <CardDescription className="text-xs">
              View and enter subject marks across examinations
            </CardDescription>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap items-center w-full @2xl/main:w-auto">
          <Button
            variant="outline"
            className="w-full @md/main:w-auto text-xs"
            size="sm"
            onClick={() => {
              const params = new URLSearchParams(searchParams.toString());
              if (selectedClass) params.set("class_id", selectedClass);
              router.replace(`/school/tabulation?${params.toString()}`);
            }}
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" />
            Print Tabulation
          </Button>

          {isLoading ? (
            <>
              <Skeleton className="w-full @md/main:w-auto @2xl/main:w-[140px] h-9 rounded-md" />
              <Skeleton className="w-full @md/main:w-auto @2xl/main:w-[140px] h-9 rounded-md" />
              <Skeleton className="w-full @md/main:w-auto @2xl/main:w-[140px] h-9 rounded-md" />
            </>
          ) : (
            <>
              <Select value={selectedClass} onValueChange={setSelectedClass}>
                <SelectTrigger className="w-full @md/main:w-auto @2xl/main:w-[140px] text-xs h-9">
                  <SelectValue placeholder="Select Class" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Classes</SelectLabel>
                    {classes.map((cls) => (
                      <SelectItem key={cls._id} value={cls._id}>
                        {cls.class_name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                <SelectTrigger className="w-full @md/main:w-auto @2xl/main:w-[140px] text-xs h-9">
                  <SelectValue placeholder="Select Subject" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Subjects</SelectLabel>
                    {subjects.map((sub) => (
                      <SelectItem key={sub._id} value={sub._id}>
                        {sub.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Select value={selectedExam} onValueChange={setSelectedExam}>
                <SelectTrigger className="w-full @md/main:w-auto @2xl/main:w-[180px] text-xs h-9">
                  <SelectValue placeholder="Select Exam" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Examination</SelectLabel>
                    {examOptions.map((exam) => {
                      const maxMarks = resolveSubjectExamMaxMarks(activeTemplate, activeSubject, exam.key);
                      return (
                        <SelectItem key={exam.key} value={exam.key}>
                          {exam.label} (Max: {maxMarks})
                        </SelectItem>
                      );
                    })}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </>
          )}
        </div>
      </div>
    </CardHeader>
  );
}

export default MarkspageSelector;
