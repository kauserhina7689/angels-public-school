"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common/page-header";
import {
  Calendar,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit,
  GraduationCap,
  Sparkles,
  Layers,
  ArrowRight,
  ArrowRightLeft,
  AlertCircle,
  Check,
  Plus,
  Search,
  X,
  LayoutGrid,
  List,
  Loader2,
  TrendingUp,
  Hourglass,
  BookOpen,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useModal } from "@/stores/modal.store";
import { useSessionStore, SessionSummary } from "@/stores/session.store";
import { useSessions, useSetCurrentSession } from "@/features/session";
import { useUrlFilters } from "@/hooks/use-url-filters";

type FilterTab = "all" | "active" | "upcoming" | "completed";

const SESSION_FILTER_DEFAULTS = {
  search: "",
  tab: "all",
  view: "grid",
};

export default function SessionsPage() {
  const { data: sessions = [], isLoading, isError, error, refetch } = useSessions();
  const currentSessionId = useSessionStore((s) => s.sessionId);
  const setCurrentSession = useSetCurrentSession();
  const { openModal } = useModal();
  const searchParams = useSearchParams();
  const errMessage = searchParams.get("message");
  const { filters, setFilter } = useUrlFilters(SESSION_FILTER_DEFAULTS);

  const searchQuery = filters.search;
  const activeTab = (["all", "active", "upcoming", "completed"].includes(filters.tab)
    ? filters.tab
    : "all") as FilterTab;
  const viewMode = (filters.view === "table" ? "table" : "grid") as "grid" | "table";
  const setSearchQuery = (val: string) => setFilter("search", val);
  const setActiveTab = (val: FilterTab) => setFilter("tab", val);
  const setViewMode = (val: "grid" | "table") => setFilter("view", val);
  const [pendingSessionId, setPendingSessionId] = useState<string | null>(null);

  useEffect(() => {
    if (errMessage) toast.error(errMessage);
  }, [errMessage]);

  const now = useMemo(() => new Date().getTime(), []);

  // Identify active session
  const activeSessionObj = useMemo(() => {
    return sessions.find((s) => s._id === currentSessionId) || sessions.at(-1);
  }, [sessions, currentSessionId]);

  // Handle active session switch
  const handleSetActive = (id: string) => {
    if (id === currentSessionId || setCurrentSession.isPending) return;
    setPendingSessionId(id);
    setCurrentSession.mutate(id, {
      onSettled: () => {
        setPendingSessionId(null);
      },
    });
  };

  // KPI Calculations
  const activeStart = activeSessionObj ? new Date(activeSessionObj.startDate).getTime() : now;
  const activeEnd = activeSessionObj ? new Date(activeSessionObj.endDate).getTime() : now;
  const activeTotalSpan = activeEnd - activeStart;
  const activeElapsedSpan = now - activeStart;
  const activeProgress =
    activeTotalSpan > 0
      ? Math.min(100, Math.max(0, Math.round((activeElapsedSpan / activeTotalSpan) * 100)))
      : 0;

  const activeDaysRemaining = Math.max(0, Math.ceil((activeEnd - now) / (1000 * 60 * 60 * 24)));
  const activeDaysElapsed = Math.max(0, Math.floor((now - activeStart) / (1000 * 60 * 60 * 24)));

  // Next Upcoming Session
  const upcomingSessions = useMemo(() => {
    return sessions
      .filter((s) => new Date(s.startDate).getTime() > now)
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  }, [sessions, now]);

  const nextUpcomingSession = upcomingSessions[0];
  const daysUntilUpcoming = nextUpcomingSession
    ? Math.max(0, Math.ceil((new Date(nextUpcomingSession.startDate).getTime() - now) / (1000 * 60 * 60 * 24)))
    : null;

  // Completed sessions count
  const completedSessionsCount = useMemo(() => {
    return sessions.filter((s) => new Date(s.endDate).getTime() < now).length;
  }, [sessions, now]);

  // Filtered Sessions
  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      const start = new Date(session.startDate).getTime();
      const end = new Date(session.endDate).getTime();
      const isCurrent = session._id === activeSessionObj?._id;
      const isUpcoming = now < start;
      const isCompleted = now > end;

      // Status filter
      if (activeTab === "active" && !isCurrent) return false;
      if (activeTab === "upcoming" && !isUpcoming) return false;
      if (activeTab === "completed" && !isCompleted) return false;

      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = session.name.toLowerCase().includes(query);
        const matchesStart = new Date(session.startDate)
          .toLocaleDateString("en-US", { month: "short", year: "numeric" })
          .toLowerCase()
          .includes(query);
        const matchesEnd = new Date(session.endDate)
          .toLocaleDateString("en-US", { month: "short", year: "numeric" })
          .toLowerCase()
          .includes(query);
        if (!matchesName && !matchesStart && !matchesEnd) return false;
      }

      return true;
    });
  }, [sessions, activeSessionObj, activeTab, searchQuery, now]);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @2xl/main:gap-2.5">
      {/* Page Header */}
      <PageHeader
        title="Academic Sessions"
        description="Configure academic years, term timelines, and manage active session"
      >
        <div className="flex items-center gap-2 flex-wrap @2xl/main:flex-nowrap">
          <Button variant="outline" className="h-8 text-xs shadow-2xs" size="sm" asChild>
            <Link href="/school/rollover">
              <ArrowRightLeft className="w-3.5 h-3.5 mr-1.5" />
              Rollover & Promotion
            </Link>
          </Button>
          <Button
            className="h-8 text-xs shadow-2xs"
            size="sm"
            onClick={() => openModal("session.upsert", {})}
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add New Session
          </Button>
        </div>
      </PageHeader>

      {/* Summary KPI Cards - 4 Column Deck */}
      <div className="grid grid-cols-1 @md/main:grid-cols-2 @4xl/main:grid-cols-4 gap-2 @2xl/main:gap-2.5 shrink-0">
        {/* KPI 1: Total Sessions */}
        <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] @2xl/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Sessions
            </span>
            <div className="w-6 h-6 rounded-lg bg-primary-subtle flex items-center justify-center text-primary shrink-0 border border-primary/10">
              <Layers className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-1">
            <div className="text-base @2xl/main:text-lg font-bold text-foreground">
              {isLoading ? <Skeleton className="h-6 w-10 my-0.5" /> : sessions.length}
            </div>
            <p className="text-[10px] text-muted-foreground truncate mt-0.5">
              {isLoading ? <Skeleton className="h-3 w-20" /> : "Recorded academic years"}
            </p>
          </div>
        </Card>

        {/* KPI 2: Active Session */}
        <Card className="p-2.5 @2xl/main:p-3 bg-card border-primary/20 shadow-2xs ring-1 ring-primary/10 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] @2xl/main:text-[11px] font-semibold text-primary uppercase tracking-wider truncate">
              Active Session
            </span>
            <div className="w-6 h-6 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shrink-0 shadow-xs">
              <GraduationCap className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-1">
            <div className="text-base @2xl/main:text-lg font-bold text-foreground truncate">
              {isLoading ? (
                <Skeleton className="h-6 w-20 my-0.5" />
              ) : (
                activeSessionObj?.name || "None Active"
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Badge variant="present" className="text-[9px] px-1.5 py-0 h-4 font-semibold">
                <Sparkles className="w-2.5 h-2.5 mr-0.5" />
                Current Term
              </Badge>
            </div>
          </div>
        </Card>

        {/* KPI 3: Next Upcoming Session */}
        <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] @2xl/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Next Upcoming
            </span>
            <div className="w-6 h-6 rounded-lg bg-info-subtle flex items-center justify-center text-info-subtle-foreground shrink-0 border border-info-border">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-1">
            <div className="text-base @2xl/main:text-lg font-bold text-foreground truncate">
              {isLoading ? (
                <Skeleton className="h-6 w-20 my-0.5" />
              ) : nextUpcomingSession ? (
                nextUpcomingSession.name
              ) : (
                "None Scheduled"
              )}
            </div>
            <p className="text-[10px] text-muted-foreground truncate mt-0.5">
              {isLoading ? (
                <Skeleton className="h-3 w-24" />
              ) : nextUpcomingSession ? (
                `Starts in ${daysUntilUpcoming} day${daysUntilUpcoming === 1 ? "" : "s"}`
              ) : (
                "All planned terms current"
              )}
            </p>
          </div>
        </Card>

        {/* KPI 4: Timeline Progress */}
        <Card className="p-2.5 @2xl/main:p-3 bg-card border-border-subtle shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] @2xl/main:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Year Progress
            </span>
            <div className="w-6 h-6 rounded-lg bg-warning-subtle flex items-center justify-center text-warning-subtle-foreground shrink-0 border border-warning-border">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-foreground">
                {isLoading ? <Skeleton className="h-5 w-12" /> : `${activeProgress}%`}
              </span>
              <span className="text-[10px] font-medium text-muted-foreground truncate">
                {isLoading ? (
                  <Skeleton className="h-3 w-16" />
                ) : (
                  `${activeDaysElapsed}d elapsed • ${activeDaysRemaining}d left`
                )}
              </span>
            </div>
            <div className="w-full bg-surface rounded-full h-1.5 overflow-hidden border border-border-subtle">
              <div
                className="bg-primary h-full rounded-full transition-all duration-500 ease-out"
                style={{ width: `${activeProgress}%` }}
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Filter and View Bar */}
      <div className="bg-surface p-2 @2xl/main:p-2.5 rounded-xl border border-border-subtle shrink-0">
        <div className="flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-2">
          {/* Search Box */}
          <div className="relative flex-1 min-w-0 @2xl/main:max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search sessions (e.g. 2025-26)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-8 h-8 bg-card border-border-subtle text-xs rounded-lg w-full"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-2 text-muted-foreground hover:text-foreground"
                title="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between @2xl/main:justify-end gap-2 flex-wrap">
            {/* Status Filter Tabs */}
            <div className="bg-card border border-border-subtle rounded-lg p-0.5 flex items-center gap-0.5 shadow-2xs overflow-x-auto max-w-full">
              <Button
                variant={activeTab === "all" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setActiveTab("all")}
                className="h-7 px-2 text-[11px] font-medium shrink-0"
              >
                All ({sessions.length})
              </Button>
              <Button
                variant={activeTab === "active" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setActiveTab("active")}
                className="h-7 px-2 text-[11px] font-medium shrink-0"
              >
                Active
              </Button>
              <Button
                variant={activeTab === "upcoming" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setActiveTab("upcoming")}
                className="h-7 px-2 text-[11px] font-medium shrink-0"
              >
                Upcoming ({upcomingSessions.length})
              </Button>
              <Button
                variant={activeTab === "completed" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setActiveTab("completed")}
                className="h-7 px-2 text-[11px] font-medium shrink-0"
              >
                Completed ({completedSessionsCount})
              </Button>
            </div>

            {/* View Mode Toggle */}
            <div className="bg-card border border-border-subtle rounded-lg p-0.5 flex items-center gap-0.5 shadow-2xs shrink-0">
              <Button
                variant={viewMode === "grid" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("grid")}
                className="h-7 px-2 text-xs gap-1"
                title="Grid view"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span className="hidden @4xl/main:inline text-[11px]">Grid</span>
              </Button>
              <Button
                variant={viewMode === "table" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className="h-7 px-2 text-xs gap-1"
                title="Table view"
              >
                <List className="h-3.5 w-3.5" />
                <span className="hidden @4xl/main:inline text-[11px]">Table</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
        {isError ? (
          <Card className="p-6 text-center bg-destructive-subtle border-destructive-border text-destructive-subtle-foreground">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-80" />
            <h2 className="text-sm font-bold">Failed to load academic sessions</h2>
            <p className="text-xs mt-1 mb-4">
              {error?.message || "Please check your network or database connection."}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="text-xs bg-card border-destructive-border hover:bg-surface"
            >
              Retry
            </Button>
          </Card>
        ) : isLoading ? (
          /* Loading Skeletons */
          viewMode === "grid" ? (
            <div className="grid grid-cols-1 @2xl/main:grid-cols-2 @4xl/main:grid-cols-3 gap-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="border-border-subtle bg-card p-4 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
                      <div className="space-y-1">
                        <Skeleton className="h-4 w-28" />
                        <Skeleton className="h-3 w-20" />
                      </div>
                    </div>
                    <Skeleton className="w-7 h-7 rounded-md" />
                  </div>
                  <div className="p-3 bg-surface rounded-xl space-y-2 border border-border-subtle">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-3/4" />
                  </div>
                  <Skeleton className="h-8 w-full rounded-md" />
                </Card>
              ))}
            </div>
          ) : (
            <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-2xs border-border-subtle bg-card">
              <div className="p-4 space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between gap-4 py-2 border-b border-border-subtle last:border-0">
                    <div className="flex items-center gap-3">
                      <Skeleton className="w-8 h-8 rounded-lg" />
                      <div className="space-y-1">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </div>
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-4 w-32 hidden @4xl/main:block" />
                    <Skeleton className="h-7 w-28 rounded-md" />
                  </div>
                ))}
              </div>
            </Card>
          )
        ) : sessions.length === 0 ? (
          /* Empty State: No sessions created yet */
          <Card className="p-8 text-center border-dashed border-2 bg-card">
            <div className="max-w-md mx-auto space-y-3">
              <div className="w-12 h-12 bg-primary-subtle text-primary rounded-2xl flex items-center justify-center mx-auto border border-primary/20">
                <Calendar className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-foreground">No Academic Sessions Yet</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Get started by creating your institution&apos;s first academic year session.
                You can then configure classes, enroll students, and manage academic terms.
              </p>
              <div className="pt-2">
                <Button size="sm" onClick={() => openModal("session.upsert", {})}>
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  Create First Session
                </Button>
              </div>
            </div>
          </Card>
        ) : filteredSessions.length === 0 ? (
          /* Filtered empty state */
          <Card className="p-8 text-center border-dashed bg-card">
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">
                No academic sessions matching your filters
              </p>
              <p className="text-xs text-muted-foreground">
                Try searching for a different year or clear your active status tab filter.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setActiveTab("all");
                }}
                className="mt-2 text-xs"
              >
                Clear Filters
              </Button>
            </div>
          </Card>
        ) : viewMode === "grid" ? (
          /* Grid View Mode */
          <div className="grid grid-cols-1 @2xl/main:grid-cols-2 @4xl/main:grid-cols-3 gap-3 pb-2">
            {filteredSessions.map((session) => (
              <SessionCard
                key={session._id}
                session={session}
                isActive={session._id === activeSessionObj?._id}
                isSwitching={pendingSessionId === session._id}
                canDelete={sessions.length > 1}
                onSetActive={() => handleSetActive(session._id)}
                onEdit={() => openModal("session.upsert", { session })}
                onDelete={() => openModal("session.delete", { session })}
                now={now}
              />
            ))}
          </div>
        ) : (
          /* Table View Mode */
          <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-2xs border-border-subtle bg-card">
            <div
              className="flex-1 min-h-0 overflow-y-auto overflow-x-auto focus:outline-hidden focus-visible:ring-1 focus-visible:ring-primary"
              tabIndex={0}
              role="region"
              aria-label="Academic sessions table"
            >
              <Table>
                <TableHeader className="bg-surface sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="min-w-[150px] text-xs font-semibold">Session Name</TableHead>
                    <TableHead className="min-w-[120px] text-xs font-semibold">Status</TableHead>
                    <TableHead className="min-w-[140px] text-xs font-semibold">Start Date</TableHead>
                    <TableHead className="min-w-[140px] text-xs font-semibold">End Date</TableHead>
                    <TableHead className="min-w-[130px] text-xs font-semibold">Duration</TableHead>
                    <TableHead className="min-w-[140px] text-xs font-semibold">Year Progress</TableHead>
                    <TableHead className="text-right min-w-[160px] text-xs font-semibold">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSessions.map((session) => (
                    <SessionTableRow
                      key={session._id}
                      session={session}
                      isActive={session._id === activeSessionObj?._id}
                      isSwitching={pendingSessionId === session._id}
                      canDelete={sessions.length > 1}
                      onSetActive={() => handleSetActive(session._id)}
                      onEdit={() => openModal("session.upsert", { session })}
                      onDelete={() => openModal("session.delete", { session })}
                      now={now}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

// Session Card Component for Grid View
interface SessionItemProps {
  session: SessionSummary;
  isActive: boolean;
  isSwitching: boolean;
  canDelete: boolean;
  onSetActive: () => void;
  onEdit: () => void;
  onDelete: () => void;
  now: number;
}

function SessionCard({
  session,
  isActive,
  isSwitching,
  canDelete,
  onSetActive,
  onEdit,
  onDelete,
  now,
}: SessionItemProps) {
  const start = new Date(session.startDate).getTime();
  const end = new Date(session.endDate).getTime();
  const isUpcoming = now < start;
  const isCompleted = now > end;
  const isInRange = now >= start && now <= end;

  const durationDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
  const durationMonths = Math.max(1, Math.round(durationDays / 30.4375));

  const totalSpan = end - start;
  const elapsedSpan = now - start;
  const progressPercent =
    totalSpan > 0
      ? Math.min(100, Math.max(0, Math.round((elapsedSpan / totalSpan) * 100)))
      : 0;

  const daysRemaining = Math.max(0, Math.ceil((end - now) / (1000 * 60 * 60 * 24)));
  const daysUntilStart = Math.max(0, Math.ceil((start - now) / (1000 * 60 * 60 * 24)));

  return (
    <Card
      className={`relative flex flex-col justify-between transition-all duration-200 hover:shadow-md ${
        isActive
          ? "border-primary shadow-sm bg-card ring-1 ring-primary/20"
          : "border-border-subtle bg-card"
      }`}
    >
      <div>
        <CardHeader className="pb-3 pt-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-surface text-muted-foreground border border-border-subtle"
                }`}
              >
                <Calendar className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <CardTitle className="text-lg font-bold text-foreground truncate">
                  {session.name}
                </CardTitle>
                <CardDescription className="text-xs truncate">
                  {durationMonths} Months ({durationDays} days)
                </CardDescription>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isActive && (
                <Badge className="bg-primary text-primary-foreground font-semibold px-2.5 py-0.5 shadow-xs text-[10px] flex items-center gap-1 border-0">
                  <Sparkles className="w-3 h-3" />
                  Active Session
                </Badge>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
                title="Edit Session Details"
                onClick={onEdit}
              >
                <Edit className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pb-4">
          {/* Status Badge & Countdown helper */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            {isActive ? (
              <Badge variant="present" className="text-xs">
                <CheckCircle2 className="w-3 h-3 mr-1" />
                Active in System
              </Badge>
            ) : isUpcoming ? (
              <Badge variant="soft-info" className="text-xs">
                <Clock className="w-3 h-3 mr-1" />
                Upcoming
              </Badge>
            ) : isCompleted ? (
              <Badge variant="outline" className="text-xs text-muted-foreground">
                <CheckCircle2 className="w-3 h-3 mr-1 text-muted-foreground" />
                Completed
              </Badge>
            ) : (
              <Badge variant="soft-warning" className="text-xs">
                <Hourglass className="w-3 h-3 mr-1" />
                In Progress
              </Badge>
            )}

            <span className="text-[11px] font-medium text-muted-foreground">
              {isUpcoming
                ? `Starts in ${daysUntilStart}d`
                : isCompleted
                ? "Term concluded"
                : `${daysRemaining}d remaining`}
            </span>
          </div>

          {/* Dates Timeline Box */}
          <div className="bg-surface rounded-xl p-3 border border-border-subtle space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-primary" />
                Term Starts
              </span>
              <span className="font-medium text-foreground">
                {new Date(session.startDate).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-border-subtle/50">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <CalendarCheck className="w-3.5 h-3.5 text-accent-gold" />
                Term Ends
              </span>
              <span className="font-medium text-foreground">
                {new Date(session.endDate).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>

          {/* Progress Bar for Active or In-Range Sessions */}
          {(isActive || isInRange) && (
            <div className="space-y-1 pt-0.5">
              <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                <span>Timeline Progress</span>
                <span className="font-bold text-foreground">{progressPercent}%</span>
              </div>
              <div className="w-full bg-surface rounded-full h-1.5 overflow-hidden border border-border-subtle">
                <div
                  className="bg-primary h-full rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}
        </CardContent>
      </div>

      {/* Card Action Footer */}
      <CardFooter className="pb-4 px-5 flex items-center gap-2 border-t border-border-subtle/50 pt-3">
        {isActive ? (
          <Button
            variant="outline"
            size="sm"
            className="flex-1 text-xs text-success-subtle-foreground bg-success-subtle border-success-border font-medium cursor-default shadow-2xs"
            disabled
          >
            <Check className="w-3.5 h-3.5 mr-1 text-success" />
            Currently Active
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="flex-1 text-xs hover:border-primary hover:text-primary transition-colors shadow-2xs"
            disabled={isSwitching}
            onClick={onSetActive}
          >
            {isSwitching ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                Activating...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 mr-1 text-primary" />
                Set as Active
              </>
            )}
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          className="shrink-0 text-xs px-2.5"
          asChild
        >
          <Link href="/school/classes" title="View classes in this session">
            <BookOpen className="w-3.5 h-3.5 mr-1" />
            <span className="hidden @md/main:inline">Classes</span>
          </Link>
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 h-8 w-8 text-muted-foreground hover:text-foreground"
          asChild
          title="Rollover & Promotion"
        >
          <Link href="/school/rollover">
            <ArrowRight className="w-4 h-4" />
          </Link>
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive-subtle"
          disabled={!canDelete}
          onClick={onDelete}
          title={canDelete ? "Delete Session" : "Cannot delete the only remaining session"}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}

// Session Table Row Component for Table View
function SessionTableRow({
  session,
  isActive,
  isSwitching,
  canDelete,
  onSetActive,
  onEdit,
  onDelete,
  now,
}: SessionItemProps) {
  const start = new Date(session.startDate).getTime();
  const end = new Date(session.endDate).getTime();
  const isUpcoming = now < start;
  const isCompleted = now > end;

  const durationDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
  const durationMonths = Math.max(1, Math.round(durationDays / 30.4375));

  const totalSpan = end - start;
  const elapsedSpan = now - start;
  const progressPercent =
    totalSpan > 0
      ? Math.min(100, Math.max(0, Math.round((elapsedSpan / totalSpan) * 100)))
      : 0;

  return (
    <TableRow className={`hover:bg-surface/50 ${isActive ? "bg-primary-subtle/30" : ""}`}>
      {/* Session Name */}
      <TableCell className="font-bold text-foreground">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
              isActive
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "bg-surface text-muted-foreground border border-border-subtle"
            }`}
          >
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs @2xl/main:text-sm font-bold text-foreground">{session.name}</span>
              {isActive && (
                <Badge className="bg-primary text-primary-foreground text-[9px] px-1.5 py-0 h-4 border-0">
                  Active
                </Badge>
              )}
            </div>
            <span className="text-[10px] text-muted-foreground">Academic Year</span>
          </div>
        </div>
      </TableCell>

      {/* Status */}
      <TableCell>
        {isActive ? (
          <Badge variant="present" className="text-[11px]">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Active Session
          </Badge>
        ) : isUpcoming ? (
          <Badge variant="soft-info" className="text-[11px]">
            <Clock className="w-3 h-3 mr-1" />
            Upcoming
          </Badge>
        ) : isCompleted ? (
          <Badge variant="outline" className="text-[11px] text-muted-foreground">
            <CheckCircle2 className="w-3 h-3 mr-1 text-muted-foreground" />
            Completed
          </Badge>
        ) : (
          <Badge variant="soft-warning" className="text-[11px]">
            <Hourglass className="w-3 h-3 mr-1" />
            In Progress
          </Badge>
        )}
      </TableCell>

      {/* Start Date */}
      <TableCell className="text-xs font-medium text-foreground">
        {new Date(session.startDate).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}
      </TableCell>

      {/* End Date */}
      <TableCell className="text-xs font-medium text-foreground">
        {new Date(session.endDate).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}
      </TableCell>

      {/* Duration */}
      <TableCell className="text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">{durationMonths} mo</span> ({durationDays}d)
      </TableCell>

      {/* Progress */}
      <TableCell>
        {isCompleted ? (
          <Badge variant="outline" className="text-[10px] text-muted-foreground bg-surface">
            100% (Ended)
          </Badge>
        ) : isUpcoming ? (
          <span className="text-xs text-muted-foreground italic">Not started</span>
        ) : (
          <div className="w-28 space-y-1">
            <div className="flex justify-between text-[10px] font-semibold text-foreground">
              <span>{progressPercent}%</span>
            </div>
            <div className="w-full bg-surface rounded-full h-1.5 overflow-hidden border border-border-subtle">
              <div
                className="bg-primary h-full rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </TableCell>

      {/* Actions */}
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1.5">
          {!isActive && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-[11px] px-2 hover:border-primary hover:text-primary shadow-2xs"
              disabled={isSwitching}
              onClick={onSetActive}
            >
              {isSwitching ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <>
                  <Sparkles className="w-3 h-3 mr-1 text-primary" />
                  Activate
                </>
              )}
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={onEdit}
            className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground"
            title="Edit Session"
          >
            <Edit className="w-3.5 h-3.5 mr-1" />
            Edit
          </Button>

          <Button
            variant="outline"
            size="sm"
            asChild
            className="h-7 text-xs px-2"
          >
            <Link href="/school/classes" title="View classes">
              Classes
            </Link>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive-subtle"
            disabled={!canDelete}
            onClick={onDelete}
            title={canDelete ? "Delete Session" : "Cannot delete the only remaining session"}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

