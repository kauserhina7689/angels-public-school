import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/common/page-header";
import { FileText, Download, Calendar } from "lucide-react";

const dailyHomework = [
  {
    date: "2024-01-15",
    homework: [
      {
        subject: "Mathematics",
        title: "Quadratic Equations Problem Set",
        description:
          "Solve 20 quadratic equations using different methods including factoring, completing the square, and quadratic formula.",
        hasFile: true,
      },
      {
        subject: "Physics",
        title: "Newton's Laws Lab Report",
        description:
          "Write a detailed lab report on Newton's three laws of motion experiment.",
        hasFile: false,
      },
    ],
  },
  {
    date: "2024-01-12",
    homework: [
      {
        subject: "English",
        title: "Shakespeare Essay Analysis",
        description:
          "Write a 750-word analytical essay on the themes of love and conflict in Romeo and Juliet.",
        hasFile: true,
      },
      {
        subject: "Chemistry",
        title: "Organic Chemistry Worksheet",
        description:
          "Complete the worksheet on organic chemistry reactions with mechanisms.",
        hasFile: true,
      },
    ],
  },
];

export default function StudentAssignmentsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Coursework"
        description="Review homework and assignments assigned by date"
      />

      <div className="space-y-6">
        {dailyHomework.map(({ date, homework }) => (
          <Card key={date}>
            <CardHeader className="border-b border-border-subtle pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                <CardTitle className="text-base font-semibold text-foreground">
                  {new Date(date).toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                {homework.length} subject{homework.length > 1 ? "s" : ""} assigned
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4 space-y-3">
              {homework.map((task, index) => (
                <div
                  key={index}
                  className="flex flex-col @2xl/main:flex-row @2xl/main:items-start justify-between gap-3 @2xl/main:gap-4 bg-surface p-3.5 @2xl/main:p-4 rounded-xl border border-border-subtle"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 bg-primary-subtle rounded-lg flex items-center justify-center border border-primary/20 shrink-0">
                      <FileText className="w-4 h-4 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-sm text-foreground">
                          {task.title}
                        </h3>
                        <Badge variant="secondary" className="text-xs shrink-0">
                          {task.subject}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {task.description}
                      </p>
                    </div>
                  </div>
                  {task.hasFile && (
                    <Button variant="outline" size="sm" className="w-full @2xl/main:w-auto shrink-0">
                      <Download className="w-3.5 h-3.5 mr-1" />
                      Attachment
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
