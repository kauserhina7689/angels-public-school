"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/common/page-header";
import { Layers, Plus, Edit2, Trash2 } from "lucide-react";
import {
  useFeeStructures,
  useDeleteFeeStructure,
  FeeStructure,
} from "@/features/fees";
import { useModal } from "@/stores/modal.store";

export default function FeeStructuresPage() {
  const { openModal } = useModal();
  const { data: structures = [], isLoading } = useFeeStructures();
  const deleteStructure = useDeleteFeeStructure();

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete fee structure "${name}"?`)) {
      deleteStructure.mutate(id);
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden gap-2 @2xl/main:gap-2.5">
      <PageHeader
        title="Fee Structure Plans"
        description="Configure annual tuition, admission, exam and recurring fee schedules mapped to classes"
      >
        <Button
          size="sm"
          className="h-8 text-xs gap-1.5"
          onClick={() => openModal("fee.structure.upsert", {})}
        >
          <Plus className="w-3.5 h-3.5" />
          Create Fee Structure
        </Button>
      </PageHeader>

      {/* Main Structures Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {isLoading ? (
          <div className="grid grid-cols-1 @2xl/main:grid-cols-2 @6xl/main:grid-cols-3 gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="p-4 space-y-3 bg-card">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </Card>
            ))}
          </div>
        ) : structures.length === 0 ? (
          <Card className="flex flex-col items-center justify-center p-8 @2xl/main:p-12 text-center bg-card border-dashed">
            <Layers className="w-12 h-12 text-muted-foreground/40 mb-3" />
            <h3 className="font-semibold text-sm text-foreground">No Fee Structures Created</h3>
            <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4">
              Define your first fee structure to set up automated tuition and heads for this academic session.
            </p>
            <Button
              size="sm"
              className="h-8 text-xs gap-1.5"
              onClick={() => openModal("fee.structure.upsert", {})}
            >
              <Plus className="w-3.5 h-3.5" />
              Create Fee Structure
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 @2xl/main:grid-cols-2 @6xl/main:grid-cols-3 gap-3 pb-3">
            {structures.map((st: FeeStructure) => {
              const assignedClasses = st.class_ids || [];

              return (
                <Card
                  key={st._id}
                  className="border-border-subtle bg-card hover:border-border hover:shadow-xs transition-all flex flex-col justify-between overflow-hidden"
                >
                  <div className="p-3.5 @2xl/main:p-4 space-y-3">
                    <div className="flex flex-col @md/main:flex-row @md/main:items-start @md/main:justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-foreground break-words">{st.name}</h3>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {assignedClasses.length} assigned class{assignedClasses.length === 1 ? "" : "es"}
                        </p>
                      </div>
                      <div className="@md/main:text-right shrink-0">
                        <span className="text-[10px] text-muted-foreground block">Annual Total</span>
                        <span className="font-mono tabular-nums text-sm font-bold text-primary">
                          ₹{st.totalAnnualAmount?.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    {/* Classes tag cloud */}
                    <div className="flex flex-wrap gap-1">
                      {assignedClasses.map((c: string | { _id: string; class_name?: string }) => {
                        const id = typeof c === "string" ? c : c._id;
                        const label = typeof c === "object" && c.class_name ? c.class_name : "Class";
                        return (
                          <Badge
                            key={id}
                            variant="secondary"
                            className="text-[10px] font-normal px-2 py-0.5 bg-surface text-foreground"
                          >
                            {label}
                          </Badge>
                        );
                      })}
                    </div>

                    {/* Heads Breakdown Table */}
                    <div className="border border-border-subtle rounded-lg overflow-hidden bg-surface/50">
                      <div className="p-2 bg-surface border-b border-border-subtle flex items-center justify-between gap-2 text-[11px] font-semibold text-muted-foreground">
                        <span>Fee Head</span>
                        <span className="shrink-0">Amount / Freq</span>
                      </div>
                      <div className="divide-y divide-border-subtle/50 text-xs">
                        {st.fee_heads.map((head, idx) => (
                          <div
                            key={idx}
                            className="p-2 flex items-center justify-between gap-2 text-muted-foreground hover:text-foreground"
                          >
                            <span className="font-medium min-w-0 truncate">{head.name}</span>
                            <span className="font-mono tabular-nums font-medium text-foreground text-[11px] shrink-0">
                              ₹{head.amount.toLocaleString("en-IN")} ({head.frequency.replace("_", " ")})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-3 border-t border-border-subtle bg-surface/30 flex items-center justify-end gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => openModal("fee.structure.upsert", { structure: st })}
                    >
                      <Edit2 className="w-3 h-3" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-destructive hover:text-destructive gap-1"
                      onClick={() => handleDelete(st._id, st.name)}
                      disabled={deleteStructure.isPending}
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
