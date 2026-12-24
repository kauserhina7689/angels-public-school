import React, { memo } from "react";
import { TableRow, TableCell } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { AlertTriangle } from "lucide-react";
import { StudentPromotionDraftState, PromotionAction } from "@/features/rollover";

export interface StudentPromotionRowProps {
  draft: StudentPromotionDraftState;
  isSelected: boolean;
  isDuplicate: boolean;
  isCrossClassDuplicate: boolean;
  availableTargetClasses: { id: string; name: string }[];
  targetSessionName: string;
  onUpdate: (studentId: string, patch: Partial<StudentPromotionDraftState>) => void;
  onToggle: (studentId: string, checked: boolean) => void;
}

export const StudentPromotionRow = memo(({
  draft,
  isSelected,
  isDuplicate,
  isCrossClassDuplicate,
  availableTargetClasses,
  targetSessionName,
  onUpdate,
  onToggle,
}: StudentPromotionRowProps) => {
  const isEnrolling = ["promote", "repeat", "jump"].includes(draft.action);
  const hasDuplicateWarning = isDuplicate || isCrossClassDuplicate;

  return (
    <TableRow
      className={`
        ${isSelected ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-surface/50"} 
        ${
          isDuplicate
            ? "bg-destructive/10 hover:bg-destructive/15 border-l-2 border-destructive"
            : isCrossClassDuplicate
            ? "bg-amber-500/10 hover:bg-amber-500/15 border-l-2 border-amber-500"
            : "border-l-2 border-transparent"
        }
      `}
    >
      <TableCell className="text-center">
        <Checkbox
          checked={isSelected}
          onCheckedChange={(c) => onToggle(draft.studentId, !!c)}
        />
      </TableCell>
      <TableCell className="text-center font-bold text-xs text-muted-foreground">
        {draft.currentRollNumber}
      </TableCell>

      <TableCell>
        <div className="flex items-center gap-2">
          <Avatar className="h-7 w-7 rounded-md">
            <AvatarImage src={draft.image_url} alt={draft.name || "Student"} />
            <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
              {(draft.name || "?").charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
              {draft.name}
              {draft.isAlreadyEnrolled && (
                <Badge variant="outline" className="text-[9px] px-1 py-0 bg-blue-50 text-blue-700 border-blue-200">
                  Already Enrolled in {targetSessionName}
                </Badge>
              )}
            </div>
            <div className="text-[10px] text-muted-foreground">
              S/O: {draft.fatherName || "—"} | S.No: {draft.serialNumber}
            </div>
          </div>
        </div>
      </TableCell>

      {/* Action Selection */}
      <TableCell>
        <Select
          value={draft.action}
          onValueChange={(val: PromotionAction) =>
            onUpdate(draft.studentId, { action: val })
          }
        >
          <SelectTrigger className="h-7 text-xs bg-surface border-border-subtle font-medium">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="promote" className="text-xs text-success">
              🟢 Promote
            </SelectItem>
            <SelectItem value="repeat" className="text-xs text-accent-gold">
              🟡 Repeat Class
            </SelectItem>
            <SelectItem value="jump" className="text-xs text-info">
              🔵 Class Jump
            </SelectItem>
            <SelectItem value="passed_out" className="text-xs text-purple-600">
              🟣 Passed Out
            </SelectItem>
            <SelectItem value="left_school" className="text-xs text-destructive">
              🔴 Left School / TC
            </SelectItem>
          </SelectContent>
        </Select>
      </TableCell>

      {/* Target Class Selection */}
      <TableCell>
        {isEnrolling ? (
          <Select
            value={draft.targetClassId}
            onValueChange={(val) =>
              onUpdate(draft.studentId, { targetClassId: val })
            }
          >
            <SelectTrigger className="h-7 text-xs bg-surface border-border-subtle">
              <SelectValue placeholder="Pick Class" />
            </SelectTrigger>
            <SelectContent>
              {availableTargetClasses.map((c) => (
                <SelectItem
                  key={c.id}
                  value={c.id}
                  className="text-xs"
                >
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span className="text-xs text-muted-foreground italic px-2">—</span>
        )}
      </TableCell>

      {/* New Roll Number Input */}
      <TableCell>
        {isEnrolling ? (
          <div className="relative">
            <Input
              value={draft.newRollNumber}
              onChange={(e) =>
                onUpdate(draft.studentId, {
                  newRollNumber: e.target.value,
                })
              }
              className={`h-7 text-xs font-bold text-center px-1 ${
                isDuplicate
                  ? "border-destructive focus-visible:ring-destructive bg-destructive/10"
                  : isCrossClassDuplicate
                  ? "border-amber-500 focus-visible:ring-amber-500 bg-amber-500/10"
                  : "bg-surface border-border-subtle"
              }`}
            />
            {hasDuplicateWarning && (
              <span
                title={
                  isDuplicate
                    ? "Duplicate roll number in target class"
                    : "Roll number is used by another class targeting the same target class"
                }
                className={`absolute -right-2 -top-1 ${
                  isDuplicate ? "text-destructive" : "text-amber-500"
                }`}
              >
                <AlertTriangle
                  className={`w-3.5 h-3.5 ${
                    isDuplicate ? "fill-destructive" : "fill-amber-500"
                  } text-white`}
                />
              </span>
            )}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground italic px-2">—</span>
        )}
      </TableCell>

      {/* Remarks */}
      <TableCell>
        <Input
          placeholder="Optional notes..."
          value={draft.remarks}
          onChange={(e) =>
            onUpdate(draft.studentId, { remarks: e.target.value })
          }
          className="h-7 text-xs bg-surface border-border-subtle"
        />
      </TableCell>
    </TableRow>
  );
});

StudentPromotionRow.displayName = "StudentPromotionRow";
