"use client";

import React, { useState, useEffect } from "react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { PageHeader } from "@/components/common/page-header";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Pagination } from "@/components/common/pagination";
import { useRouter } from "next/navigation";
import {
  Search,
  Users,
  X,
  Edit,
  Eye,
  Trash2,
  Phone,
  Droplet,
  ArrowUpDown,
  LayoutGrid,
  List,
  Layers,
  GraduationCap,
  Filter,
  Plus,
  MoreVertical,
  MinusCircle,
  Archive,
} from "lucide-react";
import Link from "next/link";
import { useModal } from "@/stores/modal.store";
import { useClasses } from "@/features/class";
import { useStudents, useDeleteStudent, useUnenrollStudent, useUpdateStudentStatus } from "@/features/student";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const bloodGroups = ["All", "A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−"];

export default function StudentsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedClassFilter, setSelectedClassFilter] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("active");
  const [selectedBloodGroup, setSelectedBloodGroup] = useState("All");
  const [sortBy, setSortBy] = useState<"roll" | "name" | "serial">("roll");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusModalStudent, setStatusModalStudent] = useState<{ id: string; name: string } | null>(null);

  const { data: classes = [] } = useClasses();
  const deleteStudentMutation = useDeleteStudent();
  const unenrollStudentMutation = useUnenrollStudent();
  const updateStatusMutation = useUpdateStudentStatus();
  const { openModal } = useModal();
  const router = useRouter();

  // Debounce search input for fast server-side query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Fetch paginated students from server (scalable to 10,000+ students)
  const { data, isLoading, error } = useStudents({
    page: currentPage,
    limit: pageSize,
    search: debouncedSearch.trim() || undefined,
    classId: selectedClassFilter !== "all" ? selectedClassFilter : undefined,
    bloodGroup: selectedBloodGroup !== "All" ? selectedBloodGroup : undefined,
    academicStatus: selectedStatus,
    sortBy,
    sortOrder,
  });

  const students = data?.students || [];
  const totalStudents = data?.total || 0;
  const totalPages = data?.totalPages || 1;

  // Reset to page 1 whenever filters change
  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  const handleClassFilterChange = (val: string) => {
    setSelectedClassFilter(val);
    setCurrentPage(1);
  };

  const handleBloodGroupChange = (val: string) => {
    setSelectedBloodGroup(val);
    setCurrentPage(1);
  };

  const handleStatusChange = (val: string) => {
    setSelectedStatus(val);
    setCurrentPage(1);
  };

  const handleSortByChange = (val: "roll" | "name" | "serial") => {
    setSortBy(val);
    setCurrentPage(1);
  };

  const handleSortOrderToggle = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    setCurrentPage(1);
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedClassFilter !== "all" ||
    selectedBloodGroup !== "All" ||
    selectedStatus !== "active";

  const handleResetFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setSelectedClassFilter("all");
    setSelectedBloodGroup("All");
    setSelectedStatus("active");
    setCurrentPage(1);
  };

  const filterControls = (
    <>
      <Select value={selectedClassFilter} onValueChange={handleClassFilterChange}>
        <SelectTrigger className="w-full sm:w-[130px] shrink-0 h-8 bg-card border-border-subtle text-xs">
          <SelectValue placeholder="All Classes" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Classes</SelectItem>
          {classes.map((cls) => (
            <SelectItem key={cls._id} value={cls._id}>
              {cls.class_name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={selectedBloodGroup} onValueChange={handleBloodGroupChange}>
        <SelectTrigger className="w-full sm:w-[110px] h-8 bg-card border-border-subtle text-xs">
          <SelectValue placeholder="Blood Group" />
        </SelectTrigger>
        <SelectContent>
          {bloodGroups.map((bg) => (
            <SelectItem key={bg} value={bg}>
              {bg === "All" ? "All Blood" : bg}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={selectedStatus} onValueChange={handleStatusChange}>
        <SelectTrigger className="w-full sm:w-[130px] shrink-0 h-8 bg-card border-border-subtle text-xs">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="active">Active</SelectItem>
          <SelectItem value="left_school">Left School</SelectItem>
          <SelectItem value="passed_out">Passed Out</SelectItem>
          <SelectItem value="all">All Statuses</SelectItem>
        </SelectContent>
      </Select>

      <div className="flex gap-2">
        <Select value={sortBy} onValueChange={(val: "roll" | "name" | "serial") => handleSortByChange(val)}>
          <SelectTrigger className="w-full sm:w-[120px] h-8 bg-card border-border-subtle text-xs">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="roll">Roll No</SelectItem>
            <SelectItem value="name">Name</SelectItem>
            <SelectItem value="serial">Serial</SelectItem>
          </SelectContent>
        </Select>

        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8 bg-card border-border-subtle shrink-0"
          onClick={handleSortOrderToggle}
          title={`Sort order: ${sortOrder === "asc" ? "Ascending" : "Descending"}`}
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />
        </Button>
      </div>

      <div className="bg-card border border-border-subtle rounded-lg p-0.5 flex items-center gap-0.5 w-full sm:w-auto">
        <Button
          variant={viewMode === "table" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => setViewMode("table")}
          className="h-7 px-2 text-xs gap-1 flex-1 sm:flex-none"
        >
          <List className="h-3 w-3" />
          Table
        </Button>
        <Button
          variant={viewMode === "grid" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => setViewMode("grid")}
          className="h-7 px-2 text-xs gap-1 flex-1 sm:flex-none"
        >
          <LayoutGrid className="h-3 w-3" />
          Grid
        </Button>
      </div>
    </>
  );

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 sm:gap-2.5">
      <PageHeader
        title="Student Directory"
        description="Search, filter, and manage enrolled students across all active class sections"
      >
        <Button size="sm" className="w-full sm:w-auto h-8 text-xs" onClick={() => openModal("student.upsert", {})}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add Student
        </Button>
      </PageHeader>

      {/* Top Metrics Cards - Hidden on Mobile */}
      <div className="hidden sm:grid lg:grid-cols-4 gap-1.5 sm:gap-2 shrink-0">
        <Card className="p-2 sm:p-2.5 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Students
            </span>
            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-primary-subtle flex items-center justify-center text-primary shrink-0">
              <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </div>
          </div>
          <div className="text-sm sm:text-base font-bold text-foreground mt-0.5">
            {isLoading ? (
              <Skeleton className="h-5 w-12 my-0.5" />
            ) : (
              totalStudents
            )}
          </div>
        </Card>

        <Card className="p-2 sm:p-2.5 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Classes
            </span>
            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-info-subtle flex items-center justify-center text-info-subtle-foreground shrink-0">
              <Layers className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </div>
          </div>
          <div className="text-sm sm:text-base font-bold text-foreground mt-0.5">
            {isLoading ? (
              <Skeleton className="h-5 w-8 my-0.5" />
            ) : (
              classes.length
            )}
          </div>
        </Card>

        <Card className="p-2 sm:p-2.5 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Filtered Result
            </span>
            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-success-subtle flex items-center justify-center text-success-subtle-foreground shrink-0">
              <Filter className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </div>
          </div>
          <div className="text-sm sm:text-base font-bold text-foreground mt-0.5">
            {isLoading ? (
              <Skeleton className="h-5 w-10 my-0.5" />
            ) : (
              totalStudents
            )}
          </div>
        </Card>

        <Card className="p-2 sm:p-2.5 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Avg Class Size
            </span>
            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-warning-subtle flex items-center justify-center text-warning-subtle-foreground shrink-0">
              <GraduationCap className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </div>
          </div>
          <div className="text-sm sm:text-base font-bold text-foreground mt-0.5">
            {isLoading ? (
              <Skeleton className="h-5 w-8 my-0.5" />
            ) : classes.length > 0 ? (
              Math.round(totalStudents / classes.length)
            ) : (
              0
            )}
          </div>
        </Card>
      </div>

      {/* Filter Toolbar - Compact & Shrink-0 */}
      <div className="bg-surface p-2 sm:p-2.5 rounded-xl border border-border-subtle shrink-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0 lg:min-w-[200px]">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search by name, roll, serial, father, mobile..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-8 h-8 bg-card border-border-subtle text-xs"
            />
            {searchQuery && (
              <button
                onClick={() => handleSearchChange("")}
                className="absolute right-2.5 top-2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Mobile Filter Sheet */}
          <div className="lg:hidden flex items-center gap-2">
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-8 text-xs text-muted-foreground hover:text-foreground px-2"
              >
                Reset
              </Button>
            )}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 px-2 text-xs">
                  <Filter className="w-3.5 h-3.5 mr-1" />
                  Filters
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh] overflow-y-auto">
                <SheetHeader className="mb-4">
                  <SheetTitle className="text-left">Filters & View</SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-3">
                  {filterControls}
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Desktop Inline Filters */}
          <div className="hidden lg:flex items-center gap-2">
            {filterControls}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-8 text-xs text-muted-foreground hover:text-foreground px-2"
              >
                Reset
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Student Listing */}
      {isLoading ? (
        viewMode === "table" ? (
          <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs border-border-subtle bg-card">
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto">
              <Table>
                <TableHeader className="bg-surface/95 backdrop-blur-xs sticky top-0 z-10">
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
                  {Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-center">
                        <Skeleton className="h-7 w-7 rounded-lg mx-auto" />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
                          <div className="space-y-1 flex-1">
                            <Skeleton className="h-3.5 w-28" />
                            <Skeleton className="h-2.5 w-16" />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-14 rounded-full" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-3.5 w-20" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-3.5 w-24" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-10 rounded-full" />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Skeleton className="h-7 w-7 rounded-md" />
                          <Skeleton className="h-7 w-7 rounded-md" />
                          <Skeleton className="h-7 w-7 rounded-md" />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        ) : (
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Card key={i} className="border-border-subtle bg-card p-3.5 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <Skeleton className="h-10 w-10 rounded-xl shrink-0" />
                      <div className="space-y-1.5 flex-1">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </div>
                    <div className="space-y-2 pt-2 border-t border-border-subtle">
                      <Skeleton className="h-3 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        )
      ) : totalStudents === 0 && !hasActiveFilters ? (
        <Card className="flex-1 min-h-0 border-dashed border-2 flex items-center justify-center p-8 text-center bg-card">
          <div className="max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 bg-primary-subtle text-primary rounded-2xl flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-foreground">No Students Registered Yet</h2>
            <p className="text-xs text-muted-foreground">
              {error?.message ||
                "Get started by adding your institution's first student to the system."}
            </p>
            <div className="pt-2">
              <Button size="sm" onClick={() => openModal("student.upsert", {})}>
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Register First Student
              </Button>
            </div>
          </div>
        </Card>
      ) : students.length === 0 ? (
        <Card className="flex-1 min-h-0 border-dashed flex items-center justify-center p-8 text-center bg-card">
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">No matching students found</p>
            <p className="text-xs text-muted-foreground">
              Try adjusting your search criteria or clearing filters.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              className="mt-2 text-xs"
            >
              Clear all filters
            </Button>
          </div>
        </Card>
      ) : viewMode === "table" ? (
        /* ================= TABLE VIEW ================= */
        <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs border-border-subtle bg-card">
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto">
            <Table>
              <TableHeader className="bg-surface/95 backdrop-blur-xs sticky top-0 z-10">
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
                {students.map((student) => (
                  <TableRow
                    key={student._id}
                    className="hover:bg-surface/50 cursor-pointer transition-colors group"
                    onClick={() => router.push(`/school/students/${student._id}`)}
                  >
                    {/* Roll No */}
                    <TableCell className="text-center font-mono font-bold text-xs text-foreground">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-surface border border-border-subtle">
                        {student.rollnumber}
                      </span>
                    </TableCell>

                    {/* Student Info */}
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-8 w-8 border border-border-subtle rounded-lg shrink-0">
                          <AvatarImage
                            src={student.image_url}
                            alt={student.name}
                            className="object-cover"
                          />
                          <AvatarFallback className="text-[10px] font-bold bg-primary text-primary-foreground rounded-lg">
                            {student.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .slice(0, 2)
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-bold text-xs sm:text-sm text-foreground truncate group-hover:text-primary transition-colors">
                            {student.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            Serial: {student.serialNumber}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    {/* Class */}
                    <TableCell>
                      <Badge
                        variant={student.isEnrolledInCurrentSession ? "secondary" : "outline"}
                        className={`text-[11px] font-semibold ${!student.isEnrolledInCurrentSession ? "text-muted-foreground border-dashed" : ""}`}
                      >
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
                          className="text-[10px] font-semibold gap-1 text-foreground"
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
                          className="h-7 w-7 text-muted-foreground hover:text-primary hover:bg-primary-subtle rounded-md"
                          title="View Profile"
                          asChild
                        >
                          <Link href={`/school/students/${student._id}`}>
                            <Eye className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-surface rounded-md"
                          title="Edit Student"
                          onClick={() =>
                            openModal("student.upsert", {
                              student: {
                                _id: student._id,
                                name: student.name,
                                fatherName: student.fatherName,
                                motherName: student.motherName,
                                address: student.address,
                                mobileNumber: student.mobileNumber,
                                adhaarNumber: student.adhaarNumber,
                                serialNumber: student.serialNumber,
                                rollnumber: Number(student.rollnumber) || 0,
                                bloodGroup: student.bloodGroup,
                                dob: new Date(student.dob),
                                image_url: student.image_url,
                                image_public_id: student.image_public_id,
                                class_id: student.class_id,
                              },
                            })
                          }
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-surface rounded-md"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel>Lifecycle Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            
                            {student.isEnrolledInCurrentSession && (
                              <DropdownMenuItem
                                onClick={() => {
                                  if (window.confirm(`Unenroll ${student.name} from their current class? They will remain in the school.`)) {
                                    unenrollStudentMutation.mutate(student._id);
                                  }
                                }}
                              >
                                <MinusCircle className="h-4 w-4 mr-2 text-muted-foreground" />
                                Unenroll from Session
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuItem
                              onClick={() => {
                                setStatusModalStudent({ id: student._id, name: student.name });
                              }}
                            >
                              <Archive className="h-4 w-4 mr-2 text-muted-foreground" />
                              Update Academic Status
                            </DropdownMenuItem>

                            <DropdownMenuSeparator />
                            
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive focus:bg-destructive-subtle"
                              onClick={() => {
                                if (window.confirm(`WARNING: Hard deleting ${student.name} will wipe all data. Only do this for data entry mistakes. Proceed?`)) {
                                  deleteStudentMutation.mutate(student._id);
                                }
                              }}
                              disabled={deleteStudentMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Hard Delete (Mistakes Only)
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[10, 25, 50, 100]}
            totalItems={totalStudents}
            itemName="students"
            className="shrink-0"
          />
        </Card>
      ) : (
        /* ================= GRID VIEW ================= */
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
              {students.map((student) => (
                <Card
                  key={student._id}
                  className="hover:border-primary/50 transition-all hover:shadow-xs cursor-pointer border-border-subtle bg-card group"
                  onClick={() => router.push(`/school/students/${student._id}`)}
                >
                  <CardHeader className="p-3 pb-2">
                    <div className="flex items-start gap-2.5">
                      <Avatar className="h-10 w-10 border border-border-subtle rounded-lg shrink-0">
                        <AvatarImage
                          src={student.image_url}
                          alt={student.name}
                          className="object-cover"
                        />
                        <AvatarFallback className="text-[10px] bg-primary text-primary-foreground font-bold rounded-lg">
                          {student.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-bold truncate group-hover:text-primary transition-colors">
                          {student.name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <Badge
                            variant={student.isEnrolledInCurrentSession ? "secondary" : "outline"}
                            className={`text-[9px] px-1.5 py-0 font-medium ${!student.isEnrolledInCurrentSession ? "text-muted-foreground border-dashed" : ""}`}
                          >
                            {student.class_name}
                          </Badge>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            #{student.rollnumber}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            openModal("student.upsert", {
                              student: {
                                _id: student._id,
                                name: student.name,
                                fatherName: student.fatherName,
                                motherName: student.motherName,
                                address: student.address,
                                mobileNumber: student.mobileNumber,
                                adhaarNumber: student.adhaarNumber,
                                serialNumber: student.serialNumber,
                                rollnumber: Number(student.rollnumber) || 0,
                                bloodGroup: student.bloodGroup,
                                dob: new Date(student.dob),
                                image_url: student.image_url,
                                image_public_id: student.image_public_id,
                                class_id: student.class_id,
                              },
                            });
                          }}
                          className="h-6 w-6 text-muted-foreground hover:text-foreground"
                          title="Edit Student"
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-muted-foreground hover:text-foreground"
                            >
                              <MoreVertical className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuLabel>Lifecycle Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            
                            {student.isEnrolledInCurrentSession && (
                              <DropdownMenuItem
                                onClick={() => {
                                  if (window.confirm(`Unenroll ${student.name} from their current class? They will remain in the school.`)) {
                                    unenrollStudentMutation.mutate(student._id);
                                  }
                                }}
                              >
                                <MinusCircle className="h-4 w-4 mr-2 text-muted-foreground" />
                                Unenroll from Session
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuItem
                              onClick={() => {
                                setStatusModalStudent({ id: student._id, name: student.name });
                              }}
                            >
                              <Archive className="h-4 w-4 mr-2 text-muted-foreground" />
                              Update Academic Status
                            </DropdownMenuItem>

                            <DropdownMenuSeparator />
                            
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive focus:bg-destructive-subtle"
                              onClick={() => {
                                if (window.confirm(`WARNING: Hard deleting ${student.name} will wipe all data. Only do this for data entry mistakes. Proceed?`)) {
                                  deleteStudentMutation.mutate(student._id);
                                }
                              }}
                              disabled={deleteStudentMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Hard Delete (Mistakes Only)
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-3 pt-0 text-[11px] text-muted-foreground space-y-1 border-t border-border-subtle/50 pt-2">
                    <div className="flex justify-between items-center text-[10px]">
                      <span>Father:</span>
                      <span className="font-medium text-foreground truncate max-w-[120px]">
                        {student.fatherName || "—"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[10px]">
                      <span>Contact:</span>
                      <span className="font-mono text-foreground">
                        {student.mobileNumber ? `+91 ${student.mobileNumber}` : "—"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[10px]">
                      <span>Blood Group:</span>
                      <span className="font-semibold text-foreground">
                        {student.bloodGroup || "—"}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <Card className="border-border-subtle overflow-hidden shrink-0 mt-2">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[10, 25, 50, 100]}
              totalItems={totalStudents}
              itemName="students"
              className="shrink-0"
            />
          </Card>
        </div>
      )}

      {/* Status Update Modal */}
      <Dialog
        open={!!statusModalStudent}
        onOpenChange={(open) => {
          if (!open) setStatusModalStudent(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Academic Status</DialogTitle>
            <DialogDescription>
              Archive {statusModalStudent?.name} to preserve their historical data.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const status = formData.get("status") as "passed_out" | "left_school";
              const reason = formData.get("reason") as string;
              
              if (statusModalStudent) {
                updateStatusMutation.mutate({
                  id: statusModalStudent.id,
                  status,
                  reason,
                });
                setStatusModalStudent(null);
              }
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label>New Status</Label>
              <Select name="status" defaultValue="left_school">
                <SelectTrigger>
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="left_school">Left School / TC Issued</SelectItem>
                  <SelectItem value="passed_out">Passed Out / Graduated</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Reason / Notes</Label>
              <Input name="reason" placeholder="e.g. Transferred to another city" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setStatusModalStudent(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateStatusMutation.isPending}>
                Update Status
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
