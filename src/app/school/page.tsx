import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Users,
  BookOpen,
  FileText,
  TrendingUp,
  AlertCircle,
  GraduationCap,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import Link from "next/link";

const dashboardStats = {
  totalStudents: 156,
  totalTeachers: 12,
  totalClasses: 8,
  activeAssignments: 15,
  attendanceRate: 92,
  pendingSubmissions: 45,
};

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

const recentActivities = [
  {
    id: 1,
    type: "assignment",
    message: "New assignment created for Class 10A - Mathematics",
    time: "2 hours ago",
  },
  {
    id: 2,
    type: "attendance",
    message: "Attendance marked for Class 9B",
    time: "4 hours ago",
  },
  {
    id: 3,
    type: "marks",
    message: "Marks updated for Physics Mid-term exam",
    time: "6 hours ago",
  },
  {
    id: 4,
    type: "student",
    message: "New student enrolled - Ashley Miller (11A)",
    time: "1 day ago",
  },
  {
    id: 5,
    type: "assignment",
    message: "Assignment submitted by 15 students in Class 10B",
    time: "1 day ago",
  },
];

const classPerformance = [
  { class: "9A", students: 17, avgAttendance: 89, avgMarks: 78 },
  { class: "9B", students: 16, avgAttendance: 94, avgMarks: 82 },
  { class: "10A", students: 20, avgAttendance: 91, avgMarks: 85 },
  { class: "10B", students: 19, avgAttendance: 96, avgMarks: 88 },
  { class: "11A", students: 18, avgAttendance: 93, avgMarks: 86 },
  { class: "11B", students: 22, avgAttendance: 90, avgMarks: 84 },
];

export default function SchoolDashboard() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Real-time summary of institution statistics, active assignments, and academic performance"
      >
        <Button variant="outline" size="sm" asChild>
          <Link href="/school/attendance">Take Attendance</Link>
        </Button>
        <Button size="sm" asChild>
          <Link href="/school/students">
            <Plus className="mr-1.5 h-4 w-4" />
            Add Student
          </Link>
        </Button>
      </PageHeader>

      {/* Stats Cards - Compact on mobile */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4">
        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Total Students
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-primary-subtle flex items-center justify-center text-primary shrink-0">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {dashboardStats.totalStudents}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">
            Active enrolled
          </p>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Faculty Staff
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-success-subtle flex items-center justify-center text-success-subtle-foreground shrink-0">
              <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {dashboardStats.totalTeachers}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">
            Teaching staff
          </p>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Classes
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-info-subtle flex items-center justify-center text-info-subtle-foreground shrink-0">
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {dashboardStats.totalClasses}
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">
            Active sections
          </p>
        </Card>

        <Card className="p-2.5 sm:p-4 bg-card border-border-subtle shadow-xs">
          <div className="flex items-center justify-between pb-1 sm:pb-2">
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider truncate">
              Avg Attendance
            </span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-primary-subtle flex items-center justify-center text-primary shrink-0">
              <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-2xl font-bold text-foreground">
            {dashboardStats.attendanceRate}%
          </div>
          <p className="hidden sm:block text-[11px] text-muted-foreground mt-0.5">
            Average attendance
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activities */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertCircle className="w-5 h-5 text-primary" />
              Recent System Activity
            </CardTitle>
            <CardDescription className="text-xs">
              Audit log of actions across the school portal
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentActivities.map((activity) => (
              <div
                key={activity.id}
                className="flex items-start gap-3 p-3 rounded-lg bg-surface border border-border-subtle"
              >
                <div className="w-2 h-2 bg-primary rounded-full mt-1.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-xs font-medium text-foreground">{activity.message}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {activity.time}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="w-5 h-5 text-primary" />
              Recent Assignments
            </CardTitle>
            <CardDescription className="text-xs">Assignments posted to classes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingAssignments.map((assignment) => (
              <div
                key={assignment.id}
                className="flex items-center justify-between p-3 rounded-lg bg-surface border border-border-subtle"
              >
                <div>
                  <p className="font-medium text-xs text-foreground">{assignment.title}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {assignment.subject}
                  </p>
                </div>
              </div>
            ))}
            <Button className="w-full mt-2" variant="outline" asChild>
              <Link href="/school/assignments">View All Assignments</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Class Performance Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="w-5 h-5 text-primary" />
            Class Performance Breakdown
          </CardTitle>
          <CardDescription className="text-xs">
            Academic performance and attendance metrics across active classes
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Class</TableHead>
                <TableHead>Students</TableHead>
                <TableHead>Avg Attendance</TableHead>
                <TableHead>Avg Marks</TableHead>
                <TableHead className="text-right">Performance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {classPerformance.map((classData) => (
                <TableRow key={classData.class}>
                  <TableCell className="font-semibold text-foreground">
                    {classData.class}
                  </TableCell>
                  <TableCell>{classData.students}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-surface border border-border-subtle rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-primary h-full rounded-full"
                          style={{ width: `${classData.avgAttendance}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium">
                        {classData.avgAttendance}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-surface border border-border-subtle rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-primary h-full rounded-full"
                          style={{ width: `${classData.avgMarks}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium">{classData.avgMarks}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge
                      variant={
                        classData.avgMarks >= 85
                          ? "gold"
                          : classData.avgMarks >= 75
                          ? "present"
                          : "absent"
                      }
                    >
                      {classData.avgMarks >= 85
                        ? "Excellent"
                        : classData.avgMarks >= 75
                        ? "Good"
                        : "Needs Attention"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
