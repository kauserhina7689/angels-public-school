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
    <div className="space-y-6">
      <PageHeader
        title="Academic Sessions"
        description="Configure academic years, term timelines, and manage the institution's active session"
      >
        <Button className="shadow-sm" size="sm" onClick={() => openModal("session.upsert", {})}>
          <Plus className="w-4 h-4 mr-1.5" />
          Add New Session
        </Button>
      </PageHeader>

      {/* Summary KPI Cards - Compact on mobile */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Sessions
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-primary-subtle flex items-center justify-center text-primary shrink-0">
              <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {sessions.length}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">
            Configured academic terms
          </p>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-primary/20 shadow-xs ring-1 ring-primary/10">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-wider truncate">
              Active Session
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground shrink-0">
              <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground truncate">
            {activeSessionObj?.name || "None"}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
            </span>
            <p className="text-[10px] sm:text-[11px] font-medium text-success-subtle-foreground truncate">
              Active
            </p>
          </div>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs col-span-2">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Year Progress
            </span>
            <span className="text-xs font-bold text-primary">
              {activeProgress}% Completed
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="w-full bg-surface rounded-full h-2 sm:h-2.5 overflow-hidden border border-border-subtle">
              <div
                className="bg-primary h-full rounded-full transition-all duration-500 ease-out"
                style={{ width: `${activeProgress}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] sm:text-[11px] text-muted-foreground">
              <span className="truncate">
                Starts:{" "}
                {activeSessionObj
                  ? new Date(activeSessionObj.startDate).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "N/A"}
              </span>
              <span className="truncate">
                Ends:{" "}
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

      {isError ? (
        <Card className="p-8 text-center bg-destructive-subtle border-destructive-border text-destructive-subtle-foreground">
          <AlertCircle className="w-10 h-10 mx-auto mb-2 opacity-80" />
          <h2 className="text-base font-bold">Failed to load academic sessions</h2>
          <p className="text-xs mt-1">{error?.message || "Please check your network or database connection."}</p>
        </Card>
      ) : !isLoading && sessions.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-2">
          <div className="max-w-md mx-auto space-y-3">
            <div className="w-12 h-12 bg-primary-subtle text-primary rounded-2xl flex items-center justify-center mx-auto">
              <Calendar className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-foreground">No Academic Sessions Yet</h2>
            <p className="text-xs text-muted-foreground">
              Get started by creating your institution&apos;s first academic year session (e.g. 2025-26).
            </p>
            <div className="pt-2">
              <Button onClick={() => openModal("session.upsert", {})}>
                Create First Session
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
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
  );
}
