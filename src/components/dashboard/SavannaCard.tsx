import React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Props = React.HTMLAttributes<HTMLDivElement> & {
  hoverable?: boolean;
  rounded?: "lg" | "xl";
};

/** Quiet panel surface used across the member and admin dashboards. */
const SavannaCard: React.FC<Props> = ({ className, hoverable = false, rounded = "xl", ...props }) => (
  <Card
    className={cn(
      "border border-border bg-card shadow-none transition-colors duration-fast hover:border-border",
      rounded === "xl" ? "rounded-xl" : "rounded-lg",
      hoverable && "hover:border-border-strong",
      className,
    )}
    {...props}
  />
);

export default SavannaCard;
