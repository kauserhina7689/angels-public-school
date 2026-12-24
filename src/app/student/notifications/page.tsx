import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Bell, Calendar } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";

const dailyNotifications = [
  {
    date: "2024-01-15",
    notifications: [
      {
        title: "Unit Test Announcement",
        description:
          "Class 10 will have a Mathematics Unit Test on Friday at 10 AM.",
      },
      {
        title: "Science Lab Report Due",
        description: "Submit your Physics lab report by tomorrow evening.",
      },
    ],
  },
  {
    date: "2024-01-12",
    notifications: [
      {
        title: "School Closure Notice",
        description:
          "The school will remain closed on Monday due to scheduled maintenance work.",
      },
    ],
  },
];

export default function NotificationsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        description="Official notifications and updates from school administration"
      />

      <div className="space-y-4 @2xl/main:space-y-6">
        {dailyNotifications.map(({ date, notifications }) => (
          <Card key={date}>
            <CardHeader className="border-b border-border-subtle pb-3">
              <div className="flex items-start @md/main:items-center gap-2 min-w-0">
                <Calendar className="w-4 h-4 text-primary shrink-0 mt-0.5 @md/main:mt-0" />
                <CardTitle className="text-sm @md/main:text-base font-semibold text-foreground leading-snug">
                  {new Date(date).toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                {notifications.length} notification
                {notifications.length > 1 ? "s" : ""} posted
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4 space-y-3">
              {notifications.map((note, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 bg-surface p-3.5 @2xl/main:p-4 rounded-xl border border-border-subtle"
                >
                  <div className="w-9 h-9 bg-warning-subtle rounded-lg flex items-center justify-center border border-warning-border shrink-0 mt-0.5">
                    <Bell className="w-4 h-4 text-warning-subtle-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-sm text-foreground">{note.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      {note.description}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
