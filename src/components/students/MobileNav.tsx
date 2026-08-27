"use client";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Bell,
  Calendar,
  FileText,
  LayoutDashboard,
  Menu,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import NavLink from "../common/NavBarLink";
import { useState } from "react";
import { LogoutDialog } from "../common/logoutDialog";

const menuItems = [
  {
    title: "Dashboard",
    href: "/student",
    icon: LayoutDashboard,
  },
  {
    title: "My Results",
    href: "/student/results",
    icon: Trophy,
  },
  {
    title: "Attendance",
    href: "/student/attendance",
    icon: Calendar,
  },
  {
    title: "Assignments",
    href: "/student/assignments",
    icon: FileText,
  },
  {
    title: "Notifications",
    href: "/student/notifications",
    icon: Bell,
  },
];

export function MobileNavStudent() {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild className="block sm:hidden">
        <Button variant="outline" size="icon" className="h-9 w-9">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 p-0 flex flex-col">
        <SheetHeader className="p-4 border-b border-border-subtle text-left">
          <SheetTitle className="text-base font-semibold">Angels Public School</SheetTitle>
          <SheetDescription className="text-xs">Student Portal</SheetDescription>
        </SheetHeader>
        <ScrollArea className="flex-1 px-3 py-4">
          <nav className="space-y-1.5 flex flex-col">
            {menuItems.map((item) => {
              return (
                <Button key={item.href} variant="ghost" asChild>
                  <NavLink
                    onClick={() => setOpen(false)}
                    href={item.href}
                    activeClassname="text-primary bg-primary-subtle font-medium border border-primary/20"
                    classname="w-full px-3 py-2 text-muted-foreground hover:text-foreground hover:bg-surface h-10 rounded-lg flex text-sm items-center gap-2.5 transition-colors"
                  >
                    <>
                      <item.icon className="h-4 w-4 shrink-0" />
                      <span>{item.title}</span>
                    </>
                  </NavLink>
                </Button>
              );
            })}
          </nav>
        </ScrollArea>
        <SheetFooter className="p-3 border-t border-border-subtle">
          {/* Fixed Bug #7: Wire LogoutDialog */}
          <LogoutDialog />
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
