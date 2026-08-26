"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface DatePickerProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "onChange" | "value"
  > {
  onChange?: (date?: Date) => void;
  value?: string | Date;
  futureDateAllowed?: boolean;
  notAllowedDates?: (Date | string)[];
}

export default function DatePicker({
  onChange,
  value,
  className,
  futureDateAllowed = false,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  notAllowedDates,
  disabled = false,
  ...props
}: DatePickerProps) {
  // Format value to YYYY-MM-DD for native <input type="date">
  const formattedValue = React.useMemo(() => {
    if (!value) return "";
    if (value instanceof Date) {
      if (isNaN(value.getTime())) return "";
      const year = value.getFullYear();
      const month = String(value.getMonth() + 1).padStart(2, "0");
      const day = String(value.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }
    if (typeof value === "string") {
      if (value.includes("T")) {
        return value.split("T")[0];
      }
      return value;
    }
    return "";
  }, [value]);

  const maxDate = !futureDateAllowed
    ? new Date().toISOString().split("T")[0]
    : undefined;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!val) {
      if (onChange) onChange(undefined);
      return;
    }
    const [year, month, day] = val.split("-").map(Number);
    const dateObj = new Date(year, month - 1, day);
    if (onChange) {
      onChange(dateObj);
    }
  };

  return (
    <Input
      type="date"
      value={formattedValue}
      max={maxDate}
      disabled={disabled}
      onChange={handleChange}
      className={cn(
        "bg-surface border-border-subtle text-foreground cursor-pointer focus:ring-primary h-10 w-full rounded-xl text-sm font-medium",
        className
      )}
      {...props}
    />
  );
}
