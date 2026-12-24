"use client";

import React, { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common/page-header";
import {
  Search,
  Receipt,
  Printer,
  Ban,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Filter,
} from "lucide-react";
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useClasses } from "@/features/class";
import {
  useFeeTransactions,
  FeeTransactionItem,
} from "@/features/fees";
import { useModal } from "@/stores/modal.store";
import { useUrlFilters } from "@/hooks/use-url-filters";

const FEE_TX_FILTER_DEFAULTS = {
  search: "",
  classId: "",
  paymentMode: "",
  status: "",
  startDate: "",
  endDate: "",
  page: "1",
};

export default function FeeTransactionsPage() {
  const { openModal } = useModal();
  const { data: classes = [] } = useClasses();
  const { filters, setFilters } = useUrlFilters(FEE_TX_FILTER_DEFAULTS);

  const [search, setSearch] = useState(filters.search);
  const classId = filters.classId;
  const paymentMode = filters.paymentMode;
  const status = filters.status;
  const startDate = filters.startDate;
  const endDate = filters.endDate;
  const page = Math.max(1, parseInt(filters.page, 10) || 1);

  const setClassId = (val: string) => setFilters({ classId: val, page: "1" });
  const setPaymentMode = (val: string) => setFilters({ paymentMode: val, page: "1" });
  const setStatus = (val: string) => setFilters({ status: val, page: "1" });
  const setStartDate = (val: string) => setFilters({ startDate: val, page: "1" });
  const setEndDate = (val: string) => setFilters({ endDate: val, page: "1" });
  const setPage = (val: number | ((prev: number) => number)) => {
    const next = typeof val === "function" ? val(page) : val;
    setFilters({ page: String(Math.max(1, next)) });
  };

  React.useEffect(() => {
    setSearch(filters.search);
  }, [filters.search]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (search !== filters.search) {
        setFilters({ search, page: "1" });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [search, filters.search, setFilters]);

  const { data, isLoading } = useFeeTransactions({
    classId: classId || undefined,
    paymentMode: paymentMode || undefined,
    status: status || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    search: filters.search || undefined,
    page,
    limit: 20,
  });

  const transactions = data?.transactions || [];
  const totalCollected = data?.totalCollected || 0;
  const totalPages = data?.totalPages || 1;

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @2xl/main:gap-2.5">
      <PageHeader
        title="Transactions Ledger"
        description="Audit log of all issued receipts, collection modes, staff attributions, and voided payments"
      />

      {/* Top Ledger Summary */}
      <div className="grid grid-cols-1 @md/main:grid-cols-2 gap-1.5 @2xl/main:gap-2 shrink-0">
        <Card className="p-2 @2xl/main:p-2.5 bg-card border-border-subtle shadow-2xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-lg bg-primary-subtle text-primary shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] @2xl/main:text-xs text-muted-foreground block font-medium truncate">
                Total Valid Collections
              </span>
              <span className="text-sm @2xl/main:text-base font-bold font-mono tabular-nums text-foreground">
                ₹{totalCollected.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-2 @2xl/main:p-2.5 bg-card border-border-subtle shadow-2xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
              <Receipt className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] @2xl/main:text-xs text-muted-foreground block font-medium truncate">
                Total Receipts
              </span>
              <span className="text-sm @2xl/main:text-base font-bold font-mono tabular-nums text-foreground">
                {data?.total || 0}
              </span>
            </div>
          </div>
          <span className="text-[11px] text-muted-foreground shrink-0 tabular-nums">
            Page {page} / {totalPages}
          </span>
        </Card>
      </div>

      {/* Filter and Date Bar */}
      <div className="p-2 @2xl/main:p-2.5 bg-surface rounded-xl border border-border-subtle shrink-0 flex flex-col @2xl/main:flex-row @2xl/main:items-center gap-2">
        <div className="flex flex-col @2xl/main:flex-row items-stretch @2xl/main:items-center gap-2 flex-1 min-w-0 flex-wrap">
          <div className="relative flex-1 min-w-0 @2xl/main:min-w-[180px]">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search receipt #, student..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-8 h-8 bg-card border-border-subtle text-xs w-full"
            />
          </div>

          {/* Narrow Container Filter Sheet */}
          <div className="@2xl/main:hidden flex items-center justify-end">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs w-full @md/main:w-auto">
                  <Filter className="w-3.5 h-3.5 mr-1.5" />
                  Filters
                </Button>
              </SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh] overflow-y-auto">
                <SheetHeader className="mb-4">
                  <SheetTitle className="text-left">Filters</SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-muted-foreground">Class</label>
                    <select
                      value={classId}
                      onChange={(e) => {
                        setClassId(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 text-xs bg-card border border-border-subtle rounded-lg px-2.5 text-foreground w-full"
                    >
                      <option value="">All Classes</option>
                      {classes.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.class_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-muted-foreground">Payment Mode</label>
                    <select
                      value={paymentMode}
                      onChange={(e) => {
                        setPaymentMode(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 text-xs bg-card border border-border-subtle rounded-lg px-2.5 text-foreground w-full"
                    >
                      <option value="">All Modes</option>
                      <option value="cash">Cash</option>
                      <option value="upi">UPI</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="cheque">Cheque</option>
                      <option value="card">Card</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-muted-foreground">Status</label>
                    <select
                      value={status}
                      onChange={(e) => {
                        setStatus(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 text-xs bg-card border border-border-subtle rounded-lg px-2.5 text-foreground w-full"
                    >
                      <option value="">All Status</option>
                      <option value="completed">Completed</option>
                      <option value="void">Void / Cancelled</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 @md/main:grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-muted-foreground">From</label>
                      <Input
                        type="date"
                        value={startDate}
                        onChange={(e) => {
                          setStartDate(e.target.value);
                          setPage(1);
                        }}
                        className="h-9 bg-card text-xs font-mono w-full"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-muted-foreground">To</label>
                      <Input
                        type="date"
                        value={endDate}
                        onChange={(e) => {
                          setEndDate(e.target.value);
                          setPage(1);
                        }}
                        className="h-9 bg-card text-xs font-mono w-full"
                      />
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Inline Filters */}
          <div className="hidden @2xl/main:flex items-center gap-2 flex-wrap">
            <select
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value);
                setPage(1);
              }}
              className="h-8 text-xs bg-card border border-border-subtle rounded-lg px-2 text-foreground shrink-0"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.class_name}
                </option>
              ))}
            </select>

            <select
              value={paymentMode}
              onChange={(e) => {
                setPaymentMode(e.target.value);
                setPage(1);
              }}
              className="h-8 text-xs bg-card border border-border-subtle rounded-lg px-2 text-foreground shrink-0"
            >
              <option value="">All Modes</option>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cheque">Cheque</option>
              <option value="card">Card</option>
            </select>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="h-8 text-xs bg-card border border-border-subtle rounded-lg px-2 text-foreground shrink-0"
            >
              <option value="">All Status</option>
              <option value="completed">Completed</option>
              <option value="void">Void / Cancelled</option>
            </select>

            <Input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="h-8 w-full @2xl/main:w-[132px] shrink-0 bg-card text-xs font-mono"
              aria-label="From date"
            />

            <Input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="h-8 w-full @2xl/main:w-[132px] shrink-0 bg-card text-xs font-mono"
              aria-label="To date"
            />
          </div>
        </div>
      </div>

      {/* Transactions Content */}
      <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs border-border-subtle bg-card">
        {/* Stacked Cards (< @4xl/main) */}
        <div className="@4xl/main:hidden flex-1 min-h-0 overflow-y-auto divide-y divide-border-subtle">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="p-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-5 w-16" />
                </div>
                <Skeleton className="h-4 w-40" />
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-4 w-16" />
                </div>
              </div>
            ))
          ) : transactions.length === 0 ? (
            <div className="text-center py-12 px-4 text-muted-foreground">
              <Receipt className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
              <p className="font-semibold text-foreground text-sm">No transactions found</p>
              <p className="text-xs text-muted-foreground mt-1">
                Try clearing filters or recording a new fee collection.
              </p>
            </div>
          ) : (
            transactions.map((tx: FeeTransactionItem) => (
              <div key={tx._id} className="p-3 space-y-2 hover:bg-surface/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-foreground truncate">
                      {tx.receiptNo}
                    </p>
                    <p className="text-xs font-semibold text-foreground truncate mt-0.5">
                      {tx.studentName}
                      {tx.rollnumber ? (
                        <span className="text-[11px] font-normal text-muted-foreground">
                          {" "}• Roll: {tx.rollnumber}
                        </span>
                      ) : null}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {tx.className} • By {tx.collectedByName}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <p className="font-mono tabular-nums text-sm font-bold text-foreground">
                      ₹{tx.amountPaid.toLocaleString("en-IN")}
                    </p>
                    {tx.status === "completed" ? (
                      <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none text-[10px]">
                        Completed
                      </Badge>
                    ) : (
                      <Badge className="bg-destructive/10 text-destructive border-none text-[10px]" title={tx.voidReason}>
                        Void
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Badge variant="outline" className="text-[10px] uppercase font-mono">
                      {tx.paymentMode}
                    </Badge>
                    <span className="font-mono">{tx.paymentDate}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 px-2 text-xs gap-1"
                      onClick={() =>
                        openModal("fee.receipt", {
                          receiptNo: tx.receiptNo,
                          studentName: tx.studentName,
                          rollnumber: tx.rollnumber,
                          className: tx.className,
                          amountPaid: tx.amountPaid,
                          paymentDate: tx.paymentDate,
                          paymentMode: tx.paymentMode,
                          transactionRef: tx.transactionRef,
                          allocatedBreakdown: tx.allocatedBreakdown,
                          collectedByName: tx.collectedByName,
                          remarks: tx.remarks,
                          status: tx.status,
                        })
                      }
                    >
                      <Printer className="w-3 h-3" />
                      Receipt
                    </Button>
                    {tx.status === "completed" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-destructive hover:text-destructive gap-1"
                        onClick={() =>
                          openModal("fee.void", {
                            paymentId: tx._id,
                            receiptNo: tx.receiptNo,
                            amountPaid: tx.amountPaid,
                          })
                        }
                      >
                        <Ban className="w-3 h-3" />
                        Void
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Data Table (>= @4xl/main) */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Fee transactions ledger"
          className="hidden @4xl/main:block flex-1 min-h-0 overflow-y-auto overflow-x-auto"
        >
          <Table>
            <TableHeader className="bg-surface/95 backdrop-blur-xs sticky top-0 z-10">
              <TableRow>
                <TableHead className="min-w-[130px]">Receipt No</TableHead>
                <TableHead className="min-w-[160px]">Student</TableHead>
                <TableHead className="min-w-[100px]">Class</TableHead>
                <TableHead className="min-w-[100px]">Date</TableHead>
                <TableHead className="min-w-[90px]">Mode</TableHead>
                <TableHead className="min-w-[100px] text-right">Amount (₹)</TableHead>
                <TableHead className="min-w-[120px]">Collected By</TableHead>
                <TableHead className="min-w-[90px] text-center">Status</TableHead>
                <TableHead className="text-right min-w-[120px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <TableRow key={idx}>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16 mx-auto" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-7 w-20 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : transactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                    <Receipt className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                    <p className="font-semibold text-foreground text-sm">No transactions found</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Try clearing filters or recording a new fee collection.
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                transactions.map((tx: FeeTransactionItem) => (
                  <TableRow key={tx._id} className="hover:bg-surface/50">
                    <TableCell className="font-mono text-xs font-bold text-foreground">
                      {tx.receiptNo}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold text-xs text-foreground">
                          {tx.studentName}
                        </span>
                        {tx.rollnumber && (
                          <span className="text-[10px] text-muted-foreground">
                            Roll: {tx.rollnumber}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {tx.className}
                    </TableCell>
                    <TableCell className="text-xs text-foreground font-mono">
                      {tx.paymentDate}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] uppercase font-mono">
                        {tx.paymentMode}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums text-xs font-bold text-foreground">
                      ₹{tx.amountPaid.toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {tx.collectedByName}
                    </TableCell>
                    <TableCell className="text-center">
                      {tx.status === "completed" ? (
                        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none text-[10px]">
                          Completed
                        </Badge>
                      ) : (
                        <Badge className="bg-destructive/10 text-destructive border-none text-[10px]" title={tx.voidReason}>
                          Void
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs gap-1"
                          onClick={() =>
                            openModal("fee.receipt", {
                              receiptNo: tx.receiptNo,
                              studentName: tx.studentName,
                              rollnumber: tx.rollnumber,
                              className: tx.className,
                              amountPaid: tx.amountPaid,
                              paymentDate: tx.paymentDate,
                              paymentMode: tx.paymentMode,
                              transactionRef: tx.transactionRef,
                              allocatedBreakdown: tx.allocatedBreakdown,
                              collectedByName: tx.collectedByName,
                              remarks: tx.remarks,
                              status: tx.status,
                            })
                          }
                        >
                          <Printer className="w-3 h-3" />
                          Receipt
                        </Button>
                        {tx.status === "completed" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs text-destructive hover:text-destructive gap-1"
                            onClick={() =>
                              openModal("fee.void", {
                                paymentId: tx._id,
                                receiptNo: tx.receiptNo,
                                amountPaid: tx.amountPaid,
                              })
                            }
                          >
                            <Ban className="w-3 h-3" />
                            Void
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-2.5 border-t border-border-subtle bg-surface/50 flex items-center justify-between text-xs shrink-0">
            <span className="text-muted-foreground tabular-nums">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 w-7 p-0"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
