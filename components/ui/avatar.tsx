import * as React from "react";
import { cn } from "@/lib/utils";

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  initials: string;
  size?: "sm" | "md" | "lg";
}

export function Avatar({
  initials,
  size = "md",
  className,
  ...props
}: AvatarProps) {
  const sizeClass = {
    sm: "h-7 w-7 text-[11px]",
    md: "h-8 w-8 text-xs",
    lg: "h-10 w-10 text-sm",
  }[size];

  return (
    <div
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] font-medium text-[var(--text-primary)] select-none",
        sizeClass,
        className
      )}
      {...props}
    >
      {initials.slice(0, 2).toUpperCase()}
    </div>
  );
}
