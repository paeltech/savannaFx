import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarClock, MapPin } from "lucide-react";
import { AnimatedBar } from "@/components/dashboard/motion";
import { PatternCover, Tag } from "@/components/dashboard/ui";
import type { MemberEvent } from "@/hooks/use-member-data";
import { eventHref, formatDate } from "@/utils/dashboard";

const seedFor = (id: string) => [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0);

const EventCard: React.FC<{ event: MemberEvent }> = ({ event }) => {
  const [coverFailed, setCoverFailed] = useState(false);
  const seed = seedFor(event.id);
  const registered = event.registration_count || 0;
  const isFull = registered >= event.capacity;
  const progress = event.capacity > 0 ? Math.min(100, (registered / event.capacity) * 100) : 0;

  return (
    <Link
      to={eventHref(event.id)}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-border-strong"
    >
      <div className="relative h-36 overflow-hidden">
        {event.cover_image_url && !coverFailed ? (
          <img
            src={event.cover_image_url}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setCoverFailed(true)}
            className="h-full w-full object-cover transition-transform duration-slow group-hover:scale-[1.03]"
          />
        ) : (
          <PatternCover seed={seed} variant={event.is_featured ? "copper" : seed % 3 === 0 ? "crest" : "contour"} className="h-full" />
        )}
        {event.start_date && (
          <div className="absolute bottom-3 left-4 flex h-14 w-14 flex-col items-center justify-center rounded-md bg-background">
            <span className="text-[11px] font-bold uppercase leading-4 text-primary">{formatDate(event.start_date, "MMM")}</span>
            <span className="text-xl font-extrabold leading-6 tabular-nums">{formatDate(event.start_date, "d")}</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap gap-2">
          <Tag tone="brand">{event.category}</Tag>
          <Tag>{event.type}</Tag>
          <Tag>{event.price_type}</Tag>
        </div>
        <h2 className="type-h4 mt-3 transition-colors group-hover:text-primary">{event.title}</h2>
        <p className="type-caption mt-1 text-foreground-subtle">By {event.organizer}</p>
        <p className="type-body-small mt-3 line-clamp-2 text-muted-foreground">{event.description}</p>

        <div className="type-body-small mb-5 mt-4 space-y-1.5 text-foreground-secondary">
          <p className="flex items-center gap-2">
            <CalendarClock aria-hidden="true" className="h-4 w-4 shrink-0 text-foreground-subtle" />
            {formatDate(event.start_date, "EEE d MMM, HH:mm") || "Date to be announced"}
          </p>
          <p className="flex items-center gap-2">
            <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-foreground-subtle" />
            <span className="truncate">{event.location || "Location to be announced"}</span>
          </p>
        </div>

        <div className="mt-auto">
          <div className="type-caption mb-2 flex justify-between gap-2 tabular-nums text-muted-foreground">
            <span>{registered} of {event.capacity} registered</span>
            <span className={isFull ? "font-bold text-warning" : undefined}>{isFull ? "Fully booked" : "Seats available"}</span>
          </div>
          <AnimatedBar className="h-1.5" segments={[{ key: "seats", value: progress, className: isFull ? "bg-warning" : "bg-primary" }]} />
          <span className="type-label mt-4 inline-flex items-center gap-1.5 text-primary">
            View event
            <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform duration-fast group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
};

export default EventCard;
