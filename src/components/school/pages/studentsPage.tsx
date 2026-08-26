"use client";

import React, { useState, useMemo } from "react";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageHeader } from "@/components/common/page-header";
import { useRouter } from "next/navigation";
import {
  Search,
  Users,
  X,
  Edit,
  Eye,
  Phone,
  Droplet,
  ArrowUpDown,
  LayoutGrid,
  List,
  Layers,
  GraduationCap,
  Filter,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { useModal } from "@/stores/modal.store";
import { usePopulatedClasses } from "@/features/class";

const bloodGroups = ["All", "A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−"];

export default function StudentsPage() {
  const { data: populatedClasses = [], isLoading } = usePopulatedClasses();
  const { openModal } = useModal();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClassFilter, setSelectedClassFilter] = useState("all");
  const [selectedBloodGroup, setSelectedBloodGroup] = useState("All");
  const [sortBy, setSortBy] = useState<"roll" | "name" | "serial">("roll");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");

  const router = useRouter();

  // Flattened students with their class info
  const allStudents = useMemo(() => {
    const list: Array<
      (typeof populatedClasses)[0]["students"][0] & {
        class_id: string;
        class_name: string;
      }
    > = [];

    populatedClasses.forEach((cls) => {
      cls.students?.forEach((stu) => {
        list.push({
          ...stu,
          class_id: cls._id,
          class_name: cls.class_name,
        });
      });
    });

    return list;
  }, [populatedClasses]);

  // Filtering & Sorting
  const filteredStudents = useMemo(() => {
    return allStudents
      .filter((student) => {
        // Search query match
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchesName = student.name.toLowerCase().includes(q);
          const matchesRoll = String(student.rollnumber).includes(q);
          const matchesSerial = String(student.serialNumber).includes(q);
          const matchesFather = student.fatherName?.toLowerCase().includes(q);
          const matchesMobile = String(student.mobileNumber).includes(q);
          const matchesClass = student.class_name.toLowerCase().includes(q);
          if (!matchesName && !matchesRoll && !matchesSerial && !matchesFather && !matchesMobile && !matchesClass) {
            return false;
          }
        }

        // Class filter
        if (selectedClassFilter !== "all" && student.class_id !== selectedClassFilter) {
          return false;
        }

        // Blood group filter
        if (selectedBloodGroup !== "All" && student.bloodGroup !== selectedBloodGroup) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortBy === "roll") {
          cmp = Number(a.rollnumber) - Number(b.rollnumber);
        } else if (sortBy === "name") {
          cmp = a.name.localeCompare(b.name);
        } else if (sortBy === "serial") {
          cmp = Number(a.serialNumber) - Number(b.serialNumber);
        }
        return sortOrder === "asc" ? cmp : -cmp;
      });
  }, [allStudents, searchQuery, selectedClassFilter, selectedBloodGroup, sortBy, sortOrder]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedClassFilter !== "all" ||
    selectedBloodGroup !== "All";

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedClassFilter("all");
    setSelectedBloodGroup("All");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Directory"
        description="Search, filter, and manage enrolled students across all active class sections"
      >
        <Button className="w-full sm:w-auto" onClick={() => openModal("student.upsert", {})}>
          <Plus className="w-4 h-4 mr-2" />
          Add Student
        </Button>
      </PageHeader>

      {/* Top Metrics Cards - Compact on mobile */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Enrolled
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-primary-subtle flex items-center justify-center text-primary shrink-0">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {allStudents.length}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">
            Active student accounts
          </p>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Classes
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-info-subtle flex items-center justify-center text-info-subtle-foreground shrink-0">
              <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {populatedClasses.length}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">
            Class sections
          </p>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Filtered Result
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-success-subtle flex items-center justify-center text-success-subtle-foreground shrink-0">
              <Filter className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {filteredStudents.length}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">
            Students matching criteria
          </p>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Avg Class Size
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-warning-subtle flex items-center justify-center text-warning-subtle-foreground shrink-0">
              <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {populatedClasses.length > 0
              ? Math.round(allStudents.length / populatedClasses.length)
              : 0}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">
            Students per section
          </p>
        </Card>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-surface p-4 rounded-2xl border border-border-subtle space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, roll no, serial, father, mobile..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10 bg-card border-border-subtle text-xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filters Row */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Class Filter */}
            <Select
              value={selectedClassFilter}
              onValueChange={setSelectedClassFilter}
            >
              <SelectTrigger className="w-[150px] h-10 bg-card border-border-subtle text-xs">
                <SelectValue placeholder="All Classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {populatedClasses.map((cls) => (
                  <SelectItem key={cls._id} value={cls._id}>
                    {cls.class_name} ({cls.students.length})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Blood Group Filter */}
            <Select
              value={selectedBloodGroup}
              onValueChange={setSelectedBloodGroup}
            >
              <SelectTrigger className="w-[120px] h-10 bg-card border-border-subtle text-xs">
                <SelectValue placeholder="Blood Group" />
              </SelectTrigger>
              <SelectContent>
                {bloodGroups.map((bg) => (
                  <SelectItem key={bg} value={bg}>
                    {bg === "All" ? "All Blood Groups" : `Blood: ${bg}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Sort Dropdown */}
            <Select
              value={sortBy}
              onValueChange={(val: "roll" | "name" | "serial") => setSortBy(val)}
            >
              <SelectTrigger className="w-[140px] h-10 bg-card border-border-subtle text-xs">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="roll">Sort by Roll No</SelectItem>
                <SelectItem value="name">Sort by Name</SelectItem>
                <SelectItem value="serial">Sort by Serial</SelectItem>
              </SelectContent>
            </Select>

            {/* Sort Order Toggle */}
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 bg-card border-border-subtle shrink-0"
              onClick={() => setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
              title={`Sort order: ${sortOrder === "asc" ? "Ascending" : "Descending"}`}
            >
              <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
            </Button>

            {/* View Mode Toggle */}
            <div className="bg-card border border-border-subtle rounded-xl p-1 flex items-center gap-1">
              <Button
                variant={viewMode === "table" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className="h-8 px-2.5 text-xs gap-1.5"
              >
                <List className="h-3.5 w-3.5" />
                Table
              </Button>
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="h-8 px-2.5 text-xs gap-1.5"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </Button>
            </div>

            {/* Reset Button */}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-10 text-xs text-muted-foreground hover:text-foreground"
              >
                Reset
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Student Listing */}
      {!isLoading && allStudents.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-2">
          <div className="max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 bg-primary-subtle text-primary rounded-2xl flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-foreground">No Students Registered</h2>
            <p className="text-xs text-muted-foreground">
              Add your first student to an active class section to get started.
            </p>
            <div className="pt-2">
              <Button onClick={() => openModal("student.upsert", {})}>
                Register First Student
              </Button>
            </div>
          </div>
        </Card>
      ) : filteredStudents.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <div className="max-w-md mx-auto space-y-2">
            <p className="text-base font-semibold text-foreground">No matching students found</p>
            <p className="text-xs text-muted-foreground">
              Try adjusting your search query, class section, or blood group filters.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              className="mt-2 text-xs"
            >
              Clear All Filters
            </Button>
          </div>
        </Card>
      ) : viewMode === "table" ? (
        /* ================= TABULAR VIEW ================= */
        <Card className="overflow-hidden shadow-xs border-border-subtle">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-surface/60">
                <TableRow>
                  <TableHead className="w-[60px] text-center">Roll</TableHead>
                  <TableHead className="min-w-[220px]">Student</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Father&apos;s Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Blood Group</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((student) => (
                  <TableRow
                    key={student._id}
                    className="hover:bg-surface/50 cursor-pointer transition-colors group"
                    onClick={() => router.push(`/school/students/${student._id}`)}
                  >
                    {/* Roll No */}
                    <TableCell className="text-center font-mono font-bold text-xs text-foreground">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-surface border border-border-subtle">
                        {student.rollnumber}
                      </span>
                    </TableCell>

                    {/* Student Info */}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 border border-border-subtle rounded-xl shrink-0">
                          <AvatarImage
                            src={student.image_url}
                            alt={student.name}
                            className="object-cover"
                          />
                          <AvatarFallback className="text-xs font-bold bg-primary text-primary-foreground rounded-xl">
                            {student.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-foreground truncate group-hover:text-primary transition-colors">
                            {student.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Serial: {student.serialNumber}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    {/* Class */}
                    <TableCell>
                      <Badge variant="secondary" className="text-xs font-semibold">
                        {student.class_name}
                      </Badge>
                    </TableCell>

                    {/* Father Name */}
                    <TableCell className="text-xs text-foreground font-medium">
                      {student.fatherName || "—"}
                    </TableCell>

                    {/* Contact */}
                    <TableCell className="text-xs text-muted-foreground font-mono">
                      {student.mobileNumber ? (
                        <span className="flex items-center gap-1 text-foreground">
                          <Phone className="w-3 h-3 text-muted-foreground" />
                          +91 {student.mobileNumber}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>

                    {/* Blood Group */}
                    <TableCell>
                      {student.bloodGroup ? (
                        <Badge
                          variant="outline"
                          className="text-[11px] font-semibold gap-1 text-foreground"
                        >
                          <Droplet className="w-2.5 h-2.5 text-destructive fill-destructive" />
                          {student.bloodGroup}
                        </Badge>
                      ) : (
                        "—"
                      )}
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="text-right">
                      <div
                        className="flex items-center justify-end gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary-subtle rounded-lg"
                          title="View Profile"
                          asChild
                        >
                          <Link href={`/school/students/${student._id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-surface rounded-lg"
                          title="Edit Student"
                          onClick={() =>
                            openModal("student.upsert", {
                              student: { ...student, rollnumber: Number(student.rollnumber) },
                            })
                          }
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between px-4 py-3 border-t border-border-subtle bg-surface/30 text-xs text-muted-foreground">
            <span>
              Showing <strong className="text-foreground">{filteredStudents.length}</strong> of{" "}
              <strong className="text-foreground">{allStudents.length}</strong> total students
            </span>
            <span>Click any student row to view complete academic profile</span>
          </div>
        </Card>
      ) : (
        /* ================= GRID VIEW ================= */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredStudents.map((student) => (
            <Card
              key={student._id}
              className="hover:border-primary/50 transition-all hover:shadow-sm cursor-pointer border-border-subtle bg-card group"
              onClick={() => router.push(`/school/students/${student._id}`)}
            >
              <CardHeader className="p-4 pb-3">
                <div className="flex items-start gap-3">
                  <Avatar className="h-12 w-12 border border-border-subtle rounded-xl shrink-0">
                    <AvatarImage
                      src={student.image_url}
                      alt={student.name}
                      className="object-cover"
                    />
                    <AvatarFallback className="text-xs bg-primary text-primary-foreground font-bold rounded-xl">
                      {student.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate group-hover:text-primary transition-colors">
                      {student.name}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-medium">
                        {student.class_name}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        #{student.rollnumber}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      openModal("student.upsert", {
                        student: { ...student, rollnumber: Number(student.rollnumber) },
                      });
                    }}
                    className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
                    title="Edit Student"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="p-4 pt-0 text-xs text-muted-foreground space-y-1.5 border-t border-border-subtle/50 pt-2.5">
                <div className="flex justify-between items-center text-[11px]">
                  <span>Father:</span>
                  <span className="font-medium text-foreground truncate max-w-[130px]">
                    {student.fatherName || "—"}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px]">
                  <span>Contact:</span>
                  <span className="font-mono text-foreground">
                    {student.mobileNumber ? `+91 ${student.mobileNumber}` : "—"}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px]">
                  <span>Blood Group:</span>
                  <span className="font-semibold text-foreground">
                    {student.bloodGroup || "—"}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
