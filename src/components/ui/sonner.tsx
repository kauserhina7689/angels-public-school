"use client";

import { useTheme } from "next-themes";
import { Toaster as SonnerToaster } from "sonner";

type ToasterProps = React.ComponentProps<typeof SonnerToaster>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <SonnerToaster
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-card group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg group-[.toaster]:rounded-lg font-sans",
          description: "group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground font-medium",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
          success:
            "group-[.toaster]:bg-success-subtle group-[.toaster]:text-success-subtle-foreground group-[.toaster]:border-success-border",
          error:
            "group-[.toaster]:bg-destructive-subtle group-[.toaster]:text-destructive-subtle-foreground group-[.toaster]:border-destructive-border",
          warning:
            "group-[.toaster]:bg-warning-subtle group-[.toaster]:text-warning-subtle-foreground group-[.toaster]:border-warning-border",
          info:
            "group-[.toaster]:bg-info-subtle group-[.toaster]:text-info-subtle-foreground group-[.toaster]:border-info-border",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
