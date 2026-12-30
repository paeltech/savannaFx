import { useId, useRef, type KeyboardEvent } from "react";
import { motion } from "framer-motion";
import { spring } from "@/lib/animations";
import { cn } from "@/lib/utils";

export interface TabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface SlidingTabsProps<T extends string> {
  options: TabOption<NoInfer<T>>[];
  value: T;
  onChange: (value: NoInfer<T>) => void;
  label: string;
  /** "tabs" switches views; "filter" narrows a list. */
  kind?: "tabs" | "filter";
  className?: string;
}

/** Segmented control with an indicator that slides to the selected option. */
function SlidingTabs<T extends string>({ options, value, onChange, label, kind = "tabs", className }: SlidingTabsProps<T>) {
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const isTabs = kind === "tabs";

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + options.length) % options.length;
    onChange(options[next].value);
    listRef.current?.querySelectorAll("button")[next]?.focus();
  };

  return (
    <div
      ref={listRef}
      role={isTabs ? "tablist" : "radiogroup"}
      aria-label={label}
      className={cn(
        "inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-border bg-card p-1 [scrollbar-width:none]",
        className,
      )}
    >
      {options.map((option, index) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role={isTabs ? "tab" : "radio"}
            aria-selected={isTabs ? active : undefined}
            aria-checked={isTabs ? undefined : active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              "relative flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-sm px-3 text-sm transition-colors focus-visible:outline-offset-[-2px]",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId={`tab-${id}`}
                transition={spring("snappy")}
                className="absolute inset-0 rounded-sm bg-secondary"
              />
            )}
            <span className="relative">{option.label}</span>
            {option.count !== undefined && (
              <span className={cn("relative text-xs tabular-nums", active ? "text-primary" : "text-foreground-subtle")}>
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default SlidingTabs;
