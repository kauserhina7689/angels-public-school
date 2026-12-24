"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/common/page-header";
import {
  Printer,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  FileSpreadsheet,
  Award,
} from "lucide-react";
import {
  useStudentPortalFeeDetails,
  StudentFeePaymentRecord,
} from "@/features/fees";
import { useModal } from "@/stores/modal.store";

export default function StudentFeesPage() {
  const { openModal } = useModal();
  const { data: feeDetails, isLoading } = useStudentPortalFeeDetails();

  const summary = feeDetails?.summary;
  const installments = summary?.installments || [];
  const payments = feeDetails?.payments || [];

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @md/main:gap-2.5">
      <PageHeader
        title="Fee Statements & Payment History"
        description="View your session fee schedule, scholarships/concessions, installment dues, and receipts"
      />

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : !feeDetails ? (
        <Card className="flex-1 flex flex-col items-center justify-center p-8 @2xl/main:p-12 text-center bg-card">
          <IndianRupee className="w-12 h-12 text-muted-foreground/40 mb-3" />
          <h3 className="font-semibold text-sm text-foreground">Fee Record Unavailable</h3>
          <p className="text-xs text-muted-foreground max-w-sm mt-1">
            Fee structure has not been allocated for your current enrolled class yet.
          </p>
        </Card>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 @2xl/main:space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 @md/main:grid-cols-2 @4xl/main:grid-cols-4 gap-2 @md/main:gap-3">
            <Card className="p-3 bg-card border-border-subtle">
              <div className="flex items-center gap-2 mb-1 text-muted-foreground">
                <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                <span className="text-xs font-medium truncate">Annual Fee</span>
              </div>
              <span className="text-lg font-bold font-mono text-foreground">
                ₹{summary?.grossTotal.toLocaleString("en-IN")}
              </span>
            </Card>

            <Card className="p-3 bg-card border-border-subtle">
              <div className="flex items-center gap-2 mb-1 text-emerald-600">
                <Award className="w-3.5 h-3.5 shrink-0" />
                <span className="text-xs font-medium truncate">Scholarship / Concession</span>
              </div>
              <span className="text-lg font-bold font-mono text-emerald-600">
                ₹{summary?.discountAmount.toLocaleString("en-IN")}
              </span>
            </Card>

            <Card className="p-3 bg-card border-border-subtle">
              <div className="flex items-center gap-2 mb-1 text-emerald-600">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="text-xs font-medium truncate">Total Paid</span>
              </div>
              <span className="text-lg font-bold font-mono text-emerald-600">
                ₹{summary?.totalPaid.toLocaleString("en-IN")}
              </span>
            </Card>

            <Card className="p-3 bg-card border-border-subtle">
              <div className="flex items-center gap-2 mb-1 text-destructive">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="text-xs font-medium truncate">Net Due Balance</span>
              </div>
              <span className="text-lg font-bold font-mono text-destructive">
                ₹{summary?.remainingDues.toLocaleString("en-IN")}
              </span>
            </Card>
          </div>

          {/* Fee Schedule Installments */}
          <Card className="bg-card border-border-subtle overflow-hidden">
            <CardHeader className="p-4 pb-3 border-b border-border-subtle">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Fee Schedule & Installments
              </CardTitle>
            </CardHeader>
            <div className="p-3 @2xl/main:p-4 space-y-2">
              {installments.map((inst, idx: number) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-border-subtle bg-surface/40 flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-semibold text-foreground">{inst.name}</span>
                      <span className="text-[11px] text-muted-foreground">({inst.periodName})</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">Due by: {inst.dueDate}</p>
                  </div>

                  <div className="flex items-center justify-between @2xl/main:justify-end gap-3 shrink-0">
                    <span className="font-mono font-semibold text-foreground">
                      ₹{inst.amount.toLocaleString("en-IN")}
                    </span>
                    {inst.status === "paid" ? (
                      <Badge className="bg-emerald-500/10 text-emerald-600 border-none text-[10px]">
                        Paid
                      </Badge>
                    ) : inst.status === "partial" ? (
                      <Badge className="bg-amber-500/10 text-amber-600 border-none text-[10px]">
                        Bal ₹{inst.remainingDue}
                      </Badge>
                    ) : (
                      <Badge className="bg-destructive/10 text-destructive border-none text-[10px]">
                        Pending
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Payment Receipts Ledger */}
          <Card className="bg-card border-border-subtle overflow-hidden">
            <CardHeader className="p-4 pb-3 border-b border-border-subtle">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Past Payment Receipts ({payments.length})
              </CardTitle>
            </CardHeader>
            <div className="p-3 @2xl/main:p-4">
              {payments.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">
                  No payment receipts recorded for this session yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {payments.map((p: StudentFeePaymentRecord) => (
                    <div
                      key={p._id}
                      className="p-3 rounded-xl border border-border-subtle bg-surface/40 flex flex-col @2xl/main:flex-row @2xl/main:items-center justify-between gap-2.5 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-foreground">{p.receiptNo}</span>
                          <Badge variant="outline" className="text-[10px] uppercase">
                            {p.paymentMode}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground">Paid on {p.paymentDate}</p>
                      </div>

                      <div className="flex items-center justify-between @2xl/main:justify-end gap-3 shrink-0">
                        <span className="font-mono font-bold text-emerald-600">
                          ₹{p.amountPaid.toLocaleString("en-IN")}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs gap-1"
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
                        >
                          <Printer className="w-3 h-3" />
                          Receipt
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
