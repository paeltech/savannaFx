import React from "react";
import { CalendarDays } from "lucide-react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { offering } from "@/components/landing/content";
import SlidingTabs from "@/components/dashboard/SlidingTabs";
import { Reveal } from "@/components/dashboard/motion";
import { GridSkeleton, LoadError, SearchField } from "@/components/dashboard/ui";
import EventCard from "@/components/events/EventCard";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import FilterSaveBar from "@/components/forms/FilterSaveBar.tsx";
import { useEvents } from "@/hooks/use-member-data";
import { pluralize } from "@/utils/dashboard";

const { hero } = offering("events");

const CATEGORIES = ["Networking", "Workshop", "Webinar", "Conference", "Seminar", "Other"] as const;

const EventsPage: React.FC = () => {
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState<"all" | "Physical" | "Virtual" | "Hybrid">("all");
  const [pricingFilter, setPricingFilter] = React.useState<"all" | "Free" | "Paid">("all");
  const [categoryFilter, setCategoryFilter] = React.useState<"all" | (typeof CATEGORIES)[number]>("all");

  const { data: events, isLoading, isError, refetch } = useEvents();

  const filtered = React.useMemo(() => {
    if (!events) return [];

    return events.filter((e) => {
      const matchesSearch =
        e.title.toLowerCase().includes(search.toLowerCase()) ||
        e.description.toLowerCase().includes(search.toLowerCase()) ||
        e.organizer.toLowerCase().includes(search.toLowerCase());
      const matchesType = typeFilter === "all" ? true : e.type === typeFilter;
      const matchesPricing = pricingFilter === "all" ? true : e.price_type === pricingFilter;
      const matchesCategory = categoryFilter === "all" ? true : e.category === categoryFilter;
      return matchesSearch && matchesType && matchesPricing && matchesCategory;
    });
  }, [events, search, typeFilter, pricingFilter, categoryFilter]);

  const reset = () => {
    setSearch("");
    setTypeFilter("all");
    setPricingFilter("all");
    setCategoryFilter("all");
  };

  return (
    <DashboardLayout>
      <PageHeader
        eyebrow="Events"
        title={hero.title}
        description={hero.text}
      />

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center">
        <SlidingTabs
          kind="filter"
          label="Filter by format"
          value={typeFilter}
          onChange={setTypeFilter}
          className="self-start xl:self-auto"
          options={[
            { value: "all", label: "All" },
            { value: "Physical", label: "Physical" },
            { value: "Virtual", label: "Virtual" },
            { value: "Hybrid", label: "Hybrid" },
          ]}
        />
        <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-[1fr_auto_auto]">
          <SearchField value={search} onChange={setSearch} placeholder="Search events" className="col-span-2 sm:col-span-1" />
          <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v as typeof categoryFilter)}>
            <SelectTrigger aria-label="Category" className="border-border bg-card sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {CATEGORIES.map((category) => (
                <SelectItem key={category} value={category}>{category}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={pricingFilter} onValueChange={(v) => setPricingFilter(v as typeof pricingFilter)}>
            <SelectTrigger aria-label="Pricing" className="border-border bg-card sm:w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any price</SelectItem>
              <SelectItem value="Free">Free</SelectItem>
              <SelectItem value="Paid">Paid</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between">
        <p className="type-body-small text-muted-foreground" aria-live="polite">
          {events ? pluralize(filtered.length, "event") : ""}
        </p>
        <FilterSaveBar page="events" values={{ search, typeFilter, pricingFilter, categoryFilter }} />
      </div>

      {isLoading ? (
        <GridSkeleton />
      ) : isError && !events ? (
        <LoadError what="events" onRetry={() => refetch()} />
      ) : filtered.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((event, index) => (
            <Reveal key={event.id} index={index} className="h-full">
              <EventCard event={event} />
            </Reveal>
          ))}
        </div>
      ) : !events?.length ? (
        <EmptyState icon={CalendarDays} title="No events scheduled" description="New events will appear here once they are announced." />
      ) : (
        <EmptyState
          icon={CalendarDays}
          title="No events match"
          description="Try another search or clear your filters."
          action={<Button variant="outline" onClick={reset}>Clear filters</Button>}
        />
      )}
    </DashboardLayout>
  );
};

export default EventsPage;
