import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground shadow-2xs hover:bg-primary/90",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground shadow-2xs hover:bg-destructive/90",
        outline: "text-foreground border-border bg-background",
        gold: "border-transparent bg-accent-gold text-accent-gold-foreground font-semibold shadow-2xs",
        success:
          "border-transparent bg-success text-success-foreground shadow-2xs hover:bg-success/90",
        warning:
          "border-transparent bg-warning text-warning-foreground shadow-2xs hover:bg-warning/90",
        info: "border-transparent bg-info text-info-foreground shadow-2xs hover:bg-info/90",
        "soft-success":
          "border-success-border bg-success-subtle text-success-subtle-foreground",
        "soft-warning":
          "border-warning-border bg-warning-subtle text-warning-subtle-foreground",
        "soft-info":
          "border-info-border bg-info-subtle text-info-subtle-foreground",
        "soft-destructive":
          "border-destructive-border bg-destructive-subtle text-destructive-subtle-foreground",
        present:
          "border-success-border bg-success-subtle text-success-subtle-foreground font-semibold",
        late: "border-warning-border bg-warning-subtle text-warning-subtle-foreground font-semibold",
        absent:
          "border-destructive-border bg-destructive-subtle text-destructive-subtle-foreground font-semibold",
        pending:
          "border-info-border bg-info-subtle text-info-subtle-foreground font-semibold",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
