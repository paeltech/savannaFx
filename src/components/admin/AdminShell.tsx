import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Lightbulb, LineChart, Plus, Signal } from "lucide-react";
import ShieldContour from "@/components/brand/ShieldContour";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MEMBER_APP_HREF } from "@/lib/member-view";

const createLinks = [
  { label: "Signal", icon: Signal, to: "/admin/signals?new=1" },
  { label: "Trade analysis", icon: LineChart, to: "/admin/trade-analyses?new=1" },
  { label: "Event", icon: CalendarDays, to: "/admin/events?new=1" },
  { label: "Tip or quote", icon: Lightbulb, to: "/admin/tips?new=1" },
];

export const CreateMenu = () => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant="outline" size="sm" aria-label="Create" className="mr-1 border-border bg-card px-2.5 sm:px-3">
        <Plus aria-hidden="true" className="text-primary" />
        <span className="hidden sm:inline">Create</span>
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" sideOffset={8} collisionPadding={12} className="w-52 rounded-xl p-1.5 shadow-xl">
      {createLinks.map(({ label, icon: Icon, to }) => (
        <DropdownMenuItem key={to} asChild className="min-h-10 cursor-pointer gap-3 rounded-md px-3">
          <Link to={to}>
            <Icon aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
            {label}
          </Link>
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);

export const MemberAppCard = ({ onNavigate }: { onNavigate?: () => void }) => (
  <div className="p-3">
    <a
      href={MEMBER_APP_HREF}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onNavigate}
      className="group relative isolate block overflow-hidden rounded-lg border border-border bg-card p-4 transition-colors hover:border-border-strong"
    >
      <ShieldContour
        className="absolute inset-0 -z-10 [mask-image:linear-gradient(to_left,black,transparent_70%)]"
        centerX={1}
        centerY={1}
        innerSize={50}
        spacing={22}
        strokeWidth={1.2}
        opacityRange={[0.6, 0.15]}
      />
      <span className="type-label flex items-center justify-between text-foreground group-hover:text-primary">
        Open member app
        <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-primary" />
      </span>
      <span className="type-caption mt-1 block text-muted-foreground">See what members see</span>
    </a>
  </div>
);
