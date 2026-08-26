"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Calendar, Plus } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { PageHeader } from "@/components/common/page-header";
import { useModal } from "@/stores/modal.store";
import { useAssignments } from "@/features/assignment";

export default function AssignmentsPage() {
  const { data: assignments = [] } = useAssignments();
  const { openModal } = useModal();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Send Assignments"
        description="Post assignments to a selected class with title, description, and optional file attachments"
      >
        <Button className="w-full md:w-auto" onClick={() => openModal("assignment.create", {})}>
          <Plus className="w-4 h-4 mr-2" />
          Send Assignment
        </Button>
      </PageHeader>

      {assignments.length === 0 ? (
        <Card className="col-span-full min-h-[40vh] border-dashed flex items-center justify-center p-8">
          <CardContent className="flex flex-col items-center text-muted-foreground text-center p-0">
            <FileText className="h-10 w-10 mb-3 opacity-40" />
            <p className="text-base font-medium">No assignments posted yet</p>
            <p className="text-xs">Click &quot;Send Assignment&quot; to broadcast coursework to a class.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {assignments.map((group) => (
            <Card key={group._id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-semibold text-foreground">
                      {group.class_name}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                      <Calendar className="w-3.5 h-3.5" />
                      Posted{" "}
                      {formatDistanceToNow(new Date(group.date), {
                        addSuffix: true,
                      })}
                    </CardDescription>
                  </div>
                  <Button
                    variant="soft-destructive"
                    size="sm"
                    onClick={() => openModal("assignment.delete", { _id: group._id })}
                  >
                    Delete
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {group.assignments.map((assignment, i) => (
                  <div
                    key={i}
                    className="border border-border-subtle rounded-xl p-4 bg-surface flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-medium text-foreground">
                            {assignment.title}
                          </h3>
                          <Badge variant="secondary" className="text-xs">
                            {assignment.subject}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <p className="text-muted-foreground text-sm">
                      {assignment.description}
                    </p>

                    {assignment.file?.image_url && (
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            window.open(assignment.file.image_url, "_blank")
                          }
                        >
                          <FileText className="w-4 h-4 mr-2" />
                          View File Attachment
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
