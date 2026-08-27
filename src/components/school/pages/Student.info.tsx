"use client";

import React from "react";
import {
  User,
  Phone,
  Calendar,
  Droplet,
  MapPin,
  Users,
  BookOpen,
  Hash,
  CreditCard,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { calculateAge, formatDateFrontend } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/page-header";
import { useStudent } from "@/features/student";

interface InfoItemProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  fullWidth?: boolean;
}

export default function StudentProfile({ id }: { id: string }) {
  const { data: student, isLoading, isError, error } = useStudent(id);

  if (isLoading) {
    return (
      <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 sm:gap-2.5">
        <PageHeader title="Student Profile" description="Loading profile data...">
          <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
            <Link href="/school/students">
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              Back to Students
            </Link>
          </Button>
        </PageHeader>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 sm:space-y-4 pr-0.5">
          {/* Header Card Skeleton */}
          <Card className="overflow-hidden border-border-subtle bg-card">
            <CardContent className="p-4 md:p-6">
              <div className="flex flex-col md:flex-row items-center md:items-end gap-4 md:gap-6">
                <Skeleton className="w-24 h-24 md:w-28 md:h-28 rounded-2xl shrink-0" />
                <div className="text-center md:text-left flex-1 space-y-2 w-full">
                  <Skeleton className="h-6 w-48 mx-auto md:mx-0" />
                  <Skeleton className="h-3.5 w-32 mx-auto md:mx-0" />
                  <div className="flex gap-2 justify-center md:justify-start pt-1">
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Main Content Grid Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
            <Card className="lg:col-span-2 border-border-subtle">
              <CardHeader className="p-4 pb-2">
                <Skeleton className="h-4 w-44" />
              </CardHeader>
              <CardContent className="p-4 pt-2 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="space-y-1">
                      <Skeleton className="h-2.5 w-20" />
                      <Skeleton className="h-4 w-36" />
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-border-subtle space-y-1">
                  <Skeleton className="h-2.5 w-20" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              </CardContent>
            </Card>

            <Card className="border-border-subtle">
              <CardHeader className="p-4 pb-2">
                <Skeleton className="h-4 w-32" />
              </CardHeader>
              <CardContent className="p-4 pt-2 space-y-3">
                <div className="p-2.5 bg-surface rounded-xl space-y-1.5">
                  <Skeleton className="h-2.5 w-24" />
                  <Skeleton className="h-3.5 w-36" />
                </div>
                <div className="p-2.5 bg-surface rounded-xl space-y-1.5">
                  <Skeleton className="h-2.5 w-24" />
                  <Skeleton className="h-3.5 w-36" />
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-3 border-border-subtle overflow-hidden">
              <CardHeader className="p-4 pb-2">
                <Skeleton className="h-4 w-36" />
              </CardHeader>
              <CardContent className="p-0">
                <div className="p-4 space-y-2">
                  <Skeleton className="h-7 w-full" />
                  <Skeleton className="h-7 w-full" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !student) {
    return (
      <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 sm:gap-2.5">
        <PageHeader title="Student Profile" description="Record details">
          <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
            <Link href="/school/students">
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              Back to Students
            </Link>
          </Button>
        </PageHeader>
        <Card className="flex-1 min-h-0 border-dashed border-2 flex items-center justify-center p-8 text-center bg-card">
          <p className="text-sm font-semibold text-foreground">
            {error?.message || "Student record not found"}
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 sm:gap-2.5">
      <PageHeader
        title="Student Profile"
        description={`Record details for ${student.name} (Serial: ${student.serialNumber})`}
      >
        <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
          <Link href="/school/students">
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
            Back to Students
          </Link>
        </Button>
      </PageHeader>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 sm:space-y-4 pr-0.5">
        {/* Header Card */}
        <Card className="overflow-hidden border-border-subtle bg-card">
          <CardContent className="p-4 md:p-6">
            <div className="flex flex-col md:flex-row items-center md:items-end gap-4 md:gap-6">
              <Avatar className="w-24 h-24 md:w-28 md:h-28 border-2 border-border-subtle shadow-md rounded-2xl shrink-0">
                <AvatarImage
                  src={student.image_url}
                  alt={student.name}
                  className="object-cover"
                />
                <AvatarFallback className="text-xl font-bold bg-primary text-primary-foreground rounded-2xl">
                  {student.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="text-center md:text-left flex-1 space-y-1">
                <h1 className="text-xl md:text-2xl font-bold text-foreground">
                  {student.name}
                </h1>
                <p className="text-xs text-muted-foreground">
                  Serial No: <strong className="font-mono text-foreground">{student.serialNumber}</strong>
                </p>
                <div className="flex flex-wrap gap-1.5 justify-center md:justify-start pt-1">
                  <Badge variant="present" className="font-semibold text-xs">
                    Roll: {student.classes[0]?.rollnumber || "—"}
                  </Badge>
                  {student.bloodGroup && (
                    <Badge variant="secondary" className="flex items-center gap-1 text-xs">
                      <Droplet className="w-3 h-3 text-destructive fill-destructive" />
                      {student.bloodGroup}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
          {/* Personal Information */}
          <Card className="lg:col-span-2 border-border-subtle">
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-2">
                <User className="w-4 h-4 text-primary" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InfoItem
                icon={<User className="w-4 h-4 text-muted-foreground" />}
                label="Full Name"
                value={student.name}
              />
              <InfoItem
                icon={<Calendar className="w-4 h-4 text-muted-foreground" />}
                label="Date of Birth"
                value={formatDateFrontend(student.dob)}
              />
              <InfoItem
                icon={<Hash className="w-4 h-4 text-muted-foreground" />}
                label="Age"
                value={`${calculateAge(student.dob)} years`}
              />
              <InfoItem
                icon={<Droplet className="w-4 h-4 text-muted-foreground" />}
                label="Blood Group"
                value={student.bloodGroup || "—"}
              />
              <InfoItem
                icon={<Phone className="w-4 h-4 text-muted-foreground" />}
                label="Mobile Number"
                value={student.mobileNumber ? `+91 ${student.mobileNumber}` : "—"}
              />
              <InfoItem
                icon={<CreditCard className="w-4 h-4 text-muted-foreground" />}
                label="Aadhaar Number"
                value={student.adhaarNumber ? String(student.adhaarNumber) : "—"}
              />
            </div>

            <div className="pt-4 border-t border-border-subtle">
              <InfoItem
                icon={<MapPin className="w-4 h-4 text-muted-foreground" />}
                label="Address"
                value={student.address || "—"}
                fullWidth
              />
            </div>
          </CardContent>
        </Card>

        {/* Family Information */}
        <Card className="border-border-subtle">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Family Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3.5 bg-surface rounded-xl border border-border-subtle">
              <p className="text-xs text-muted-foreground mb-0.5">Father&apos;s Name</p>
              <p className="text-sm font-semibold text-foreground">
                {student.fatherName || "—"}
              </p>
            </div>

            <div className="p-3.5 bg-surface rounded-xl border border-border-subtle">
              <p className="text-xs text-muted-foreground mb-0.5">Mother&apos;s Name</p>
              <p className="text-sm font-semibold text-foreground">
                {student.motherName || "—"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Academic History */}
        <Card className="lg:col-span-3 border-border-subtle overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              Academic History & Enrollment Roster
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto lg:max-h-[300px] lg:overflow-y-auto">
              <Table>
                <TableHeader className="bg-surface/95 backdrop-blur-xs sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="min-w-[140px]">Session</TableHead>
                    <TableHead className="min-w-[160px]">Class</TableHead>
                    <TableHead className="min-w-[120px]">Roll Number</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {student.classes.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center py-8 text-muted-foreground text-xs">
                        No historical class enrollments found for this student.
                      </TableCell>
                    </TableRow>
                  ) : (
                    student.classes.map((classItem, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Badge variant="outline" className="font-semibold text-xs">
                            {classItem.session_id?.name || "Session"}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {classItem.class_id?.class_name || "—"}
                        </TableCell>
                        <TableCell className="font-mono text-xs font-bold text-foreground">
                          {classItem.rollnumber || "—"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
      </div>
    </div>
  );
}

function InfoItem({ icon, label, value, fullWidth = false }: InfoItemProps) {
  return (
    <div className={fullWidth ? "sm:col-span-2" : ""}>
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 shrink-0">{icon}</div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
          <p className="text-sm font-semibold text-foreground break-words">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}
