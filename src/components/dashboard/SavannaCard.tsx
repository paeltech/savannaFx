"use client";

import React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Props = React.HTMLAttributes<HTMLDivElement> & {
  hoverable?: boolean;
  rounded?: "lg" | "xl";
};

const SavannaCard: React.FC<Props> = ({ className, hoverable = true, rounded = "xl", ...props }) => {
  const roundedClass = rounded === "xl" ? "rounded-xl" : "rounded-lg";
  return (
    <Card
      className={cn(
        // SavannaFX dark card style with enhanced mobile-friendly design
        "bg-card/95 border-border/50 backdrop-blur-sm",
        roundedClass,
        hoverable && "transition-all duration-300 hover:border-primary/40 hover:bg-surface-raised hover:shadow-lg hover:shadow-primary/5",
        className
      )}
      {...props}
    />
  );
};

export default SavannaCard;