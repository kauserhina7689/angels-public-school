import {
  Card,
  CardContent,
  CardDescription,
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
import { PageHeader } from "@/components/common/page-header";
import { BookOpen } from "lucide-react";

const marksData = [
  {
    id: 1,
    subject: "Mathematics",
    examType: "Unit Test 1",
    marks: 85,
    maxMarks: 100,
    percentage: 85,
  },
  {
    id: 2,
    subject: "Physics",
    examType: "Unit Test 1",
    marks: 78,
    maxMarks: 100,
    percentage: 78,
  },
  {
    id: 3,
    subject: "Chemistry",
    examType: "Unit Test 1",
    marks: 92,
    maxMarks: 100,
    percentage: 92,
  },
  {
    id: 4,
    subject: "Mathematics",
    examType: "Unit Test 2",
    marks: 88,
    maxMarks: 100,
    percentage: 88,
  },
  {
    id: 5,
    subject: "Physics",
    examType: "Half-Yearly Exam",
    marks: 82,
    maxMarks: 100,
    percentage: 82,
  },
  {
    id: 6,
    subject: "Chemistry",
    examType: "Half-Yearly Exam",
    marks: 89,
    maxMarks: 100,
    percentage: 89,
  },
];

export default function StudentMarksPage() {
  const groupedMarks = marksData.reduce((acc, mark) => {
    if (!acc[mark.examType]) acc[mark.examType] = [];
    acc[mark.examType].push(mark);
    return acc;
  }, {} as Record<string, typeof marksData>);

  const visibleExamTypes = Object.keys(groupedMarks);

  const totalMarks = marksData.reduce((sum, m) => sum + m.marks, 0);
  const totalMaxMarks = marksData.reduce((sum, m) => sum + m.maxMarks, 0);
  const overallPercentage =
    totalMaxMarks > 0 ? Math.round((totalMarks / totalMaxMarks) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Marks & Performance"
        description="View examination marks and subject-wise grades"
      />

      {/* Quick Stats - Container responsive */}
      <div className="grid grid-cols-1 @md/main:grid-cols-2 gap-2.5 @md/main:gap-4">
        <Card className="p-3 @md/main:p-4 bg-card border-border-subtle shadow-xs">
          <div className="text-[11px] @md/main:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate pb-1">
            Overall Percentage
          </div>
          <div className="text-xl @md/main:text-2xl font-bold text-primary">
            {overallPercentage}%
          </div>
          <p className="hidden @md/main:block text-[11px] text-muted-foreground mt-0.5">Cumulative average</p>
        </Card>

        <Card className="p-3 @md/main:p-4 bg-card border-border-subtle shadow-xs">
          <div className="text-[11px] @md/main:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate pb-1">
            Total Marks Earned
          </div>
          <div className="text-xl @md/main:text-2xl font-bold text-success-subtle-foreground">
            {totalMarks}{" "}
            <span className="text-xs font-normal text-muted-foreground">/ {totalMaxMarks}</span>
          </div>
          <p className="hidden @md/main:block text-[11px] text-muted-foreground mt-0.5">Scored across exams</p>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b border-border-subtle pb-4">
          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-primary shrink-0" />
            <div className="min-w-0">
              <CardTitle className="text-base font-semibold">Academic Scorecard</CardTitle>
              <CardDescription className="text-xs">
                Exam-wise breakdown of subject scores
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-8">
          {visibleExamTypes.map((examType) => {
            const entries = groupedMarks[examType] || [];
            if (entries.length === 0) return null;

            const examTotal = entries.reduce((sum, m) => sum + m.marks, 0);
            const examMax = entries.reduce((sum, m) => sum + m.maxMarks, 0);

            return (
              <div key={examType} className="space-y-3">
                <div className="flex flex-col @md/main:flex-row @md/main:items-center justify-between gap-1 border-b border-border-subtle pb-2">
                  <h2 className="text-base font-semibold text-foreground">
                    {examType}
                  </h2>
                  <span className="text-xs font-medium text-muted-foreground">
                    Total: {examTotal}/{examMax} ({Math.round((examTotal / examMax) * 100)}%)
                  </span>
                </div>
                <div
                  className="overflow-x-auto"
                  tabIndex={0}
                  role="region"
                  aria-label={`${examType} marks table`}
                >
                  <Table className="min-w-[460px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Subject</TableHead>
                        <TableHead className="w-20">Marks</TableHead>
                        <TableHead className="w-20">Max</TableHead>
                        <TableHead>Percentage</TableHead>
                        <TableHead className="text-right">Grade</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {entries.map((mark) => (
                        <TableRow key={mark.id}>
                          <TableCell className="font-medium text-foreground">
                            {mark.subject}
                          </TableCell>
                          <TableCell className="font-mono">{mark.marks}</TableCell>
                          <TableCell className="font-mono text-muted-foreground">{mark.maxMarks}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-24 bg-surface border border-border-subtle rounded-full hidden @2xl/main:block h-2 overflow-hidden">
                                <div
                                  className="bg-primary h-full rounded-full"
                                  style={{ width: `${mark.percentage}%` }}
                                />
                              </div>
                              <span className="text-xs font-medium">
                                {mark.percentage}%
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge
                              variant={
                                mark.percentage >= 90
                                  ? "gold"
                                  : mark.percentage >= 80
                                  ? "present"
                                  : mark.percentage >= 70
                                  ? "pending"
                                  : "absent"
                              }
                            >
                              {mark.percentage >= 90
                                ? "Excellent"
                                : mark.percentage >= 80
                                ? "Good"
                                : mark.percentage >= 70
                                ? "Average"
                                : "Needs Improvement"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
