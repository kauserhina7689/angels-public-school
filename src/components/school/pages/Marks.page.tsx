"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MarkRow, useMarks, useSaveAllMarks, useSaveMark } from "@/features/marks";

export default function MarksPage() {
  const searchParams = useSearchParams();
  const classId = searchParams.get("classname") || "";
  const subjectId = searchParams.get("subject") || "";
  const examType = searchParams.get("exam") || "";

  const { data: marks, isLoading } = useMarks(classId, subjectId, examType);
  const saveMark = useSaveMark();
  const saveAllMarks = useSaveAllMarks();

  const [newMarks, setNewMarks] = useState<(MarkRow & { saved: number })[]>([]);

  useEffect(() => {
    if (marks) {
      setNewMarks(marks.map((m) => ({ ...m, saved: m.obtained })));
    } else {
      setNewMarks([]);
    }
  }, [marks]);

  const isChanged = newMarks.some((m) => m.obtained !== m.saved);

  const handleSaveOne = (record: (typeof newMarks)[number]) => {
    saveMark.mutate(
      { classId, subjectId, examType, studentId: record.student_id, obtained: record.obtained, absent: record.absent },
      {
        onSuccess: () => {
          setNewMarks((prev) =>
            prev.map((m) => (m.student_id === record.student_id ? { ...m, saved: m.obtained } : m))
          );
        },
      }
    );
  };

  const handleSaveAll = () => {
    saveAllMarks.mutate(
      {
        classId,
        subjectId,
        examType,
        marks: newMarks.map((m) => ({ studentId: m.student_id, obtained: m.obtained, absent: m.absent })),
      },
      {
        onSuccess: () => {
          setNewMarks((prev) => prev.map((m) => ({ ...m, saved: m.obtained })));
        },
      }
    );
  };

  return (
    <CardContent className="flex-1 min-h-0 p-0 flex flex-col overflow-hidden">
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto">
        <Table>
          <TableHeader className="bg-surface/95 backdrop-blur-xs sticky top-0 z-10">
            <TableRow>
              <TableHead className="w-24 min-w-[70px]">Roll No</TableHead>
              <TableHead className="min-w-[180px]">Student Name</TableHead>
              <TableHead className="w-36 min-w-[120px]">Marks Obtained</TableHead>
              <TableHead className="w-28 min-w-[100px] text-right">
                <Button
                  disabled={!isChanged || saveAllMarks.isPending || isLoading}
                  onClick={handleSaveAll}
                  size="sm"
                >
                  {saveAllMarks.isPending ? "Saving..." : "Save All"}
                </Button>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-36" /></TableCell>
                  <TableCell><Skeleton className="h-9 w-24 rounded-md" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-8 w-14 ml-auto rounded-md" /></TableCell>
                </TableRow>
              ))
            ) : newMarks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-12 text-muted-foreground text-xs">
                  {!classId
                    ? "Please select a class to view and enter marks."
                    : "No students enrolled in this class section."}
                </TableCell>
              </TableRow>
            ) : (
              newMarks
                .slice()
                .sort((a, b) => Number(a.rollNumber) - Number(b.rollNumber))
                .map((record, index) => (
                  <TableRow key={record.student_id} className="hover:bg-surface/40">
                    <TableCell className="font-mono text-xs font-bold">{record.rollNumber}</TableCell>
                    <TableCell className="font-medium text-foreground text-sm">{record.name}</TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        value={record.obtained}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setNewMarks((prev) =>
                            prev.map((m) => (m.student_id === record.student_id ? { ...m, obtained: val } : m))
                          );
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            const inputs = document.querySelectorAll<HTMLInputElement>("input[type='number']");
                            inputs[index + 1]?.focus();
                          }
                        }}
                        className="w-24 h-9 font-mono text-xs"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        disabled={record.saved === record.obtained || saveMark.isPending}
                        onClick={() => handleSaveOne(record)}
                        variant="ghost"
                        size="sm"
                        className="text-xs"
                      >
                        {saveMark.isPending ? "..." : "Save"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
            )}
          </TableBody>
        </Table>
      </div>
    </CardContent>
  );
}
