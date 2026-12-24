"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { HolidayType } from "@/types/school";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Edit, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import { useModal } from "@/stores/modal.store";
import { useHolidays, useMarkSundays } from "@/features/holiday";

export default function HolidaysPage() {
  const { data: holidays = [], isLoading } = useHolidays();
  const markSundaysMutation = useMarkSundays();
  const { openModal } = useModal();
  const searchParams = useSearchParams();
  const errMessage = searchParams.get("message");

  useEffect(() => {
    if (errMessage) toast.error(errMessage);
  }, [errMessage]);

  // Group holidays by month
  const groupedHolidays = holidays.reduce((acc, holiday) => {
    const date = new Date(holiday.date);
    const monthYear = date.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });

    if (!acc[monthYear]) {
      acc[monthYear] = [];
    }
    acc[monthYear].push(holiday);
    return acc;
  }, {} as Record<string, HolidayType[]>);

  // Sort holidays within each month
  Object.keys(groupedHolidays).forEach((monthYear) => {
    groupedHolidays[monthYear].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  });

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @md/main:gap-2.5">
      <PageHeader
        title="Manage Holidays"
        description="View and manage holidays for the current session"
      >
        <Button
          variant="outline"
          size="sm"
          className="h-8 text-xs w-full @md/main:w-auto"
          disabled={markSundaysMutation.isPending || isLoading}
          onClick={() => markSundaysMutation.mutate()}
        >
          {markSundaysMutation.isPending ? "Marking..." : "Mark Sundays"}
        </Button>
        <Button size="sm" className="h-8 text-xs w-full @md/main:w-auto" onClick={() => openModal("holiday.upsert", {})}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add Holiday
        </Button>
      </PageHeader>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pr-0.5">
        {isLoading ? (
          <div className="space-y-4">
            <div>
              <Skeleton className="h-5 w-32 mb-2.5" />
              <div className="grid grid-cols-1 @2xl/main:grid-cols-2 @4xl/main:grid-cols-3 gap-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Card key={i} className="border-border-subtle bg-card p-3.5 space-y-2.5">
                    <div className="flex justify-between items-start">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-4 w-14 rounded-md" />
                    </div>
                    <Skeleton className="h-3 w-36" />
                  </Card>
                ))}
              </div>
            </div>
            <div>
              <Skeleton className="h-5 w-32 mb-2.5" />
              <div className="grid grid-cols-1 @2xl/main:grid-cols-2 @4xl/main:grid-cols-3 gap-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Card key={i} className="border-border-subtle bg-card p-3.5 space-y-2.5">
                    <div className="flex justify-between items-start">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-4 w-14 rounded-md" />
                    </div>
                    <Skeleton className="h-3 w-36" />
                  </Card>
                ))}
              </div>
            </div>
          </div>
        ) : holidays.length === 0 ? (
          <Card className="flex-1 min-h-0 border-dashed border-2 flex items-center justify-center p-8 text-center bg-card">
            <CardContent className="flex flex-col items-center text-muted-foreground text-center p-0">
              <Calendar className="h-8 w-8 mb-2 opacity-40" />
              <p className="text-sm font-medium">{errMessage ?? "No holidays added for the current session"}</p>
            </CardContent>
          </Card>
        ) : (
          <main className="w-full space-y-4">
            {Object.entries(groupedHolidays).map(([monthYear, monthHolidays]) => (
              <div key={monthYear}>
                <h2 className="text-sm font-bold mb-2 text-foreground">
                  {monthYear}
                </h2>
                <div className="grid grid-cols-1 @2xl/main:grid-cols-2 @4xl/main:grid-cols-3 gap-3">
                {monthHolidays.map((holiday) => {
                  const startDate = new Date(holiday.date);

                  const endDate = new Date(startDate);
                  endDate.setDate(endDate.getDate() + (holiday.duration - 1));

                  const isRange = holiday.duration > 1;

                  const formattedStart = startDate.toLocaleDateString("en-US", {
                    day: "2-digit",
                    month: "short",
                  });

                  const formattedEnd = endDate.toLocaleDateString("en-US", {
                    day: "2-digit",
                    month: "short",
                  });

                  const dayOfWeek = startDate.toLocaleDateString("en-US", {
                    weekday: "short",
                  });
                  const endDayName = endDate.toLocaleDateString("en-US", {
                    weekday: "short",
                  });

                  return (
                    <Card
                      key={holiday._id}
                      className="hover:border-primary/50 transition-colors"
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            {/* DATE BOX */}
                            <div className="bg-primary-subtle border border-primary/20 rounded-lg p-2 text-center min-w-[56px] shrink-0">
                              <p className="text-xl font-bold text-primary">
                                {startDate.getDate()}
                              </p>
                              <p className="text-[10px] font-semibold text-primary uppercase">
                                {startDate.toLocaleDateString("en-US", {
                                  month: "short",
                                })}
                              </p>
                            </div>

                            {/* TITLE + WEEKDAY + RANGE */}
                            <div className="min-w-0">
                              <CardTitle className="text-base font-medium text-foreground truncate">
                                {holiday.title}
                              </CardTitle>

                              <div className="flex items-center gap-1 mt-1">
                                <Badge variant="secondary" className="text-[10px]">
                                  {dayOfWeek}
                                </Badge>
                                {isRange && (
                                  <>
                                    <span className="text-xs text-muted-foreground">-</span>
                                    <Badge variant="secondary" className="text-[10px]">
                                      {endDayName}
                                    </Badge>
                                  </>
                                )}
                              </div>

                              {isRange && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  {formattedStart} – {formattedEnd}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* EDIT + DELETE BUTTONS */}
                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              onClick={() => openModal("holiday.upsert", { holiday })}
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              onClick={() => openModal("holiday.delete", { holiday })}
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive hover:bg-destructive-subtle"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>

                      {holiday.description && (
                        <CardContent className="pt-0">
                          <p className="text-xs text-muted-foreground">
                            {holiday.description}
                          </p>
                        </CardContent>
                      )}
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </main>
      )}
      </div>
    </div>
  );
}
