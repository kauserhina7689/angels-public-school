"use client";

import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Search, Loader2, X, Check } from "lucide-react";
import { useSearchStudents, StudentSearchResult } from "@/features/student";

interface StudentSearchComboboxProps {
  onSelect: (student: StudentSearchResult | null) => void;
  selectedStudentId?: string;
  selectedStudentName?: string;
  selectedStudentDetails?: {
    _id: string;
    name: string;
    rollnumber?: string;
    class_name?: string;
    serialNumber?: number;
    fatherName?: string;
    image_url?: string;
  } | null;
  classId?: string;
  placeholder?: string;
  className?: string;
}

export function StudentSearchCombobox({
  onSelect,
  selectedStudentId,
  selectedStudentName,
  selectedStudentDetails,
  classId,
  placeholder = "Search by Name, Roll No, Admission No...",
  className = "",
}: StudentSearchComboboxProps) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentSearchResult | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Sync internal selected student with external details if provided
  const activeStudent =
    selectedStudent ||
    (selectedStudentDetails && selectedStudentDetails._id === selectedStudentId
      ? {
          _id: selectedStudentDetails._id,
          name: selectedStudentDetails.name,
          rollnumber: selectedStudentDetails.rollnumber || "—",
          class_id: "",
          class_name: selectedStudentDetails.class_name || "",
          serialNumber: selectedStudentDetails.serialNumber || 0,
          fatherName: selectedStudentDetails.fatherName || "",
          mobileNumber: 0,
          image_url: selectedStudentDetails.image_url,
        }
      : null);

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
    }, 250);
    return () => clearTimeout(handler);
  }, [query]);

  // Fetch search results from server
  const { data: results = [], isLoading } = useSearchStudents(
    debouncedQuery,
    classId,
    15
  );

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (student: StudentSearchResult) => {
    setSelectedStudent(student);
    setQuery("");
    setIsOpen(false);
    onSelect(student);
  };

  const handleClear = () => {
    setSelectedStudent(null);
    setQuery("");
    onSelect(null);
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {activeStudent || (selectedStudentId && selectedStudentName) ? (
        <div className="flex items-center justify-between p-2 px-3 rounded-xl border border-primary/30 bg-primary/5 text-xs transition-all">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shrink-0">
              {(activeStudent?.name || selectedStudentName || "S")[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-foreground truncate">
                  {activeStudent?.name || selectedStudentName}
                </span>
                {activeStudent?.rollnumber && activeStudent.rollnumber !== "—" && (
                  <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 bg-background font-mono">
                    Roll #{activeStudent.rollnumber}
                  </Badge>
                )}
              </div>
              <div className="text-[10px] text-muted-foreground truncate">
                {activeStudent?.class_name ? `Class: ${activeStudent.class_name}` : ""}
                {activeStudent?.serialNumber ? ` • Adm #${activeStudent.serialNumber}` : ""}
                {activeStudent?.fatherName ? ` • S/D of ${activeStudent.fatherName}` : ""}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            title="Clear selection"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            type="text"
            placeholder={placeholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            className="pl-9 pr-8 h-10 text-xs bg-surface border-border-subtle focus-visible:ring-primary rounded-xl"
          />
          {isLoading && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 animate-spin text-muted-foreground" />
          )}
        </div>
      )}

      {/* Autocomplete Results Dropdown */}
      {isOpen && !activeStudent && (
        <div className="absolute top-full left-0 right-0 mt-1 z-50 bg-popover border border-border shadow-lg rounded-xl overflow-hidden max-h-72 flex flex-col animate-in fade-in-0 zoom-in-95 duration-100">
          <div className="p-2 border-b border-border-subtle bg-muted/30 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
            <span>Search Results ({results.length})</span>
            {isLoading && <span className="text-primary normal-case">Searching...</span>}
          </div>

          <div className="overflow-y-auto flex-1 p-1 space-y-0.5 divide-y divide-border-subtle/50">
            {results.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    Searching student database...
                  </div>
                ) : debouncedQuery ? (
                  `No students found matching "${debouncedQuery}"`
                ) : (
                  "Type to search by student name, roll number, or admission number"
                )}
              </div>
            ) : (
              results.map((student) => {
                const isCurrent = selectedStudentId === student._id;
                return (
                  <button
                    key={student._id}
                    type="button"
                    onClick={() => handleSelect(student)}
                    className={`w-full text-left p-2.5 rounded-lg flex items-center justify-between gap-3 transition-colors ${
                      isCurrent
                        ? "bg-primary/10 text-primary"
                        : "hover:bg-accent/60 text-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar className="w-8 h-8 rounded-full border border-border shrink-0">
                        <AvatarImage src={student.image_url} alt={student.name} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                          {student.name[0]?.toUpperCase() || "S"}
                        </AvatarFallback>
                      </Avatar>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-xs text-foreground truncate">
                            {student.name}
                          </p>
                          {student.rollnumber && student.rollnumber !== "—" && (
                            <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 bg-surface font-mono shrink-0">
                              Roll #{student.rollnumber}
                            </Badge>
                          )}
                        </div>
                        <div className="text-[10px] text-muted-foreground truncate flex items-center gap-1.5 mt-0.5">
                          <span>{student.class_name}</span>
                          <span>•</span>
                          <span>Adm #{student.serialNumber}</span>
                          {student.fatherName && (
                            <>
                              <span>•</span>
                              <span className="truncate">S/D of {student.fatherName}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {isCurrent && (
                      <Check className="w-4 h-4 text-primary shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
