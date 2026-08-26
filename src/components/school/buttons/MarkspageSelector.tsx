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
import { examTypes } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function MarkspageSelector({
  classes,
  currentClass,
  currentSubject,
}: {
  classes: {
    session: string;
    class_name: string;
    _id: string;
    students: string[];
    subjects: {
      name: string;
      _id: string;
    }[];
  }[];
  currentClass: string;
  currentSubject: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedClass, setSelectedClass] = useState(
    currentClass || classes[0]?._id
  );

  const [selectedExam, setSelectedExam] = useState("unitTest1");

  const subjects = useMemo(() => {
    return classes.find((c) => c._id === selectedClass)?.subjects ?? [];
  }, [classes, selectedClass]);

  const [selectedSubject, setSelectedSubject] = useState(
    currentSubject || subjects[0]?._id || ""
  );

  useEffect(() => {
    if (!subjects.find((s) => s._id === selectedSubject)) {
      setSelectedSubject(subjects[0]?._id || "");
    }
  }, [subjects, selectedSubject]);

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());

    params.set("classname", selectedClass);
    params.set("exam", selectedExam);
    params.set("subject", selectedSubject);

    router.replace(`?${params.toString()}`);
  }, [selectedClass, selectedExam, selectedSubject, searchParams, router]);

  return (
    <CardHeader className="border-b border-border-subtle mb-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary-subtle rounded-lg border border-primary/20">
            <BookOpen className="w-5 h-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-base font-semibold">Student Marks Register</CardTitle>
            <CardDescription className="text-xs">
              View and enter subject marks across examinations
            </CardDescription>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap items-center w-full md:w-auto">
          <Button
            variant="outline"
            className="w-full sm:w-auto text-xs"
            size="sm"
            onClick={() => {
              const params = new URLSearchParams(searchParams.toString());
              params.set("class_id", selectedClass);
              router.replace(`/school/tabulation?${params.toString()}`);
            }}
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" />
            Print Tabulation
          </Button>

          <Select value={selectedClass} onValueChange={setSelectedClass}>
            <SelectTrigger className="w-full sm:w-[140px] text-xs h-9">
              <SelectValue />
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
            <SelectTrigger className="w-full sm:w-[140px] text-xs h-9">
              <SelectValue />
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
            <SelectTrigger className="w-full sm:w-[140px] text-xs h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Examination</SelectLabel>
                {Object.entries(examTypes).map(([exam, examString]) => (
                  <SelectItem key={exam} value={exam}>
                    {examString}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>
    </CardHeader>
  );
}

export default MarkspageSelector;
