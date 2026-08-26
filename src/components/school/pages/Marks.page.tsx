"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MarkRow, useMarks, useSaveAllMarks, useSaveMark } from "@/features/marks";

export default function MarksPage() {
  const searchParams = useSearchParams();
  const classId = searchParams.get("classname") || "";
  const subjectId = searchParams.get("subject") || "";
  const examType = searchParams.get("exam") || "";

  const { data: marks = [] } = useMarks(classId, subjectId, examType);
  const saveMark = useSaveMark();
  const saveAllMarks = useSaveAllMarks();

  const [newMarks, setNewMarks] = useState<(MarkRow & { saved: number })[]>([]);

  useEffect(() => {
    setNewMarks(marks.map((m) => ({ ...m, saved: m.obtained })));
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
    <CardContent className="p-0">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-24">Roll No</TableHead>
              <TableHead>Student Name</TableHead>
              <TableHead className="w-36">Marks Obtained</TableHead>
              <TableHead className="w-28 text-right">
                <Button
                  disabled={!isChanged || saveAllMarks.isPending}
                  onClick={handleSaveAll}
                  size="sm"
                >
                  Save All
                </Button>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {newMarks
              .slice()
              .sort((a, b) => Number(a.rollNumber) - Number(b.rollNumber))
              .map((record, index) => (
                <TableRow key={record.student_id}>
                  <TableCell className="font-mono text-xs">{record.rollNumber}</TableCell>
                  <TableCell className="font-medium text-foreground">{record.name}</TableCell>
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
                      className="w-24 h-9"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      disabled={record.saved === record.obtained || saveMark.isPending}
                      onClick={() => handleSaveOne(record)}
                      variant="ghost"
                      size="sm"
                    >
                      Save
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>
    </CardContent>
  );
}
