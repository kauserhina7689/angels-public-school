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

export default function FeeTransactionsPage() {
  const { openModal } = useModal();
  const { data: classes = [] } = useClasses();

  const [search, setSearch] = useState("");
  const [classId, setClassId] = useState("");
  const [paymentMode, setPaymentMode] = useState("");
  const [status, setStatus] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useFeeTransactions({
    classId: classId || undefined,
    paymentMode: paymentMode || undefined,
    status: status || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    search: search || undefined,
    page,
    limit: 20,
  });

  const transactions = data?.transactions || [];
  const totalCollected = data?.totalCollected || 0;
  const totalPages = data?.totalPages || 1;

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 sm:gap-2.5">
      <PageHeader
        title="Transactions Ledger"
        description="Audit log of all issued receipts, collection modes, staff attributions, and voided payments"
      />

      {/* Top Ledger Ribbon - Hidden on Mobile */}
      <div className="hidden sm:grid sm:grid-cols-2 gap-2 shrink-0">
        <Card className="p-2.5 bg-card border-border-subtle flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-primary-subtle text-primary">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] text-muted-foreground block font-medium">
                Total Valid Collections
              </span>
              <span className="text-base font-bold font-mono text-foreground">
                ₹{totalCollected.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
          <span className="text-xs text-muted-foreground">
            {data?.total || 0} total receipts
          </span>
        </Card>
      </div>

      {/* Filter and Date Bar */}
      <div className="p-2 sm:p-2.5 bg-surface rounded-xl border border-border-subtle shrink-0 flex flex-col md:flex-row md:items-center gap-2">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-0">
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

          {/* Mobile Filter Sheet */}
          <div className="sm:hidden flex items-center justify-end">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 px-2 text-xs">
                  <Filter className="w-3.5 h-3.5 mr-1" />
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

                  <div className="grid grid-cols-2 gap-2">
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

          {/* Desktop Inline Filters */}
          <div className="hidden sm:flex items-center gap-2 flex-wrap md:flex-nowrap">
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
              className="h-8 w-[110px] shrink-0 bg-card text-xs font-mono"
              placeholder="From Date"
            />

            <Input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="h-8 w-[110px] shrink-0 bg-card text-xs font-mono"
              placeholder="To Date"
            />
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <Card className="flex flex-col flex-1 min-h-0 overflow-hidden shadow-xs border-border-subtle bg-card">
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto">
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
                    <TableCell className="text-right font-mono text-xs font-bold text-foreground">
                      ₹{tx.amountPaid.toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {tx.collectedByName}
                    </TableCell>
                    <TableCell className="text-center">
                      {tx.status === "completed" ? (
                        <Badge className="bg-emerald-500/10 text-emerald-600 border-none text-[10px]">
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
          <div className="p-2.5 border-t border-border-subtle bg-surface/50 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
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
