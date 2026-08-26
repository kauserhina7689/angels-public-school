"use client";
import { HolidayType } from "@/types/school";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Edit, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import { markSundaysForHolidayForCurrentSession } from "@/server/actions/school/holiday/addSundaysForSession";
import { useModal } from "@/stores/modal.store";
import { useHolidays } from "@/features/holiday";

export default function HolidaysPage() {
  const { data: holidays = [], isLoading } = useHolidays();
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
    <div className="space-y-6">
      <PageHeader
        title="Manage Holidays"
        description="View and manage holidays for the current session"
      >
        <Button variant="outline" size="sm" onClick={markSundaysForHolidayForCurrentSession}>
          Mark Sundays
        </Button>
        <Button className="md:max-w-sm" onClick={() => openModal("holiday.upsert", {})}>
          <Plus className="w-4 h-4 mr-2" />
          Add Holiday
        </Button>
      </PageHeader>

      {!isLoading && holidays.length === 0 ? (
        <Card className="col-span-full min-h-[40vh] border-dashed flex items-center justify-center p-8">
          <CardContent className="flex flex-col items-center text-muted-foreground text-center p-0">
            <Calendar className="h-10 w-10 mb-3 opacity-40" />
            <p className="text-base font-medium">{errMessage ?? "No holidays added for the current session"}</p>
          </CardContent>
        </Card>
      ) : (
        <main className="w-full space-y-6">
          {Object.entries(groupedHolidays).map(([monthYear, monthHolidays]) => (
            <div key={monthYear}>
              <h2 className="text-lg font-semibold mb-3 text-foreground">
                {monthYear}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            {/* DATE BOX */}
                            <div className="bg-primary-subtle border border-primary/20 rounded-lg p-2 text-center min-w-[56px]">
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
                            <div>
                              <CardTitle className="text-base font-medium text-foreground">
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
                          <div className="flex items-center gap-1">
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
  );
}
