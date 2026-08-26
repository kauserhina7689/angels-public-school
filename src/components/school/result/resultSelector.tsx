"use client";

import { useEffect, useState } from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";

function ReportSelector({
  classes,
  currentClass,
}: {
  classes: {
    _id: string;
    class_name: string;
  }[];
  currentClass: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedClass, setSelectedClass] = useState(
    currentClass || classes[0]?._id
  );

  useEffect(() => {
    if (!selectedClass) return;

    const params = new URLSearchParams(searchParams.toString());
    params.set("class_id", selectedClass);

    router.replace(`?${params.toString()}`);
  }, [selectedClass, searchParams, router]);

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 print:hidden">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Report Cards</h1>
        <p className="text-sm text-muted-foreground">
          View and print student academic performance cards
        </p>
      </div>

      <div className="flex gap-3 flex-wrap items-center">
        <Select value={selectedClass} onValueChange={setSelectedClass}>
          <SelectTrigger className="w-[180px]">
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

        <Button onClick={() => window.print()}>
          <Printer className="w-4 h-4 mr-2" />
          Print
        </Button>
      </div>
    </div>
  );
}

export default ReportSelector;
