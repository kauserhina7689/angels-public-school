import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Trophy,
  Calendar,
  FileText,
  CheckCircle,
  AlertTriangle,
  Target,
} from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import Link from "next/link";

const studentData = {
  name: "Student Portal",
  class: "10A",
  rollNo: "01",
  overallGrade: "A",
  overallPercentage: 85,
  attendanceRate: 92,
  totalSubjects: 5,
  completedAssignments: 12,
  pendingAssignments: 3,
};

const recentGrades = [
  {
    subject: "Mathematics",
    marks: 85,
    maxMarks: 100,
    grade: "A",
    examType: "Mid-term",
    date: "2024-01-15",
  },
  {
    subject: "Physics",
    marks: 78,
    maxMarks: 100,
    grade: "B+",
    examType: "Quiz",
    date: "2024-01-12",
  },
  {
    subject: "Chemistry",
    marks: 92,
    maxMarks: 100,
    grade: "A+",
    examType: "Lab Test",
    date: "2024-01-10",
  },
  {
    subject: "Biology",
    marks: 88,
    maxMarks: 100,
    grade: "A",
    examType: "Assignment",
    date: "2024-01-08",
  },
];

const upcomingAssignments = [
  {
    id: 1,
    title: "Quadratic Equations Problem Set",
    subject: "Mathematics",
    dueDate: "2024-01-25",
    status: "pending",
    daysLeft: 5,
  },
  {
    id: 2,
    title: "Cell Division Diagram",
    subject: "Biology",
    dueDate: "2024-01-28",
    status: "pending",
    daysLeft: 8,
  },
  {
    id: 3,
    title: "Newton's Laws Lab Report",
    subject: "Physics",
    dueDate: "2024-01-30",
    status: "pending",
    daysLeft: 10,
  },
];

const weeklyAttendance = [
  { day: "Monday", status: "present" },
  { day: "Tuesday", status: "present" },
  { day: "Wednesday", status: "absent" },
  { day: "Thursday", status: "present" },
  { day: "Friday", status: "present" },
];

const subjectProgress = [
  { subject: "Mathematics", progress: 85, grade: "A" },
  { subject: "Physics", progress: 78, grade: "B+" },
  { subject: "Chemistry", progress: 92, grade: "A+" },
  { subject: "Biology", progress: 88, grade: "A" },
  { subject: "English", progress: 82, grade: "A" },
];

export default function StudentDashboard() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Dashboard"
        description={`Welcome back! Class ${studentData.class} • Roll No: ${studentData.rollNo}`}
      >
        <Button variant="outline" size="sm" asChild>
          <Link href="/student/attendance">View Attendance</Link>
        </Button>
        <Button size="sm" asChild>
          <Link href="/student/results">View Results</Link>
        </Button>
      </PageHeader>

      {/* Quick Stats - Container responsive */}
      <div className="grid grid-cols-1 @md/main:grid-cols-2 gap-2.5 @md/main:gap-4">
        <Card className="p-3 @md/main:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between gap-2 pb-1 @md/main:pb-2">
            <span className="text-[11px] @md/main:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Overall Performance
            </span>
            <div className="w-7 h-7 @md/main:w-8 @md/main:h-8 rounded-lg bg-primary-subtle flex items-center justify-center text-primary shrink-0">
              <Trophy className="w-3.5 h-3.5 @md/main:w-4 @md/main:h-4 text-accent-gold" />
            </div>
          </div>
          <div className="text-xl @md/main:text-2xl font-bold text-primary">
            {studentData.overallGrade}
          </div>
          <p className="hidden @md/main:block text-[11px] text-muted-foreground mt-0.5">
            {studentData.overallPercentage}% Cumulative Average
          </p>
        </Card>

        <Card className="p-3 @md/main:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between gap-2 pb-1 @md/main:pb-2">
            <span className="text-[11px] @md/main:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Attendance Rate
            </span>
            <div className="w-7 h-7 @md/main:w-8 @md/main:h-8 rounded-lg bg-primary-subtle flex items-center justify-center text-primary shrink-0">
              <Calendar className="w-3.5 h-3.5 @md/main:w-4 @md/main:h-4 text-primary" />
            </div>
          </div>
          <div className="text-xl @md/main:text-2xl font-bold text-primary">
            {studentData.attendanceRate}%
          </div>
          <p className="hidden @md/main:block text-[11px] text-muted-foreground mt-0.5">
            Current Session Record
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 @4xl/main:grid-cols-2 gap-4 @2xl/main:gap-6">
        {/* Recent Grades */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="w-5 h-5 text-primary shrink-0" />
              Recent Grades
            </CardTitle>
            <CardDescription className="text-xs">
              Latest examination and assessment scores
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentGrades.map((grade, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface border border-border-subtle"
              >
                <div className="min-w-0">
                  <p className="font-medium text-sm text-foreground truncate">{grade.subject}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {grade.examType} • {grade.date}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-semibold text-foreground">
                    {grade.marks}/{grade.maxMarks}
                  </span>
                  <Badge variant="gold" className="text-xs">
                    {grade.grade}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Weekly Attendance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="w-5 h-5 text-primary shrink-0" />
              Weekly Attendance Summary
            </CardTitle>
            <CardDescription className="text-xs">
              Record for the current school week
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {weeklyAttendance.map((day, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface border border-border-subtle"
              >
                <span className="font-medium text-sm text-foreground">{day.day}</span>
                <Badge
                  variant={day.status === "present" ? "present" : "absent"}
                  className="shrink-0"
                >
                  {day.status === "present" ? (
                    <>
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Present
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3 h-3 mr-1" />
                      Absent
                    </>
                  )}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 @4xl/main:grid-cols-2 gap-4 @2xl/main:gap-6">
        {/* Upcoming Assignments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="w-5 h-5 text-primary shrink-0" />
              Active Assignments
            </CardTitle>
            <CardDescription className="text-xs">Coursework due for submission</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingAssignments.map((assignment) => (
              <div
                key={assignment.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface border border-border-subtle"
              >
                <div className="min-w-0">
                  <p className="font-medium text-sm text-foreground">{assignment.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {assignment.subject}
                  </p>
                </div>
              </div>
            ))}
            <Button className="w-full mt-2" variant="outline" asChild>
              <Link href="/student/assignments">View All Assignments</Link>
            </Button>
          </CardContent>
        </Card>

        {/* Subject Progress */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="w-5 h-5 text-primary shrink-0" />
              Subject Progress
            </CardTitle>
            <CardDescription className="text-xs">
              Syllabus completion & subject performance
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {subjectProgress.map((subject, index) => (
              <div key={index} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-foreground truncate">
                    {subject.subject}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-muted-foreground">{subject.progress}%</span>
                    <Badge variant="secondary" className="text-[10px]">
                      {subject.grade}
                    </Badge>
                  </div>
                </div>
                <Progress value={subject.progress} className="h-2" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
