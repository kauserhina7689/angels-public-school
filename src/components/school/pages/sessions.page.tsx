"use client";

import React, { useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useModal } from "@/stores/modal.store";
import { useSessionStore } from "@/stores/session.store";
import { useSessions, useSetCurrentSession } from "@/features/session";

export default function SessionsPage() {
  const { data: sessions = [], isLoading, isError, error } = useSessions();
  const currentSessionId = useSessionStore((s) => s.sessionId);
  const setCurrentSession = useSetCurrentSession();
  const { openModal } = useModal();
  const searchParams = useSearchParams();
  const errMessage = searchParams.get("message");

  useEffect(() => {
    if (errMessage) toast.error(errMessage);
  }, [errMessage]);

  const activeSessionObj =
    sessions.find((s) => s._id === currentSessionId) || sessions.at(-1);

  function handleSetActive(id: string) {
    if (id === currentSessionId) return;
    setCurrentSession.mutate(id);
  }

  const now = new Date().getTime();
  const activeStart = activeSessionObj ? new Date(activeSessionObj.startDate).getTime() : now;
  const activeEnd = activeSessionObj ? new Date(activeSessionObj.endDate).getTime() : now;
  const activeProgress =
    activeEnd > activeStart
      ? Math.min(100, Math.max(0, Math.round(((now - activeStart) / (activeEnd - activeStart)) * 100)))
      : 0;

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 sm:gap-2.5">
      <PageHeader
        title="Academic Sessions"
        description="Configure academic years, term timelines, and manage active session"
      >
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-8 text-xs shadow-2xs" size="sm" asChild>
            <Link href="/school/rollover">
              <ArrowRightLeft className="w-3.5 h-3.5 mr-1.5" />
              Rollover & Promotion
            </Link>
          </Button>
          <Button className="h-8 text-xs shadow-2xs" size="sm" onClick={() => openModal("session.upsert", {})}>
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add New Session
          </Button>
        </div>
      </PageHeader>

      {/* Summary KPI Cards - Small & Space-Efficient */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2 shrink-0">
        <Card className="p-2 sm:p-2.5 bg-card border-border-subtle shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Sessions
            </span>
            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-primary-subtle flex items-center justify-center text-primary shrink-0">
              <Layers className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </div>
          </div>
          <div className="text-sm sm:text-base font-bold text-foreground mt-0.5">
            {isLoading ? <Skeleton className="h-5 w-8 my-0.5" /> : sessions.length}
          </div>
        </Card>

        <Card className="p-2 sm:p-2.5 bg-card border-primary/20 shadow-2xs ring-1 ring-primary/10">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-semibold text-primary uppercase tracking-wider truncate">
              Active Session
            </span>
            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-primary flex items-center justify-center text-primary-foreground shrink-0">
              <GraduationCap className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </div>
          </div>
          <div className="text-sm sm:text-base font-bold text-foreground truncate mt-0.5">
            {isLoading ? <Skeleton className="h-5 w-16 my-0.5" /> : activeSessionObj?.name || "None"}
          </div>
        </Card>

        <Card className="p-2 sm:p-2.5 bg-card border-border-subtle shadow-2xs col-span-2">
          <div className="flex items-center justify-between pb-1">
            <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Year Progress
            </span>
            <span className="text-[11px] font-bold text-primary">
              {isLoading ? <Skeleton className="h-3.5 w-14" /> : `${activeProgress}% Completed`}
            </span>
          </div>
          <div className="space-y-1">
            <div className="w-full bg-surface rounded-full h-1.5 sm:h-2 overflow-hidden border border-border-subtle">
              <div
                className="bg-primary h-full rounded-full transition-all duration-500 ease-out"
                style={{ width: `${activeProgress}%` }}
              />
            </div>
            <div className="flex justify-between text-[9px] sm:text-[10px] text-muted-foreground">
              <span className="truncate">
                Start:{" "}
                {activeSessionObj
                  ? new Date(activeSessionObj.startDate).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "N/A"}
              </span>
              <span className="truncate">
                End:{" "}
                {activeSessionObj
                  ? new Date(activeSessionObj.endDate).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "N/A"}
              </span>
            </div>
          </div>
        </Card>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
        {isError ? (
          <Card className="p-6 text-center bg-destructive-subtle border-destructive-border text-destructive-subtle-foreground">
            <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-80" />
            <h2 className="text-sm font-bold">Failed to load academic sessions</h2>
            <p className="text-xs mt-1">{error?.message || "Please check your network or database connection."}</p>
          </Card>
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="border-border-subtle bg-card p-4 space-y-3">
                <div className="flex items-center gap-2.5">
                  <Skeleton className="w-8 h-8 rounded-lg shrink-0" />
                  <div className="space-y-1 flex-1">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <div className="p-2.5 bg-surface rounded-lg space-y-1.5">
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
                <Skeleton className="h-7 w-full rounded" />
              </Card>
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <Card className="p-8 text-center border-dashed border-2">
            <div className="max-w-md mx-auto space-y-3">
              <div className="w-10 h-10 bg-primary-subtle text-primary rounded-xl flex items-center justify-center mx-auto">
                <Calendar className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-foreground">No Academic Sessions Yet</h2>
              <p className="text-xs text-muted-foreground">
                Get started by creating your institution&apos;s first academic year session.
              </p>
              <div className="pt-2">
                <Button size="sm" onClick={() => openModal("session.upsert", {})}>
                  Create First Session
                </Button>
              </div>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {sessions.map((session) => {
            const isCurrent = session._id === activeSessionObj?._id;
            const start = new Date(session.startDate).getTime();
            const end = new Date(session.endDate).getTime();
            const isUpcoming = now < start;
            const isCompleted = now > end;

            const durationDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
            const durationMonths = Math.round(durationDays / 30);

            return (
              <Card
                key={session._id}
                className={`relative flex flex-col justify-between transition-all duration-200 hover:shadow-md ${
                  isCurrent
                    ? "border-primary shadow-sm bg-card ring-1 ring-primary/20"
                    : "border-border-subtle bg-card"
                }`}
              >
                {isCurrent && (
                  <div className="absolute -top-3 right-4">
                    <Badge className="bg-primary text-primary-foreground font-semibold px-2.5 py-0.5 shadow-xs text-[10px] flex items-center gap-1 border-0">
                      <Sparkles className="w-3 h-3" />
                      Active Session
                    </Badge>
                  </div>
                )}

                <div>
                  <CardHeader className="pb-3 pt-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isCurrent
                              ? "bg-primary text-primary-foreground shadow-xs"
                              : "bg-surface text-muted-foreground border border-border-subtle"
                          }`}
                        >
                          <Calendar className="w-5 h-5" />
                        </div>
                        <div>
                          <CardTitle className="text-lg font-bold text-foreground">
                            {session.name}
                          </CardTitle>
                          <CardDescription className="text-xs">
                            {durationMonths} Months ({durationDays} days)
                          </CardDescription>
                        </div>
                      </div>

                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        title="Edit Session Details"
                        onClick={() => openModal("session.upsert", { session })}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-3 pb-4">
                    {/* Status Badge */}
                    <div className="flex items-center gap-2">
                      {isUpcoming ? (
                        <Badge variant="secondary" className="text-xs">
                          <Clock className="w-3 h-3 mr-1 text-info" />
                          Upcoming
                        </Badge>
                      ) : isCompleted ? (
                        <Badge variant="outline" className="text-xs text-muted-foreground">
                          <CheckCircle2 className="w-3 h-3 mr-1 text-muted-foreground" />
                          Completed
                        </Badge>
                      ) : (
                        <Badge variant="present" className="text-xs">
                          <CheckCircle2 className="w-3 h-3 mr-1" />
                          In Progress
                        </Badge>
                      )}
                    </div>

                    {/* Dates Timeline */}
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
                  </CardContent>
                </div>

                <CardFooter className="pt-0 pb-4 px-6 flex items-center gap-2">
                  {isCurrent ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs text-success-subtle-foreground bg-success-subtle border-success-border font-medium cursor-default"
                      disabled
                    >
                      <Check className="w-3.5 h-3.5 mr-1 text-success" />
                      Currently Active
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs hover:border-primary hover:text-primary"
                      disabled={setCurrentSession.isPending}
                      onClick={() => handleSetActive(session._id)}
                    >
                      Set as Active
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 text-xs px-2.5"
                    asChild
                  >
                    <Link href="/school/classes" title="View classes in this session">
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
}
