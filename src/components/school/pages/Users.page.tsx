"use client";

import React, { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common/page-header";
import {
  UserCog,
  Plus,
  Search,
  Users,
  GraduationCap,
  ShieldCheck,
  Calculator,
  Edit2,
  MoreVertical,
  LayoutGrid,
  List,
  X,
  Phone,
  CheckCircle2,
  XCircle,
  Clock,
  Filter,
} from "lucide-react";
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useModal } from "@/stores/modal.store";
import { useUsers, useUpdateUser, User } from "@/features/users";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { format } from "date-fns";

const USER_FILTER_DEFAULTS = {
  search: "",
  role: "all",
  status: "all",
  view: "grid",
};

export default function UsersPage() {
  const { data: users = [], isLoading } = useUsers();
  const updateUser = useUpdateUser();
  const { openModal } = useModal();
  const { filters, setFilter } = useUrlFilters(USER_FILTER_DEFAULTS);
  const searchQuery = filters.search;
  const roleFilter = filters.role || "all";
  const statusFilter = filters.status || "all";
  const viewMode = (filters.view === "table" ? "table" : "grid") as "grid" | "table";
  const setSearchQuery = (val: string) => setFilter("search", val);
  const setRoleFilter = (val: string) => setFilter("role", val);
  const setStatusFilter = (val: string) => setFilter("status", val);
  const setViewMode = (val: "grid" | "table") => setFilter("view", val);

  // Metrics
  const totalStaff = users.length;
  const totalAdmins = useMemo(
    () => users.filter((u: User) => u.role === "admin" && u.isActive).length,
    [users]
  );
  const totalTeachers = useMemo(
    () => users.filter((u: User) => u.role === "teacher" && u.isActive).length,
    [users]
  );
  const totalAccountants = useMemo(
    () => users.filter((u: User) => u.role === "accountant" && u.isActive).length,
    [users]
  );

  // Filtered users
  const filteredUsers = useMemo(() => {
    return users.filter((u: User) => {
      const matchesSearch =
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.mobileNumber.toString().includes(searchQuery.trim());
      const matchesRole = roleFilter === "all" || u.role === roleFilter;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? u.isActive : !u.isActive);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  const toggleUserStatus = (user: User) => {
    updateUser.mutate({
      id: user._id,
      input: { isActive: !user.isActive },
    });
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "admin":
        return (
          <Badge
            variant="default"
            className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200/50 dark:border-purple-800/50 hover:bg-purple-500/20 text-[10px] font-medium gap-1 px-2 py-0.5"
          >
            <ShieldCheck className="w-3 h-3" />
            Admin
          </Badge>
        );
      case "teacher":
        return (
          <Badge
            variant="default"
            className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200/50 dark:border-blue-800/50 hover:bg-blue-500/20 text-[10px] font-medium gap-1 px-2 py-0.5"
          >
            <GraduationCap className="w-3 h-3" />
            Teacher
          </Badge>
        );
      case "accountant":
        return (
          <Badge
            variant="default"
            className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200/50 dark:border-emerald-800/50 hover:bg-emerald-500/20 text-[10px] font-medium gap-1 px-2 py-0.5"
          >
            <Calculator className="w-3 h-3" />
            Accountant
          </Badge>
        );
      default:
        return <Badge variant="outline">{role}</Badge>;
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @2xl/main:gap-2.5">
      <PageHeader
        title="Staff Management"
        description="Manage staff accounts, assign roles, and configure system access permissions"
      >
        <Button
          size="sm"
          className="w-full @2xl/main:w-auto h-8 text-xs"
          onClick={() => openModal("user.upsert", {})}
        >
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add Staff Member
        </Button>
      </PageHeader>

      {/* Top Metrics Cards - Hidden on Narrow Containers */}
      <div className="hidden @md/main:grid @md/main:grid-cols-2 @4xl/main:grid-cols-4 gap-2 @2xl/main:gap-2.5 shrink-0">
        <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1.5 rounded-lg bg-primary-subtle text-primary shrink-0">
                <Users className="w-3.5 h-3.5" />
              </div>
              <p className="text-[10px] @2xl/main:text-xs font-medium text-muted-foreground truncate">
                Total Staff
              </p>
            </div>
            <div className="text-sm @2xl/main:text-base font-bold text-foreground shrink-0">
              {isLoading ? <Skeleton className="h-5 w-8 my-0.5" /> : totalStaff}
            </div>
          </div>
        </Card>

        <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
                <GraduationCap className="w-3.5 h-3.5" />
              </div>
              <p className="text-[10px] @2xl/main:text-xs font-medium text-muted-foreground truncate">
                Active Teachers
              </p>
            </div>
            <div className="text-sm @2xl/main:text-base font-bold text-foreground shrink-0">
              {isLoading ? <Skeleton className="h-5 w-8 my-0.5" /> : totalTeachers}
            </div>
          </div>
        </Card>

        <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
              <p className="text-[10px] @2xl/main:text-xs font-medium text-muted-foreground truncate">
                Administrators
              </p>
            </div>
            <div className="text-sm @2xl/main:text-base font-bold text-foreground shrink-0">
              {isLoading ? <Skeleton className="h-5 w-8 my-0.5" /> : totalAdmins}
            </div>
          </div>
        </Card>

        <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                <Calculator className="w-3.5 h-3.5" />
              </div>
              <p className="text-[10px] @2xl/main:text-xs font-medium text-muted-foreground truncate">
                Accountants
              </p>
            </div>
            <div className="text-sm @2xl/main:text-base font-bold text-foreground shrink-0">
              {isLoading ? <Skeleton className="h-5 w-8 my-0.5" /> : totalAccountants}
            </div>
          </div>
        </Card>
      </div>

      {/* Filter and View Bar */}
      <div className="flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-2 bg-surface p-2 @2xl/main:p-2.5 rounded-xl border border-border-subtle shrink-0">
        <div className="flex flex-1 flex-col @2xl/main:flex-row items-stretch @2xl/main:items-center gap-2 min-w-0">
          <div className="relative flex-1 min-w-0 @2xl/main:max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search by name or mobile ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 bg-card border-border-subtle text-xs w-full"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Narrow Container Filter Sheet */}
          <div className="@2xl/main:hidden flex items-center justify-end">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 px-2 text-xs">
                  <Filter className="w-3.5 h-3.5 mr-1" />
                  Filters & View
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-2xl">
                <SheetHeader className="mb-4">
                  <SheetTitle className="text-left">Filters & View</SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-3">
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="h-8 text-xs bg-card border border-border-subtle rounded-lg px-2.5 text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary w-full"
                  >
                    <option value="all">All Roles</option>
                    <option value="admin">Admins</option>
                    <option value="teacher">Teachers</option>
                    <option value="accountant">Accountants</option>
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-8 text-xs bg-card border border-border-subtle rounded-lg px-2.5 text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary w-full"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active Only</option>
                    <option value="inactive">Inactive Only</option>
                  </select>

                  <div className="bg-card border border-border-subtle rounded-lg p-0.5 flex items-center gap-0.5 shadow-2xs">
                    <Button
                      variant={viewMode === "grid" ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("grid")}
                      className="h-8 px-2 text-xs gap-1 flex-1"
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      Grid
                    </Button>
                    <Button
                      variant={viewMode === "table" ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("table")}
                      className="h-8 px-2 text-xs gap-1 flex-1"
                    >
                      <List className="h-3.5 w-3.5" />
                      Table
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
          
          {/* Wide Container Inline Filters */}
          <div className="hidden @2xl/main:flex items-center gap-2 shrink-0">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-8 text-xs bg-card border border-border-subtle rounded-lg px-2.5 text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary shrink-0"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admins</option>
              <option value="teacher">Teachers</option>
              <option value="accountant">Accountants</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 text-xs bg-card border border-border-subtle rounded-lg px-2.5 text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary shrink-0"
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>
        </div>

        <div className="hidden @2xl/main:flex items-center gap-2 shrink-0">
          <div className="bg-card border border-border-subtle rounded-lg p-0.5 flex items-center gap-0.5 shadow-2xs">
            <Button
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("grid")}
              className="h-7 px-2 text-xs gap-1"
            >
              <LayoutGrid className="h-3 w-3" />
              Grid
            </Button>
            <Button
              variant={viewMode === "table" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("table")}
              className="h-7 px-2 text-xs gap-1"
            >
              <List className="h-3 w-3" />
              Table
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        viewMode === "grid" ? (
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto pr-1">
              <div className="grid grid-cols-1 @2xl/main:grid-cols-2 @4xl/main:grid-cols-3 gap-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Card key={i} className="border-border-subtle bg-card p-4 space-y-3">
                    <div className="flex items-center gap-2.5">
                      <Skeleton className="w-9 h-9 rounded-full shrink-0" />
                      <div className="space-y-1 flex-1">
                        <Skeleton className="h-4 w-28" />
                        <Skeleton className="h-3 w-20" />
                      </div>
                    </div>
                    <div className="p-2.5 bg-surface rounded-lg space-y-1.5">
                      <Skeleton className="h-3 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs border-border-subtle bg-card">
            <div
              className="flex-1 min-h-0 overflow-y-auto overflow-x-auto focus:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
              tabIndex={0}
              role="region"
              aria-label="Staff loading table"
            >
              <Table>
                <TableHeader className="bg-surface/95 backdrop-blur-xs sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="w-[220px] min-w-[180px]">Staff Member</TableHead>
                    <TableHead className="min-w-[110px]">Role</TableHead>
                    <TableHead className="min-w-[130px]">Mobile ID</TableHead>
                    <TableHead className="min-w-[100px]">Status</TableHead>
                    <TableHead className="text-right min-w-[80px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20 rounded-md" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-7 w-8 ml-auto rounded-md" /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        )
      ) : filteredUsers.length === 0 ? (
        <Card className="flex-1 min-h-0 border-dashed border-2 flex items-center justify-center p-8 text-center bg-card">
          <CardContent className="flex flex-col items-center text-muted-foreground text-center p-0">
            <div className="w-12 h-12 rounded-full bg-primary-subtle text-primary flex items-center justify-center mb-3">
              <UserCog className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-foreground mb-1">
              {searchQuery || roleFilter !== "all" || statusFilter !== "all"
                ? "No matching staff members found"
                : "No staff members registered yet"}
            </p>
            <p className="text-xs text-muted-foreground max-w-sm mb-4">
              {searchQuery || roleFilter !== "all" || statusFilter !== "all"
                ? "Try adjusting your search query or filters to find the staff member."
                : "Add teachers, administrators, or accountants to grant them access to the school portal."}
            </p>
            {searchQuery || roleFilter !== "all" || statusFilter !== "all" ? (
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => {
                  setSearchQuery("");
                  setRoleFilter("all");
                  setStatusFilter("all");
                }}
              >
                Clear Filters
              </Button>
            ) : (
              <Button
                size="sm"
                className="h-8 text-xs"
                onClick={() => openModal("user.upsert", {})}
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Add First Staff Member
              </Button>
            )}
          </CardContent>
        </Card>
      ) : viewMode === "grid" ? (
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 @2xl/main:grid-cols-2 @4xl/main:grid-cols-3 gap-3 pb-2">
              {filteredUsers.map((user: User) => {
                const initials = user.name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase();

                return (
                  <Card
                    key={user._id}
                    className="border-border-subtle bg-card hover:border-border hover:shadow-xs transition-all flex flex-col justify-between overflow-hidden"
                  >
                    <div className="p-3.5 @2xl/main:p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0 border border-primary/20">
                            {initials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-semibold text-sm text-foreground truncate">
                              {user.name}
                            </h3>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {getRoleBadge(user.role)}
                            </div>
                          </div>
                        </div>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-foreground shrink-0"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40 text-xs">
                            <DropdownMenuItem
                              onClick={() => openModal("user.upsert", { user })}
                              className="cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                              Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => toggleUserStatus(user)}
                              className={`cursor-pointer ${
                                user.isActive ? "text-destructive" : "text-emerald-600"
                              }`}
                            >
                              {user.isActive ? (
                                <>
                                  <XCircle className="w-3.5 h-3.5 mr-2" />
                                  Deactivate
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 mr-2" />
                                  Activate
                                </>
                              )}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      <div className="p-2.5 rounded-lg bg-surface border border-border-subtle/60 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span className="flex items-center gap-1.5 text-[11px]">
                            <Phone className="w-3 h-3 text-muted-foreground/70" />
                            Mobile Login ID
                          </span>
                          <span className="font-mono font-medium text-foreground text-[11px]">
                            {user.mobileNumber}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-muted-foreground">
                          <span className="flex items-center gap-1.5 text-[11px]">
                            <Clock className="w-3 h-3 text-muted-foreground/70" />
                            Account Status
                          </span>
                          <span className="flex items-center gap-1 font-medium text-[11px]">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                user.isActive ? "bg-emerald-500" : "bg-muted-foreground"
                              }`}
                            />
                            <span className={user.isActive ? "text-foreground" : "text-muted-foreground"}>
                              {user.isActive ? "Active" : "Inactive"}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="px-3.5 py-2 border-t border-border-subtle bg-surface/30 flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>
                        Created {user.createdAt ? format(new Date(user.createdAt), "dd MMM yyyy") : "Recently"}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-[10px] text-primary hover:text-primary hover:bg-primary-subtle"
                        onClick={() => openModal("user.upsert", { user })}
                      >
                        <Edit2 className="w-2.5 h-2.5 mr-1" />
                        Edit
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs border-border-subtle bg-card">
          <div
            className="flex-1 min-h-0 overflow-y-auto overflow-x-auto focus:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
            tabIndex={0}
            role="region"
            aria-label="Staff members table"
          >
            <Table>
              <TableHeader className="bg-surface/95 backdrop-blur-xs sticky top-0 z-10">
                <TableRow>
                  <TableHead className="min-w-[200px]">Staff Member</TableHead>
                  <TableHead className="min-w-[120px]">Role</TableHead>
                  <TableHead className="min-w-[140px]">Mobile ID (Login)</TableHead>
                  <TableHead className="min-w-[100px]">Status</TableHead>
                  <TableHead className="min-w-[120px]">Added On</TableHead>
                  <TableHead className="text-right min-w-[80px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user: User) => {
                  const initials = user.name
                    .split(" ")
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase();

                  return (
                    <TableRow key={user._id} className="hover:bg-surface/50">
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-primary/10 text-primary font-bold text-[10px] flex items-center justify-center shrink-0 border border-primary/20">
                            {initials}
                          </div>
                          <span className="font-semibold text-xs text-foreground truncate">
                            {user.name}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{getRoleBadge(user.role)}</TableCell>
                      <TableCell>
                        <span className="font-mono text-xs text-foreground">
                          {user.mobileNumber}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-medium gap-1 px-2 py-0.5 ${
                            user.isActive
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200/50"
                              : "bg-muted text-muted-foreground border-border"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              user.isActive ? "bg-emerald-500" : "bg-muted-foreground"
                            }`}
                          />
                          {user.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {user.createdAt
                          ? format(new Date(user.createdAt), "dd MMM yyyy")
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-foreground"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40 text-xs">
                            <DropdownMenuItem
                              onClick={() => openModal("user.upsert", { user })}
                              className="cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5 mr-2 text-muted-foreground" />
                              Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => toggleUserStatus(user)}
                              className={`cursor-pointer ${
                                user.isActive ? "text-destructive" : "text-emerald-600"
                              }`}
                            >
                              {user.isActive ? (
                                <>
                                  <XCircle className="w-3.5 h-3.5 mr-2" />
                                  Deactivate
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 mr-2" />
                                  Activate
                                </>
                              )}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  );
}
