import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function Card({ interactive = false, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-light-outline-variant bg-light-surface-container-lowest",
        interactive &&
          "transition-shadow duration-150 ease-out hover:shadow-[0_8px_24px_rgba(23,23,23,0.06)]",
        className,
      )}
      {...props}
    />
  );
}
