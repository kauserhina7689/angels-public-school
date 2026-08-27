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
  showPrint = true,
}: {
  classes: {
    _id: string;
    class_name: string;
  }[];
  currentClass: string;
  showPrint?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [selectedClass, setSelectedClass] = useState(
    currentClass || classes[0]?._id || ""
  );

  useEffect(() => {
    if (currentClass && currentClass !== selectedClass) {
      setSelectedClass(currentClass);
    } else if (!currentClass && classes.length > 0) {
      const firstClass = classes[0]._id;
      setSelectedClass(firstClass);
      
      // Auto-select the first class in the URL if none is present
      if (searchParams.get("class_id") !== firstClass) {
        const params = new URLSearchParams(searchParams.toString());
        params.set("class_id", firstClass);
        router.replace(`?${params.toString()}`, { scroll: false });
      }
    }
  }, [currentClass, classes, searchParams, router, selectedClass]);

  const handleValueChange = (val: string) => {
    setSelectedClass(val);
    const params = new URLSearchParams(searchParams.toString());
    params.set("class_id", val);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="flex gap-2.5 flex-wrap items-center print:hidden">
      <Select value={selectedClass} onValueChange={handleValueChange}>
        <SelectTrigger className="w-[160px] h-9 text-xs">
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

      {showPrint && (
        <Button size="sm" variant="outline" className="h-9 text-xs" onClick={() => window.print()}>
          <Printer className="w-3.5 h-3.5 mr-1.5" />
          Print
        </Button>
      )}
    </div>
  );
}

export default ReportSelector;
