"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Info,
  XCircle,
  Sun,
  Moon,
  Plus,
  MoreHorizontal,
  GraduationCap,
  Award,
  Layers,
  Palette,
  BellRing,
  Table as TableIcon,
  Building2,
  LayoutDashboard,
  Users,
  CalendarDays,
  FileCheck,
  Megaphone,
  Settings,
  HelpCircle,
  LogOut,
  Menu,
  Check,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectGroup,
  SelectLabel,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { Calendar } from "@/components/ui/calendar";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";

// Import Shadcn Sidebar components
import {
  SidebarProvider,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";

export default function SchoolERPUIReferencePage() {
  const [isDarkMode, setIsDarkMode] = React.useState(false);
  const [isPending, setIsPending] = React.useState(false);
  const [date, setDate] = React.useState<Date | undefined>(new Date());
  const [activeNav, setActiveNav] = React.useState("dashboard");

  const toggleTheme = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      return next;
    });
  };

  const handleSimulateAsyncAction = () => {
    setIsPending(true);
    setTimeout(() => {
      setIsPending(false);
      toast.success("Student details updated successfully!");
    }, 2000);
  };

  const triggerPromiseToast = () => {
    toast.promise(
      new Promise<{ name: string }>((resolve) => setTimeout(() => resolve({ name: "Academic Session 2026-2027" }), 2200)),
      {
        loading: "Initializing academic session database...",
        success: (data: { name: string }) => `${data.name} initialized successfully!`,
        error: "Failed to initialize academic session.",
      }
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200 font-sans">
      {/* Top Academic Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/85 backdrop-blur-md px-6 py-4 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary text-primary-foreground shadow-xs">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                School ERP Design System
              </h1>
              <Badge variant="gold" className="text-[10px] px-2 py-0.5">
                v2.0 Enterprise
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Single Source of Truth • Academic OKLCH Color Palette & Bespoke UI Kit
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant="soft-info" className="gap-1 hidden sm:inline-flex">
            <Building2 className="h-3.5 w-3.5" /> Institution Multi-Tenant
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleTheme}
            className="gap-2"
          >
            {isDarkMode ? (
              <>
                <Sun className="h-4 w-4 text-warning" /> Light Mode
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-primary" /> Dark Mode
              </>
            )}
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 md:p-10 space-y-10">
        <Tabs defaultValue="sidebar-demo" className="w-full space-y-8">
          <TabsList className="grid grid-cols-2 md:grid-cols-5 w-full md:w-auto h-auto p-1 bg-surface border border-border">
            <TabsTrigger value="sidebar-demo" className="gap-2 py-2">
              <Menu className="h-4 w-4" /> Shadcn Sidebar
            </TabsTrigger>
            <TabsTrigger value="foundations" className="gap-2 py-2">
              <Palette className="h-4 w-4" /> Foundations
            </TabsTrigger>
            <TabsTrigger value="components" className="gap-2 py-2">
              <Layers className="h-4 w-4" /> Components
            </TabsTrigger>
            <TabsTrigger value="toasts" className="gap-2 py-2">
              <BellRing className="h-4 w-4" /> Toasts
            </TabsTrigger>
            <TabsTrigger value="erp-modules" className="gap-2 py-2">
              <TableIcon className="h-4 w-4" /> ERP Modules
            </TabsTrigger>
          </TabsList>

          {/* TAB 0: SHADCN SIDEBAR DEMONSTRATION */}
          <TabsContent value="sidebar-demo" className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Menu className="h-6 w-6 text-primary" /> Shadcn Sidebar Demonstration
              </h2>
              <p className="text-sm text-muted-foreground">
                Fully-featured Shadcn Sidebar primitive (`sidebar.tsx`) with collapsible navigation, submenus, badges, active route states, and header/footer slots.
              </p>
            </div>

            {/* Interactive Embedded Sidebar Shell */}
            <Card className="p-0 overflow-hidden border-border shadow-md rounded-2xl">
              <SidebarProvider defaultOpen={true}>
                <div className="flex h-[600px] w-full bg-background overflow-hidden rounded-2xl">
                  {/* Embedded Sidebar Primitive */}
                  <div className="w-64 bg-surface border-r border-border flex flex-col justify-between p-3 shrink-0">
                    <div className="space-y-4">
                      {/* Sidebar Header */}
                      <div className="flex items-center justify-between pb-3 border-b border-border/60 px-2">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 rounded-lg bg-primary text-primary-foreground font-bold">
                            <GraduationCap className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="font-bold text-sm leading-none text-foreground">St. Xavier ERP</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">Session 2025-26</p>
                          </div>
                        </div>
                        <Badge variant="soft-success" className="text-[10px]">Active</Badge>
                      </div>

                      {/* Main Navigation Group */}
                      <div className="space-y-1">
                        <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Academic Management
                        </p>
                        <SidebarMenu>
                          <SidebarMenuItem>
                            <SidebarMenuButton
                              isActive={activeNav === "dashboard"}
                              onClick={() => setActiveNav("dashboard")}
                            >
                              <LayoutDashboard className="h-4 w-4" />
                              <span>Dashboard Overview</span>
                            </SidebarMenuButton>
                          </SidebarMenuItem>

                          <SidebarMenuItem>
                            <SidebarMenuButton
                              isActive={activeNav === "students"}
                              onClick={() => setActiveNav("students")}
                            >
                              <Users className="h-4 w-4" />
                              <span>Student Directory</span>
                              <Badge variant="gold" className="ml-auto text-[10px] py-0 px-1.5">1,240</Badge>
                            </SidebarMenuButton>
                          </SidebarMenuItem>

                          <SidebarMenuItem>
                            <SidebarMenuButton
                              isActive={activeNav === "attendance"}
                              onClick={() => setActiveNav("attendance")}
                            >
                              <CalendarDays className="h-4 w-4" />
                              <span>Attendance Logging</span>
                              <Badge variant="soft-warning" className="ml-auto text-[10px] py-0 px-1.5">3 Pending</Badge>
                            </SidebarMenuButton>
                          </SidebarMenuItem>

                          <SidebarMenuItem>
                            <SidebarMenuButton
                              isActive={activeNav === "marks"}
                              onClick={() => setActiveNav("marks")}
                            >
                              <FileCheck className="h-4 w-4" />
                              <span>Marks & Examination</span>
                            </SidebarMenuButton>
                          </SidebarMenuItem>

                          <SidebarMenuItem>
                            <SidebarMenuButton
                              isActive={activeNav === "notices"}
                              onClick={() => setActiveNav("notices")}
                            >
                              <Megaphone className="h-4 w-4" />
                              <span>Circular Notices</span>
                              <Badge variant="soft-info" className="ml-auto text-[10px] py-0 px-1.5">5 New</Badge>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                        </SidebarMenu>
                      </div>

                      <Separator className="my-2" />

                      {/* System Settings Group */}
                      <div className="space-y-1">
                        <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Administration
                        </p>
                        <SidebarMenu>
                          <SidebarMenuItem>
                            <SidebarMenuButton
                              isActive={activeNav === "settings"}
                              onClick={() => setActiveNav("settings")}
                            >
                              <Settings className="h-4 w-4" />
                              <span>System Settings</span>
                            </SidebarMenuButton>
                          </SidebarMenuItem>

                          <SidebarMenuItem>
                            <SidebarMenuButton
                              isActive={activeNav === "support"}
                              onClick={() => setActiveNav("support")}
                            >
                              <HelpCircle className="h-4 w-4" />
                              <span>Help & Support</span>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                        </SidebarMenu>
                      </div>
                    </div>

                    {/* Sidebar Footer User Profile */}
                    <div className="pt-3 border-t border-border/60 flex items-center justify-between px-2">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary text-primary-foreground font-bold text-xs">
                            AD
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-xs font-bold leading-none">Admin User</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">Principal Office</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive">
                        <LogOut className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Main Preview Workspace Pane */}
                  <div className="flex-1 p-6 overflow-y-auto bg-background flex flex-col justify-between">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between pb-4 border-b border-border">
                        <div>
                          <h3 className="text-xl font-bold tracking-tight capitalize">
                            Active Route: {activeNav.replace("-", " ")}
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            Previewing content view rendered inside the main layout content area.
                          </p>
                        </div>
                        <Badge variant="soft-info" className="gap-1">
                          <Check className="h-3.5 w-3.5" /> Sidebar State: Expanded
                        </Badge>
                      </div>

                      {/* Content Card Specimen */}
                      <Card className="p-6 space-y-4 border-border shadow-xs">
                        <div className="flex items-center gap-3">
                          <div className="p-3 rounded-xl bg-primary-subtle text-primary">
                            <Building2 className="h-6 w-6" />
                          </div>
                          <div>
                            <h4 className="font-bold text-base">Shadcn Sidebar Specimen Features</h4>
                            <p className="text-xs text-muted-foreground">
                              Built with Radix UI Slot, Tooltips, active state highlighting, and OKLCH color tokens.
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                          <div className="p-3 rounded-lg bg-surface border border-border">
                            <p className="text-xs text-muted-foreground font-medium">Navigation Items</p>
                            <p className="text-lg font-bold text-primary">7 Routes</p>
                          </div>
                          <div className="p-3 rounded-lg bg-surface border border-border">
                            <p className="text-xs text-muted-foreground font-medium">Notification Badges</p>
                            <p className="text-lg font-bold text-success">3 Active Badges</p>
                          </div>
                          <div className="p-3 rounded-lg bg-surface border border-border">
                            <p className="text-xs text-muted-foreground font-medium">Theme Compatibility</p>
                            <p className="text-lg font-bold text-accent-gold-foreground">Light & Dark</p>
                          </div>
                        </div>
                      </Card>
                    </div>

                    <div className="pt-4 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                      <span>Primitive path: <code className="font-mono text-foreground">src/components/ui/sidebar.tsx</code></span>
                      <Button variant="outline" size="sm" onClick={() => toast.info("Sidebar state toggled!")}>
                        Toggle Sidebar Action
                      </Button>
                    </div>
                  </div>
                </div>
              </SidebarProvider>
            </Card>
          </TabsContent>

          {/* TAB 1: FOUNDATIONS */}
          <TabsContent value="foundations" className="space-y-10">
            <section className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Palette className="h-5 w-5 text-primary" /> School ERP Brand Palette (OKLCH)
              </h2>
              <p className="text-sm text-muted-foreground">
                Tailored for educational software: Academic Royal Blue for trust and clarity, Scholastic Gold for honors and distinctions.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
                <div className="p-4 rounded-xl bg-card border border-border shadow-xs space-y-2">
                  <div className="h-12 rounded-lg bg-primary"></div>
                  <p className="text-xs font-semibold">Academic Primary</p>
                  <p className="text-[10px] text-muted-foreground font-mono">oklch(0.52 0.22 262)</p>
                </div>

                <div className="p-4 rounded-xl bg-card border border-border shadow-xs space-y-2">
                  <div className="h-12 rounded-lg bg-accent-gold"></div>
                  <p className="text-xs font-semibold">Scholastic Gold</p>
                  <p className="text-[10px] text-muted-foreground font-mono">oklch(0.75 0.18 75)</p>
                </div>

                <div className="p-4 rounded-xl bg-card border border-border shadow-xs space-y-2">
                  <div className="h-12 rounded-lg bg-background border border-border-strong"></div>
                  <p className="text-xs font-semibold">Background</p>
                  <p className="text-[10px] text-muted-foreground font-mono">--background</p>
                </div>

                <div className="p-4 rounded-xl bg-card border border-border shadow-xs space-y-2">
                  <div className="h-12 rounded-lg bg-surface border border-border"></div>
                  <p className="text-xs font-semibold">Surface Layer</p>
                  <p className="text-[10px] text-muted-foreground font-mono">--surface</p>
                </div>

                <div className="p-4 rounded-xl bg-card border border-border shadow-xs space-y-2">
                  <div className="h-12 rounded-lg bg-card border border-border"></div>
                  <p className="text-xs font-semibold">Card Layer</p>
                  <p className="text-[10px] text-muted-foreground font-mono">--card</p>
                </div>

                <div className="p-4 rounded-xl bg-card border border-border shadow-xs space-y-2">
                  <div className="h-12 rounded-lg bg-primary-subtle border border-primary/20"></div>
                  <p className="text-xs font-semibold">Primary Subtle</p>
                  <p className="text-[10px] text-muted-foreground font-mono">--primary-subtle</p>
                </div>
              </div>
            </section>

            <Separator />

            {/* Academic Attendance & Status Palette */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Academic Status & Attendance System</h2>
              <p className="text-sm text-muted-foreground">
                Tonal status tokens designed specifically for attendance tracking (Present, Late, Absent) and exam evaluation.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-success-subtle border border-success-border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-success-subtle-foreground flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-success" /> Present / Passed
                    </span>
                    <Badge variant="present">Present</Badge>
                  </div>
                  <p className="text-xs text-success-subtle-foreground/90">
                    Emerald tint: <code className="font-mono text-[11px]">--success-subtle</code>
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-warning-subtle border border-warning-border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-warning-subtle-foreground flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4 text-warning" /> Late / Pending Dues
                    </span>
                    <Badge variant="late">Late</Badge>
                  </div>
                  <p className="text-xs text-warning-subtle-foreground/90">
                    Amber tint: <code className="font-mono text-[11px]">--warning-subtle</code>
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-info-subtle border border-info-border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-info-subtle-foreground flex items-center gap-1.5">
                      <Info className="h-4 w-4 text-info" /> Circulars / Notices
                    </span>
                    <Badge variant="pending">Notice</Badge>
                  </div>
                  <p className="text-xs text-info-subtle-foreground/90">
                    Sky tint: <code className="font-mono text-[11px]">--info-subtle</code>
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-destructive-subtle border border-destructive-border space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-destructive-subtle-foreground flex items-center gap-1.5">
                      <XCircle className="h-4 w-4 text-destructive" /> Absent / Failed
                    </span>
                    <Badge variant="absent">Absent</Badge>
                  </div>
                  <p className="text-xs text-destructive-subtle-foreground/90">
                    Rose tint: <code className="font-mono text-[11px]">--destructive-subtle</code>
                  </p>
                </div>
              </div>
            </section>

            <Separator />

            {/* Typography Scale */}
            <section className="space-y-6">
              <h2 className="text-2xl font-bold tracking-tight">Academic Typography Hierarchy</h2>
              <div className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-2xs">
                <div>
                  <h1 className="text-3xl font-extrabold tracking-tight">Heading H1 — St. Xavier&apos;s International Academy</h1>
                  <p className="text-xs text-muted-foreground">3xl / 4xl / 5xl Extrabold</p>
                </div>
                <Separator />
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">Heading H2 — Annual Examination Tabulation Sheet (2025-2026)</h2>
                  <p className="text-xs text-muted-foreground">2xl / 3xl / 4xl Bold</p>
                </div>
                <Separator />
                <div>
                  <h3 className="text-xl font-semibold">Heading H3 — Class 10A Student Roster & Daily Attendance</h3>
                  <p className="text-xs text-muted-foreground">xl / 2xl Semibold</p>
                </div>
                <Separator />
                <div>
                  <p className="text-base text-foreground leading-relaxed">
                    Body Copy — High-density legibility for student profiles, parent details, address records, and administrative instructions.
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Metadata Caption — 12px secondary caption for Aadhaar number, Serial IDs, timestamps, and subtle table footnotes.
                  </p>
                </div>
              </div>
            </section>
          </TabsContent>

          {/* TAB 2: COMPONENTS */}
          <TabsContent value="components" className="space-y-10">
            <section className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Buttons & Micro-Interactions</h2>
              <div className="p-6 rounded-xl bg-card border border-border space-y-6 shadow-2xs">
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-muted-foreground">Standard Variants</h4>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button variant="default">Primary Royal Blue</Button>
                    <Button variant="gold" className="gap-2">
                      <Award className="h-4 w-4" /> Scholastic Gold
                    </Button>
                    <Button variant="secondary">Secondary</Button>
                    <Button variant="outline">Outline</Button>
                    <Button variant="ghost">Ghost</Button>
                    <Button variant="subtle">Subtle Primary</Button>
                    <Button variant="destructive">Destructive</Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-muted-foreground">Soft Academic Status Buttons</h4>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button variant="soft-success" className="gap-2">
                      <CheckCircle2 className="h-4 w-4" /> Mark Present
                    </Button>
                    <Button variant="soft-warning" className="gap-2">
                      <AlertTriangle className="h-4 w-4" /> Mark Late
                    </Button>
                    <Button variant="soft-info" className="gap-2">
                      <Info className="h-4 w-4" /> View Circular
                    </Button>
                    <Button variant="soft-destructive" className="gap-2">
                      <XCircle className="h-4 w-4" /> Mark Absent
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-muted-foreground">Sizes & Interactive Loading State</h4>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button size="xs">XS Size</Button>
                    <Button size="sm">SM Size</Button>
                    <Button size="default">Default</Button>
                    <Button size="lg">LG Size</Button>
                    <Button
                      variant="default"
                      onClick={handleSimulateAsyncAction}
                      disabled={isPending}
                      className="gap-2"
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Saving Student Record...
                        </>
                      ) : (
                        "Simulate Async Form Submission"
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </section>

            {/* Badges Showcase */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Badges & Status Tags</h2>
              <div className="p-6 rounded-xl bg-card border border-border space-y-4 shadow-2xs">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge variant="default">Primary</Badge>
                  <Badge variant="gold">Honor Roll</Badge>
                  <Badge variant="present">Present</Badge>
                  <Badge variant="late">Late</Badge>
                  <Badge variant="absent">Absent</Badge>
                  <Badge variant="pending">Pending Dues</Badge>
                  <Badge variant="soft-success">Soft Success</Badge>
                  <Badge variant="soft-warning">Soft Warning</Badge>
                  <Badge variant="soft-info">Soft Info</Badge>
                  <Badge variant="soft-destructive">Soft Destructive</Badge>
                </div>
              </div>
            </section>

            {/* Controls & Pickers */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Form Controls, Accordion & Calendar</h2>
              <div className="p-6 rounded-xl bg-card border border-border grid grid-cols-1 md:grid-cols-2 gap-8 shadow-2xs">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Student Name</label>
                    <Input placeholder="Enter student full name..." />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Academic Class</label>
                    <Select defaultValue="class-10a">
                      <SelectTrigger>
                        <SelectValue placeholder="Select class" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Secondary Section</SelectLabel>
                          <SelectItem value="class-10a">Class 10 - Section A</SelectItem>
                          <SelectItem value="class-10b">Class 10 - Section B</SelectItem>
                          <SelectItem value="class-9a">Class 9 - Section A</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <Checkbox id="terms" defaultChecked />
                    <label htmlFor="terms" className="text-sm font-medium leading-none cursor-pointer">
                      Send SMS notification to parent mobile number
                    </label>
                  </div>

                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface border border-border">
                    <div>
                      <p className="text-sm font-medium">Automatic Lock Attendance</p>
                      <p className="text-xs text-muted-foreground">Lock daily logs at 5:00 PM</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-sm font-medium text-foreground">Select Attendance Date</label>
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={setDate}
                    className="rounded-xl border border-border shadow-xs"
                  />
                </div>
              </div>
            </section>

            {/* Accordion Specimen */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Accordion & Collapsible Content</h2>
              <div className="p-6 rounded-xl bg-card border border-border shadow-2xs">
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="item-1">
                    <AccordionTrigger>What are the prerequisites for Class 11 Science admission?</AccordionTrigger>
                    <AccordionContent>
                      Students must achieve a minimum aggregate score of 75% in Class 10 Board Examinations with Science and Mathematics as core subjects.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="item-2">
                    <AccordionTrigger>How is class rank calculated in marks tabulation?</AccordionTrigger>
                    <AccordionContent>
                      Class rank is dynamically computed based on total marks obtained across all term examinations, sorted descending by percentage.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            </section>
          </TabsContent>

          {/* TAB 3: TOASTS */}
          <TabsContent value="toasts" className="space-y-10">
            <section className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight">Soft Academic Toast Feedback</h2>
              <p className="text-sm text-muted-foreground">
                Toasts automatically inherit soft status OKLCH theme tokens for non-intrusive administrative feedback.
              </p>

              <div className="p-6 rounded-xl bg-card border border-border grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 shadow-2xs">
                <Button
                  variant="outline"
                  onClick={() => toast("Standard system notice.")}
                >
                  Standard Toast
                </Button>

                <Button
                  variant="soft-success"
                  onClick={() =>
                    toast.success("Attendance logged successfully!", {
                      description: "28 students marked Present in Class 10A.",
                    })
                  }
                  className="gap-2"
                >
                  <CheckCircle2 className="h-4 w-4 text-success" /> Attendance Success
                </Button>

                <Button
                  variant="soft-info"
                  onClick={() =>
                    toast.info("Circular Published", {
                      description: "Sports Day Schedule sent to all parents.",
                    })
                  }
                  className="gap-2"
                >
                  <Info className="h-4 w-4 text-info" /> Circular Notice
                </Button>

                <Button
                  variant="soft-warning"
                  onClick={() =>
                    toast.warning("Pending Fee Alert", {
                      description: "5 students have overdue Q3 tuition fees.",
                    })
                  }
                  className="gap-2"
                >
                  <AlertTriangle className="h-4 w-4 text-warning" /> Fee Warning
                </Button>

                <Button
                  variant="soft-destructive"
                  onClick={() =>
                    toast.error("Database sync failed", {
                      description: "Unable to update student Aadhaar number.",
                    })
                  }
                  className="gap-2"
                >
                  <XCircle className="h-4 w-4 text-destructive" /> Error Toast
                </Button>

                <Button
                  variant="subtle"
                  onClick={triggerPromiseToast}
                  className="gap-2"
                >
                  <Loader2 className="h-4 w-4 animate-spin text-primary" /> Async Promise Toast
                </Button>
              </div>
            </section>
          </TabsContent>

          {/* TAB 4: SCHOOL ERP MODULES */}
          <TabsContent value="erp-modules" className="space-y-12">
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">1. High-Density Student Directory Table</h2>
                  <p className="text-sm text-muted-foreground">
                    Data-dense table pattern with roll numbers, Aadhaar IDs, attendance progress, status badges, and action dropdowns.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Input placeholder="Search by name or roll..." className="w-56" />
                  <Button variant="default" className="gap-2">
                    <Plus className="h-4 w-4" /> Add Student
                  </Button>
                </div>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Roll</TableHead>
                    <TableHead>Student Name & Details</TableHead>
                    <TableHead>Class & Section</TableHead>
                    <TableHead>Aadhaar / Reg ID</TableHead>
                    <TableHead>Today Status</TableHead>
                    <TableHead>Attendance %</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    { roll: "01", name: "Aarav Sharma", father: "Ramesh Sharma", class: "Class 10-A", adhaar: "9876-5432-1001", status: "present", rate: 98 },
                    { roll: "02", name: "Ananya Patel", father: "Vikram Patel", class: "Class 10-A", adhaar: "9876-5432-1002", status: "present", rate: 100 },
                    { roll: "03", name: "Rohan Verma", father: "Sunil Verma", class: "Class 10-A", adhaar: "9876-5432-1003", status: "late", rate: 86 },
                    { roll: "04", name: "Priya Singh", father: "Rajesh Singh", class: "Class 10-A", adhaar: "9876-5432-1004", status: "absent", rate: 74 },
                  ].map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-mono font-bold text-foreground">{row.roll}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="bg-primary-subtle text-primary font-bold">{row.name[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-semibold text-foreground">{row.name}</p>
                            <p className="text-xs text-muted-foreground">S/O {row.father}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{row.class}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{row.adhaar}</TableCell>
                      <TableCell>
                        <Badge variant={row.status as "present" | "late" | "absent" | "pending"}>{row.status.toUpperCase()}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 w-32">
                          <Progress value={row.rate} className="h-1.5" />
                          <span className="text-xs font-mono font-medium">{row.rate}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
