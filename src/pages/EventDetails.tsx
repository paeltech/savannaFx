import React, { useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Calendar, CalendarX, CheckCircle2, Clock, Loader2, MapPin, Star, Users } from "lucide-react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { AnimatedBar } from "@/components/dashboard/motion";
import { ArrowLink, IconTile, LoadError, PatternCover, Tag } from "@/components/dashboard/ui";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import RiskNote from "@/components/common/RiskNote";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import supabase from "@/integrations/supabase/client";
import { showSuccess, showError } from "@/utils/toast";
import { useAdmin } from "@/hooks/use-admin";
import { adminLinks } from "@/utils/admin";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";

interface Event {
  id: string;
  title: string;
  organizer: string;
  description: string;
  category: string;
  type: "Physical" | "Virtual" | "Hybrid";
  price_type: "Free" | "Paid";
  price: number;
  location: string | null;
  capacity: number;
  cover_image_url: string | null;
  start_date: string | null;
  end_date: string | null;
  registration_start_date: string | null;
  registration_end_date: string | null;
  status: string;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  registration_count?: number;
  user_registration?: {
    id: string;
    registration_status: string;
    payment_status: string | null;
  } | null;
}

const EventDetails: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { session } = useSupabaseSession();
  const queryClient = useQueryClient();
  const [isRegistering, setIsRegistering] = useState(false);

  const { isAdmin } = useAdmin();
  const { data: event, isLoading, error, refetch } = useQuery<Event>({
    queryKey: ["event", eventId],
    queryFn: async () => {
      if (!eventId) throw new Error("Event ID is required");

      // Fetch event details
      const { data: eventData, error: eventError } = await supabase
        .from("events")
        .select("*")
        .eq("id", eventId)
        .eq("status", "published")
        .maybeSingle();

      // 22P02: the id in the link is not a UUID.
      if (eventError?.code === "22P02") return null;
      if (eventError) throw eventError;
      if (!eventData) return null;

      // Get registration count
      const { count } = await supabase
        .from("event_registrations")
        .select("*", { count: "exact", head: true })
        .eq("event_id", eventId)
        .in("registration_status", ["pending", "confirmed"]);

      // Get user's registration if logged in
      let userRegistration = null;
      if (session?.user?.id) {
        const { data: regData } = await supabase
          .from("event_registrations")
          .select("id, registration_status, payment_status")
          .eq("event_id", eventId)
          .eq("user_id", session.user.id)
          .maybeSingle();

        userRegistration = regData;
      }

      return {
        ...eventData,
        registration_count: count || 0,
        user_registration: userRegistration,
      };
    },
    enabled: !!eventId,
    retry: 1,
  });

  const registrationMutation = useMutation({
    mutationFn: async () => {
      if (!event || !session?.user?.id) throw new Error("You must be logged in to register");

      // Check if registration is open
      const now = new Date();
      if (event.registration_start_date && new Date(event.registration_start_date) > now) {
        throw new Error("Registration has not started yet");
      }
      if (event.registration_end_date && new Date(event.registration_end_date) < now) {
        throw new Error("Registration has closed");
      }

      // Check if event is full
      if (event.registration_count && event.registration_count >= event.capacity) {
        throw new Error("Event is fully booked");
      }

      // Check if user is already registered
      if (event.user_registration) {
        throw new Error("You are already registered for this event");
      }

      // Create registration
      const { error } = await supabase.from("event_registrations").insert({
        event_id: event.id,
        user_id: session.user.id,
        registration_status: "pending",
        payment_status: event.price_type === "Paid" ? "pending" : null,
        amount_paid: event.price_type === "Paid" ? event.price : 0,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event", eventId] });
      queryClient.invalidateQueries({ queryKey: ["events"] });
      showSuccess("You're registered for this event.");
    },
    onError: (error: any) => {
      showError(error.message || "Failed to register for event");
    },
  });

  const handleRegister = async () => {
    if (!session) {
      showError("Please log in to register for events");
      navigate("/login");
      return;
    }

    setIsRegistering(true);
    try {
      await registrationMutation.mutateAsync();
    } finally {
      setIsRegistering(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div role="status" aria-label="Loading event" className="space-y-4">
          <Skeleton className="h-10 w-2/3 bg-card" />
          <Skeleton className="h-72 w-full rounded-xl bg-card" />
        </div>
      </DashboardLayout>
    );
  }

  const manage = isAdmin && eventId && <ArrowLink to={adminLinks.event(eventId)}>Manage in admin</ArrowLink>;

  if (!event && error) {
    return (
      <DashboardLayout>
        <PageHeader back={{ to: "/dashboard/events", label: "All events" }} title="Event" />
        <LoadError what="this event" onRetry={() => refetch()} />
      </DashboardLayout>
    );
  }

  if (!event) {
    return (
      <DashboardLayout>
        <EmptyState
          icon={CalendarX}
          title="Event not found"
          description="This event doesn't exist or is no longer available."
          action={
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Button asChild>
                <Link to="/dashboard/events">Back to events</Link>
              </Button>
              {manage}
            </div>
          }
        />
      </DashboardLayout>
    );
  }

  const isFull = (event.registration_count || 0) >= event.capacity;
  const progressValue = Math.min(100, Math.round(((event.registration_count || 0) / event.capacity) * 100));
  const isRegistered = !!event.user_registration;
  const canRegister = !isFull && !isRegistered && event.status === "published";

  const now = new Date();
  const registrationOpen = 
    (!event.registration_start_date || new Date(event.registration_start_date) <= now) &&
    (!event.registration_end_date || new Date(event.registration_end_date) >= now);

  const price = event.price_type === "Free" ? "Free" : `$${Number(event.price ?? 0).toFixed(2)}`;
  const details = [
    event.start_date && { icon: Calendar, label: "Starts", value: format(new Date(event.start_date), "EEEE d MMMM yyyy, HH:mm") },
    event.end_date && { icon: Clock, label: "Ends", value: format(new Date(event.end_date), "EEEE d MMMM yyyy, HH:mm") },
    event.location && { icon: MapPin, label: "Location", value: event.location },
    { icon: Users, label: "Capacity", value: `${event.capacity} attendees` },
  ].filter(Boolean) as { icon: typeof Calendar; label: string; value: string }[];

  return (
    <DashboardLayout>
      <PageHeader
        back={{ to: "/dashboard/events", label: "All events" }}
        title={event.title}
        description={`Hosted by ${event.organizer}`}
        actions={manage || undefined}
      >
        <div className="flex flex-wrap gap-2">
          {event.is_featured && <Tag tone="brand" icon={Star}>Featured</Tag>}
          <Tag>{event.category}</Tag>
          <Tag>{event.type}</Tag>
          <Tag>{event.price_type}</Tag>
        </div>
      </PageHeader>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          {event.cover_image_url ? (
            <img src={event.cover_image_url} alt={event.title} className="h-56 w-full rounded-xl object-cover md:h-80" />
          ) : (
            <PatternCover className="h-32 rounded-xl md:h-44" />
          )}
          <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
            <h2 className="type-h3 mb-3">About this event</h2>
            <p className="max-w-prose whitespace-pre-line leading-7 text-foreground-secondary">{event.description}</p>
            <dl className="mt-7 grid gap-5 border-t border-border pt-6 sm:grid-cols-2">
              {details.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex gap-3">
                  <IconTile icon={Icon} />
                  <div>
                    <dt className="type-caption text-muted-foreground">{label}</dt>
                    <dd className="type-body-small mt-0.5">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <aside className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-3">
            <h2 className="type-h4">Registration</h2>
            {isRegistered && <Tag tone="gain" icon={CheckCircle2}>Registered</Tag>}
          </div>
          <p className="type-numeric-large">{price}</p>
          <div>
            <div className="type-body-small mb-2 flex justify-between gap-2 tabular-nums text-muted-foreground">
              <span>{event.registration_count || 0} of {event.capacity} registered</span>
              <span className={isFull ? "text-warning" : undefined}>
                {isFull ? "Fully booked" : `${event.capacity - (event.registration_count || 0)} left`}
              </span>
            </div>
            <AnimatedBar segments={[{ key: "seats", value: progressValue, className: isFull ? "bg-warning" : "bg-primary" }]} />
          </div>

          {!registrationOpen && (
            <p className="type-body-small rounded-md bg-surface-raised p-3 text-foreground-secondary">
              {event.registration_start_date && new Date(event.registration_start_date) > now
                ? `Registration opens ${format(new Date(event.registration_start_date), "d MMM yyyy")}`
                : "Registration has closed"}
            </p>
          )}

          {canRegister && registrationOpen && (
            <Button
              size="lg"
              onClick={handleRegister}
              disabled={isRegistering || registrationMutation.isPending}
              className="w-full font-bold"
            >
              {isRegistering || registrationMutation.isPending ? (
                <>
                  <Loader2 aria-hidden="true" className="animate-spin" />
                  Registering…
                </>
              ) : (
                "Register for event"
              )}
            </Button>
          )}

          {isRegistered && (
            <div className="space-y-2">
              <p className="type-body-small rounded-md bg-gain-muted p-3 text-gain">
                You're registered. We'll send you updates about this event.
              </p>
              {event.user_registration?.payment_status === "pending" && event.price_type === "Paid" && (
                <RiskNote tone="warning" title="Payment pending">
                  Complete payment to confirm your registration.
                </RiskNote>
              )}
            </div>
          )}

          {isFull && !isRegistered && (
            <p className="type-body-small rounded-md bg-warning-muted p-3 text-warning">This event is fully booked.</p>
          )}
        </aside>
      </div>
    </DashboardLayout>
  );
};

export default EventDetails;
