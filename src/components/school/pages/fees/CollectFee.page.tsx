"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/common/page-header";
import {
  CreditCard,
  Receipt,
  User,
  History,
  Loader2,
} from "lucide-react";
import { useClasses } from "@/features/class";
import {
  useStudentFeeDetails,
  useCollectFee,
  PaymentMode,
  StudentFeePaymentRecord,
} from "@/features/fees";
import { StudentSearchCombobox } from "@/components/common/StudentSearchCombobox";
import { StudentSearchResult } from "@/features/student";
import { useModal } from "@/stores/modal.store";
import { toast } from "sonner";

export default function CollectFeePage() {
  const searchParams = useSearchParams();
  const initialStudentId = searchParams.get("studentId") || "";
  const { openModal } = useModal();

  const [selectedStudentId, setSelectedStudentId] = useState<string>(initialStudentId);
  const [selectedClassId, setSelectedClassId] = useState("");

  const { data: classes = [] } = useClasses();

  // Fetch full fee ledger of chosen student
  const {
    data: feeDetails,
    isLoading: isDetailsLoading,
    refetch: refetchDetails,
  } = useStudentFeeDetails(selectedStudentId || null);

  const collectFee = useCollectFee();

  // Payment form state
  const [amount, setAmount] = useState<number | "">("");
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("cash");
  const [transactionRef, setTransactionRef] = useState("");
  const [remarks, setRemarks] = useState("");

  useEffect(() => {
    if (initialStudentId) {
      setSelectedStudentId(initialStudentId);
    }
  }, [initialStudentId]);

  useEffect(() => {
    if (feeDetails?.student?.class_id && !selectedClassId) {
      setSelectedClassId(feeDetails.student.class_id);
    }
  }, [feeDetails?.student?.class_id, selectedClassId]);

  const summary = feeDetails?.summary;
  const netDue = summary?.remainingDues || 0;
  const overdue = summary?.overdueDues || 0;
  const installments = useMemo(
    () => summary?.installments || [],
    [summary?.installments]
  );

  // Calculate live preview of FIFO allocation based on entered amount
  const liveAllocations = useMemo(() => {
    const entered = typeof amount === "number" ? amount : 0;
    if (entered <= 0 || !installments.length) return [];

    let remaining = entered;
    const preview: { name: string; period: string; allocated: number; total: number }[] = [];

    for (const inst of installments) {
      if (remaining <= 0) break;
      if (inst.remainingDue <= 0) continue;

      const toAlloc = Math.min(remaining, inst.remainingDue);
      preview.push({
        name: inst.name,
        period: inst.periodName,
        allocated: toAlloc,
        total: inst.amount,
      });
      remaining -= toAlloc;
    }

    if (remaining > 0) {
      preview.push({
        name: "Advance / General Balance",
        period: "Next Period",
        allocated: remaining,
        total: remaining,
      });
    }

    return preview;
  }, [amount, installments]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) {
      toast.error("Please select a student first");
      return;
    }

    const payAmt = Number(amount);
    if (!payAmt || payAmt <= 0) {
      toast.error("Please enter a valid payment amount");
      return;
    }

    collectFee.mutate(
      {
        studentId: selectedStudentId,
        amount: payAmt,
        paymentDate,
        paymentMode,
        transactionRef: transactionRef.trim() || undefined,
        remarks: remarks.trim() || undefined,
      },
      {
        onSuccess: (res: { data?: StudentFeePaymentRecord }) => {
          setAmount("");
          setTransactionRef("");
          setRemarks("");
          refetchDetails();

          // Automatically pop up receipt modal for immediate printing
          const createdPayment = res.data;
          if (createdPayment) {
            openModal("fee.receipt", {
              receiptNo: createdPayment.receiptNo,
              studentName: feeDetails?.student.name || "Student",
              rollnumber: feeDetails?.student.rollnumber,
              className: feeDetails?.student.class_name || "",
              amountPaid: createdPayment.amountPaid,
              paymentDate: new Date(createdPayment.paymentDate).toISOString().split("T")[0],
              paymentMode: createdPayment.paymentMode,
              transactionRef: createdPayment.transactionRef,
              allocatedBreakdown: createdPayment.allocatedBreakdown || [],
              collectedByName: "Account Staff",
              remarks: createdPayment.remarks,
              status: "completed",
            });
          }
        },
      }
    );
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @2xl/main:gap-2.5">
      <PageHeader
        title="Fee Collection Terminal (POS)"
        description="Record dated payments, partial collections with automatic FIFO fee breakdown"
      />

      {/* Student Selection Bar (Scalable for 10,000+ Students) */}
      <div className="p-2 @2xl/main:p-2.5 bg-surface rounded-xl border border-border-subtle shrink-0 flex flex-col @2xl/main:flex-row @2xl/main:items-center gap-2">
        <select
          value={selectedClassId}
          onChange={(e) => {
            setSelectedClassId(e.target.value);
            setSelectedStudentId("");
          }}
          className="h-10 text-xs bg-card border border-border-subtle rounded-xl px-3 text-foreground focus:ring-1 focus:ring-primary w-full @2xl/main:w-56 shrink-0"
        >
          <option value="">All Classes (School-wide)</option>
          {classes.map((c) => (
            <option key={c._id} value={c._id}>
              {c.class_name}
            </option>
          ))}
        </select>

        <div className="flex-1 min-w-0 w-full">
          <StudentSearchCombobox
            classId={selectedClassId || undefined}
            selectedStudentId={selectedStudentId}
            selectedStudentName={feeDetails?.student.name}
            selectedStudentDetails={feeDetails?.student}
            onSelect={(student: StudentSearchResult | null) => {
              setSelectedStudentId(student ? student._id : "");
              if (student?.class_id) {
                setSelectedClassId(student.class_id);
              }
            }}
            placeholder={
              selectedClassId
                ? `Search student in ${classes.find((c) => c._id === selectedClassId)?.class_name || "class"}...`
                : "Search student by name, roll no, or admission no..."
            }
          />
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 @4xl/main:grid-cols-12 gap-3 flex-1 min-h-0 overflow-y-auto @4xl/main:overflow-hidden pb-2 @4xl/main:pb-0">
        {/* Left Column: Student Account Ledger & Installment Status (7 Cols) */}
        <div className="@4xl/main:col-span-7 flex flex-col @4xl/main:h-full @4xl/main:min-h-0 @4xl/main:overflow-hidden gap-2">
          {!selectedStudentId ? (
            <Card className="flex-1 flex flex-col items-center justify-center p-6 @2xl/main:p-8 text-center bg-card border-dashed min-h-[200px]">
              <User className="w-12 h-12 text-muted-foreground/40 mb-3" />
              <h3 className="font-semibold text-sm text-foreground">No Student Selected</h3>
              <p className="text-xs text-muted-foreground max-w-xs mt-1">
                Select a student from the top bar to inspect their dues, installments, and payment history.
              </p>
            </Card>
          ) : isDetailsLoading ? (
            <Card className="flex-1 p-4 space-y-4 bg-card">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-48 w-full rounded-xl" />
            </Card>
          ) : feeDetails ? (
            <div className="flex flex-col @4xl/main:flex-1 @4xl/main:min-h-0 @4xl/main:overflow-hidden gap-2">
              {/* Profile & Summary Top Card */}
              <Card className="p-3 bg-card border-border-subtle shrink-0">
                <div className="flex flex-col @md/main:flex-row @md/main:items-start @md/main:justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-foreground truncate">
                      {feeDetails.student.name}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Class: <span className="text-foreground font-medium">{feeDetails.student.class_name}</span> • Roll: {feeDetails.student.rollnumber} • Reg: #{feeDetails.student.serialNumber}
                    </p>
                    {feeDetails.student.fatherName && (
                      <p className="text-[11px] text-muted-foreground">
                        S/D/O: {feeDetails.student.fatherName} • Ph: {feeDetails.student.mobileNumber}
                      </p>
                    )}
                  </div>
                  <div className="@md/main:text-right shrink-0">
                    <span className="text-[10px] text-muted-foreground block">Net Due</span>
                    <span className="text-base font-bold font-mono tabular-nums text-destructive">
                      ₹{netDue.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                {/* Metrics ribbon */}
                <div className="grid grid-cols-2 @md/main:grid-cols-4 gap-2.5 mt-3 pt-2.5 border-t border-border-subtle text-xs">
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Plan Fee</span>
                    <span className="font-mono tabular-nums font-medium text-foreground">
                      ₹{summary?.grossTotal.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Concession</span>
                    <span className="font-mono tabular-nums font-medium text-emerald-600 dark:text-emerald-400">
                      -₹{summary?.discountAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Total Paid</span>
                    <span className="font-mono tabular-nums font-medium text-emerald-600 dark:text-emerald-400">
                      ₹{summary?.totalPaid.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Overdue</span>
                    <span className="font-mono tabular-nums font-bold text-destructive">
                      ₹{overdue.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </Card>

              {/* Installment Breakdown Timeline */}
              <Card className="flex flex-col @4xl/main:flex-1 min-h-0 overflow-hidden bg-card border-border-subtle">
                <CardHeader className="p-3 pb-2 border-b border-border-subtle shrink-0">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Chronological Fee Schedule & Installments
                  </CardTitle>
                </CardHeader>
                <div className="max-h-[320px] @4xl/main:max-h-none @4xl/main:flex-1 min-h-0 overflow-y-auto p-2 space-y-1.5">
                  {installments.map((inst, idx: number) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg border border-border-subtle bg-surface/40 flex items-center justify-between gap-2 text-xs hover:bg-surface transition-colors"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-foreground">
                            {inst.name}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-medium">
                            ({inst.periodName})
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          Due: {inst.dueDate}
                        </p>
                      </div>

                      <div className="text-right space-y-0.5 shrink-0">
                        <div className="flex items-center justify-end gap-2">
                          <span className="font-mono tabular-nums text-xs font-semibold text-foreground">
                            ₹{inst.amount.toLocaleString("en-IN")}
                          </span>
                          {inst.status === "paid" ? (
                            <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none text-[9px] px-1.5 py-0">
                              Paid
                            </Badge>
                          ) : inst.status === "partial" ? (
                            <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-none text-[9px] px-1.5 py-0 tabular-nums">
                              Bal ₹{inst.remainingDue}
                            </Badge>
                          ) : (
                            <Badge className="bg-destructive/10 text-destructive border-none text-[9px] px-1.5 py-0">
                              Unpaid
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Past Receipts Section */}
              {feeDetails.payments && feeDetails.payments.length > 0 && (
                <Card className="p-2.5 bg-card border-border-subtle shrink-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1">
                      <History className="w-3 h-3 text-muted-foreground" />
                      Recent Receipts ({feeDetails.payments.length})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto py-1">
                    {feeDetails.payments.map((p: StudentFeePaymentRecord) => (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() =>
                          openModal("fee.receipt", {
                            receiptNo: p.receiptNo,
                            studentName: feeDetails.student.name,
                            rollnumber: feeDetails.student.rollnumber,
                            className: feeDetails.student.class_name,
                            amountPaid: p.amountPaid,
                            paymentDate: p.paymentDate,
                            paymentMode: p.paymentMode,
                            transactionRef: p.transactionRef,
                            allocatedBreakdown: p.allocatedBreakdown,
                            collectedByName: p.collectedByName || "Staff",
                            remarks: p.remarks,
                            status: p.status,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-border-subtle bg-surface text-left text-xs shrink-0 hover:border-primary transition-colors flex items-center gap-2"
                      >
                        <Receipt className="w-3.5 h-3.5 text-primary" />
                        <div>
                          <p className="font-mono font-semibold text-[11px] text-foreground">
                            {p.receiptNo}
                          </p>
                          <p className="text-[10px] text-muted-foreground tabular-nums">
                            ₹{p.amountPaid} • {p.paymentDate}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          ) : null}
        </div>

        {/* Right Column: Collection POS Terminal (5 Cols) */}
        <Card className="@4xl/main:col-span-5 flex flex-col @4xl/main:h-full @4xl/main:min-h-0 @4xl/main:overflow-hidden bg-card border-border-subtle">
          <CardHeader className="p-4 pb-3 border-b border-border-subtle shrink-0">
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-primary" />
              Collect Payment Entry
            </CardTitle>
          </CardHeader>

          <form onSubmit={handleSubmit} className="flex flex-col @4xl/main:flex-1 @4xl/main:min-h-0 @4xl/main:overflow-hidden">
            <div className="@4xl/main:flex-1 @4xl/main:overflow-y-auto p-4 space-y-4">
              {/* Payment Date */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  Payment Date
                </Label>
                <Input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="h-9 bg-surface text-xs font-mono w-full"
                  required
                />
              </div>

              {/* Amount Input & Quick Fill */}
              <div className="space-y-1.5">
                <div className="flex flex-col gap-1 @md/main:flex-row @md/main:items-center @md/main:justify-between">
                  <Label className="text-xs font-semibold text-foreground">
                    Collection Amount (₹)
                  </Label>
                  {netDue > 0 && (
                    <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5">
                      {overdue > 0 && (
                        <button
                          type="button"
                          onClick={() => setAmount(overdue)}
                          className="text-[10px] text-destructive hover:underline font-semibold tabular-nums"
                        >
                          Pay Overdue (₹{overdue})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setAmount(netDue)}
                        className="text-[10px] text-primary hover:underline font-semibold tabular-nums"
                      >
                        Pay Full Due (₹{netDue})
                      </button>
                    </div>
                  )}
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-sm font-bold text-muted-foreground">
                    ₹
                  </span>
                  <Input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Enter amount..."
                    value={amount}
                    onChange={(e) =>
                      setAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    className="h-10 pl-7 text-base font-bold font-mono tabular-nums bg-surface border-border-subtle focus-visible:ring-primary w-full"
                    required
                  />
                </div>
              </div>

              {/* Live FIFO Auto-Allocation Preview */}
              {liveAllocations.length > 0 && (
                <div className="p-3 rounded-xl bg-primary/5 border border-primary/20 space-y-2 text-xs">
                  <span className="font-semibold text-primary text-[11px] uppercase tracking-wider block">
                    Automated Chronological (FIFO) Allocation:
                  </span>
                  <div className="space-y-1">
                    {liveAllocations.map((alloc, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2 text-muted-foreground">
                        <span className="min-w-0 truncate">
                          {alloc.name} <span className="text-[10px]">({alloc.period})</span>
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-foreground shrink-0">
                          ₹{alloc.allocated.toLocaleString("en-IN")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Payment Mode */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  Payment Mode
                </Label>
                <div className="grid grid-cols-2 @md/main:grid-cols-3 gap-1.5">
                  {(["cash", "upi", "bank_transfer", "cheque", "card"] as PaymentMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentMode(mode)}
                      className={`h-8 px-2 rounded-lg text-xs font-medium border text-center capitalize transition-all ${
                        paymentMode === mode
                          ? "bg-primary text-primary-foreground border-primary font-bold shadow-2xs"
                          : "bg-surface text-muted-foreground border-border-subtle hover:bg-surface/80"
                      }`}
                    >
                      {mode.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>

              {/* Transaction Ref */}
              {paymentMode !== "cash" && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    Reference / Cheque / Txn ID
                  </Label>
                  <Input
                    placeholder="e.g. UPI Ref 93821034 / Cheque #000123"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    className="h-9 bg-surface text-xs font-mono w-full"
                  />
                </div>
              )}

              {/* Remarks */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  Remarks / Notes (Optional)
                </Label>
                <Input
                  placeholder="e.g. Paid by father in cash"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="h-9 bg-surface text-xs w-full"
                />
              </div>
            </div>

            {/* Bottom Submit Action */}
            <div className="p-4 border-t border-border-subtle bg-surface/50 shrink-0">
              <Button
                type="submit"
                className="w-full h-10 text-xs font-bold gap-2 tabular-nums"
                disabled={collectFee.isPending || !selectedStudentId || !amount}
              >
                {collectFee.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Recording Payment...
                  </>
                ) : (
                  <>
                    <Receipt className="w-4 h-4" />
                    Collect ₹{typeof amount === "number" ? amount.toLocaleString("en-IN") : "0"} & Issue Receipt
                  </>
                )}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
