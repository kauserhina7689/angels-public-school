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

  if (isLoading) return null;
  if (isError || !student) {
    return <p className="text-sm text-muted-foreground">{error?.message || "Student not found"}</p>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Profile"
        description={`Record details for ${student.name} (Serial: ${student.serialNumber})`}
      >
        <Button variant="outline" size="sm" asChild>
          <Link href="/school/students">
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Back to Students
          </Link>
        </Button>
      </PageHeader>

      {/* Header Card */}
      <Card className="overflow-hidden">
        <CardContent className="p-6 md:p-8">
          <div className="flex flex-col md:flex-row items-center md:items-end gap-6">
            <Avatar className="w-32 h-32 md:w-36 md:h-36 border-4 border-card shadow-lg rounded-2xl">
              <AvatarImage
                src={student.image_url}
                alt={student.name}
                className="object-cover"
              />
              <AvatarFallback className="text-2xl font-bold bg-primary text-primary-foreground rounded-2xl">
                {student.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </AvatarFallback>
            </Avatar>
            <section className="text-center md:text-left flex-1 space-y-2">
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                {student.name}
              </h1>
              <p className="text-xs text-muted-foreground">
                Serial No: {student.serialNumber}
              </p>
              <article className="flex flex-wrap gap-2 justify-center md:justify-start pt-1">
                <Badge variant="present">
                  Roll: {student.classes[0]?.rollnumber}
                </Badge>
                <Badge variant="secondary" className="flex items-center gap-1">
                  <Droplet className="w-3 h-3 text-destructive" />
                  {student.bloodGroup}
                </Badge>
              </article>
            </section>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Personal Information */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                value={student.bloodGroup!}
              />
              <InfoItem
                icon={<Phone className="w-4 h-4 text-muted-foreground" />}
                label="Mobile Number"
                value={`+91 ${student.mobileNumber}`}
              />
              <InfoItem
                icon={<CreditCard className="w-4 h-4 text-muted-foreground" />}
                label="Aadhaar Number"
                value={String(student.adhaarNumber)}
              />
            </div>

            <div className="pt-4 border-t border-border-subtle">
              <InfoItem
                icon={<MapPin className="w-4 h-4 text-muted-foreground" />}
                label="Address"
                value={student.address}
                fullWidth
              />
            </div>
          </CardContent>
        </Card>

        {/* Family Information */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Family Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-surface rounded-xl border border-border-subtle">
              <p className="text-xs text-muted-foreground mb-0.5">Father&apos;s Name</p>
              <p className="text-sm font-semibold text-foreground">
                {student.fatherName}
              </p>
            </div>

            <div className="p-3 bg-surface rounded-xl border border-border-subtle">
              <p className="text-xs text-muted-foreground mb-0.5">Mother&apos;s Name</p>
              <p className="text-sm font-semibold text-foreground">
                {student.motherName}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Academic History */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              Academic History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Session</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Roll Number</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {student.classes.map((classItem, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Badge variant="outline">
                          {classItem.session_id.name}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {classItem.class_id.class_name}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {classItem.rollnumber}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function InfoItem({ icon, label, value, fullWidth = false }: InfoItemProps) {
  return (
    <div className={fullWidth ? "md:col-span-2" : ""}>
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5">{icon}</div>
        <div className="flex-1">
          <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
          <p className="text-sm font-semibold text-foreground break-words">
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}
