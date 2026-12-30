import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryClient as cache } from "@/lib/query-client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CalendarClock, CalendarDays, MapPin, Plus, Star } from "lucide-react";
import supabase from "@/integrations/supabase/client";
import { ACTIVE_REGISTRATIONS, EVENT_WITH_COUNT, withRegistrationCount } from "@/hooks/use-member-data";
import { showSuccess, showError } from "@/utils/toast";
import { createNotificationForUsers, formatEventNotification } from "@/utils/notifications";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { Button } from "@/components/ui/button";
import { AnimatedBar, Reveal } from "@/components/dashboard/motion";
import { GridSkeleton, PatternCover, SearchField, Tag } from "@/components/dashboard/ui";
import { AdminDialog, AdminPage, DetailActions, EditDeleteActions, FilterTabs, ListState, StatusTag, Toolbar } from "@/components/admin/ui";
import { AdminEventDetail } from "@/components/admin/details";
import { DetailState } from "@/components/dashboard/detail";
import { AdminForm, AreaField, ChoiceField, Columns, DateTimeField, FormSection, ImageField, InputField, NumberField, ToggleField } from "@/components/admin/fields";
import { useCreateShortcut } from "@/hooks/use-create-shortcut";
import { adminLinks, toOptions, withAll } from "@/utils/admin";
import { eventHref, formatDate, stretchedLink } from "@/utils/dashboard";

const BACK = { to: "/admin/events", label: "All events" };

const EventTags = ({ event }: { event: Event }) => (
  <>
    <StatusTag status={event.status} tone={event.status === "completed" ? "info" : undefined} />
    {event.is_featured && <Tag tone="brand" icon={Star}>Featured</Tag>}
  </>
);

const EventCover = ({ event, large = false }: { event: Event; large?: boolean }) => {
  const [failed, setFailed] = useState(false);
  const seed = [...event.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return (
    <div className={large ? "relative h-56 overflow-hidden md:h-72" : "relative h-28 overflow-hidden"}>
      {event.cover_image_url && !failed ? (
        <img src={event.cover_image_url} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : (
        <PatternCover seed={seed} variant={event.is_featured ? "copper" : seed % 3 === 0 ? "crest" : "contour"} className="h-full" />
      )}
      {!large && (
        <div className="absolute left-3 top-3 flex gap-2">
          <EventTags event={event} />
        </div>
      )}
    </div>
  );
};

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
  status: "draft" | "published" | "cancelled" | "completed";
  is_featured: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  registration_count?: number;
}

const eventSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  organizer: z.string().min(2, "Organizer name is required"),
  description: z.string().min(20, "Description must be at least 20 characters"),
  category: z.enum(["Networking", "Workshop", "Webinar", "Conference", "Seminar", "Other"]),
  type: z.enum(["Physical", "Virtual", "Hybrid"]),
  price_type: z.enum(["Free", "Paid"]),
  price: z.number().min(0, "Price must be positive"),
  location: z.string().optional().nullable(),
  capacity: z.number().min(1, "Capacity must be at least 1"),
  cover_image_url: z.string().optional().nullable(),
  start_date: z.string().optional().nullable(),
  end_date: z.string().optional().nullable(),
  registration_start_date: z.string().optional().nullable(),
  registration_end_date: z.string().optional().nullable(),
  status: z.enum(["draft", "published", "cancelled", "completed"]),
  is_featured: z.boolean().default(false),
});

type EventFormValues = z.infer<typeof eventSchema>;

const CATEGORIES = ["Networking", "Workshop", "Webinar", "Conference", "Seminar", "Other"];
const TYPES = ["Physical", "Virtual", "Hybrid"];
const STATUSES = ["draft", "published", "cancelled", "completed"];

const adminEventsQuery = (statusFilter: string) =>
  queryOptions<Event[]>({
    queryKey: ["admin-events", statusFilter],
    queryFn: async () => {
      let query = supabase
        .from("events")
        .select(EVENT_WITH_COUNT)
        .in("event_registrations.registration_status", ACTIVE_REGISTRATIONS)
        .order("created_at", { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }

      const { data: eventsData, error } = await query;

      if (error) throw error;

      return (eventsData || []).map((row) => withRegistrationCount<Event>(row));
    },
  });

/** Starts loading this page's data before it opens. */
export const prefetch = () => {
  cache.prefetchQuery(adminEventsQuery("all"));
};

const AdminEvents: React.FC = () => {
  const { session } = useSupabaseSession();
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const queryClient = useQueryClient();

  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: "",
      organizer: "",
      description: "",
      category: "Networking",
      type: "Physical",
      price_type: "Free",
      price: 0,
      location: "",
      capacity: 100,
      cover_image_url: null,
      start_date: null,
      end_date: null,
      registration_start_date: null,
      registration_end_date: null,
      status: "draft",
      is_featured: false,
    },
  });

  const { data: events, isLoading, isError, refetch } = useQuery(adminEventsQuery(eventId ? "all" : statusFilter));

  const uploadImage = async (file: File): Promise<string | null> => {
    try {
      setUploadingImage(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `event-covers/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("event-covers")
        .upload(filePath, file, {
          // Each upload has a unique name, so it can be cached for a year.
          cacheControl: '31536000',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("event-covers")
        .getPublicUrl(filePath);

      return publicUrl;
    } catch (error: any) {
      console.error('Error uploading image:', error);
      showError(error.message || 'Failed to upload image');
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showError('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showError('Image size must be less than 5MB');
      return;
    }

    setImageFile(file);
    
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    form.setValue("cover_image_url", null);
  };

  const createMutation = useMutation({
    mutationFn: async (values: EventFormValues) => {
      let coverImageUrl = values.cover_image_url;

      if (imageFile) {
        const uploadedUrl = await uploadImage(imageFile);
        if (uploadedUrl) {
          coverImageUrl = uploadedUrl;
        } else {
          throw new Error('Failed to upload cover image');
        }
      }

      const { data, error } = await supabase.from("events").insert({
        title: values.title,
        organizer: values.organizer,
        description: values.description,
        category: values.category,
        type: values.type,
        price_type: values.price_type,
        price: values.price_type === "Free" ? 0 : values.price,
        location: values.location || null,
        capacity: values.capacity,
        cover_image_url: coverImageUrl,
        start_date: values.start_date || null,
        end_date: values.end_date || null,
        registration_start_date: values.registration_start_date || null,
        registration_end_date: values.registration_end_date || null,
        status: values.status,
        is_featured: values.is_featured,
        created_by: session?.user?.id || null,
      })
      .select()
      .single();

      if (error) throw error;
      return data;
    },
    onSuccess: async (event) => {
      queryClient.invalidateQueries({ queryKey: ["admin-events"] });
      queryClient.invalidateQueries({ queryKey: ["events"] });
      showSuccess("Event created successfully");

      // Create in-app notifications for all users
      try {
        console.log('Creating in-app notifications for event:', event.id);

        // Fetch all user IDs
        const { data: users, error: usersError } = await supabase
          .from('user_profiles')
          .select('id');

        if (usersError) {
          console.error('Error fetching users:', usersError);
        } else if (users && users.length > 0) {
          const userIds = users.map(user => user.id);
          const { title, message } = formatEventNotification({
            title: event.title,
            event_type: event.type,
            start_date: event.start_date,
          });

          await createNotificationForUsers(userIds, {
            notification_type: 'event',
            title,
            message,
            action_url: `/dashboard/events/${event.id}`,
            metadata: {
              event_id: event.id,
              event_type: event.type,
              category: event.category,
            },
          });

          console.log(`In-app notifications created for ${userIds.length} users`);
        }
      } catch (error) {
        console.error('Error creating in-app notifications:', error);
        // Don't show error to user - notifications are not critical
      }

      setIsDialogOpen(false);
      form.reset();
      setImageFile(null);
      setImagePreview(null);
    },
    onError: (error: any) => {
      showError(error.message || "Failed to create event");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: EventFormValues }) => {
      let coverImageUrl = values.cover_image_url;

      if (imageFile) {
        const uploadedUrl = await uploadImage(imageFile);
        if (uploadedUrl) {
          coverImageUrl = uploadedUrl;
        } else {
          throw new Error('Failed to upload cover image');
        }
      }

      const { error } = await supabase
        .from("events")
        .update({
          title: values.title,
          organizer: values.organizer,
          description: values.description,
          category: values.category,
          type: values.type,
          price_type: values.price_type,
          price: values.price_type === "Free" ? 0 : values.price,
          location: values.location || null,
          capacity: values.capacity,
          cover_image_url: coverImageUrl,
          start_date: values.start_date || null,
          end_date: values.end_date || null,
          registration_start_date: values.registration_start_date || null,
          registration_end_date: values.registration_end_date || null,
          status: values.status,
          is_featured: values.is_featured,
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-events"] });
      queryClient.invalidateQueries({ queryKey: ["events"] });
      showSuccess("Event updated successfully");
      setIsDialogOpen(false);
      setIsEditMode(false);
      setSelectedEvent(null);
      form.reset();
      setImageFile(null);
      setImagePreview(null);
    },
    onError: (error: any) => {
      showError(error.message || "Failed to update event");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-events"] });
      queryClient.invalidateQueries({ queryKey: ["events"] });
      showSuccess("Event deleted successfully");
      if (eventId) navigate(BACK.to, { replace: true });
    },
    onError: (error: any) => {
      showError(error.message || "Failed to delete event");
    },
  });

  const filteredEvents = events?.filter((event) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      event.title.toLowerCase().includes(query) ||
      event.organizer.toLowerCase().includes(query) ||
      event.description.toLowerCase().includes(query) ||
      event.location?.toLowerCase().includes(query)
    );
  });

  const handleEdit = (event: Event) => {
    setSelectedEvent(event);
    setIsEditMode(true);
    form.reset({
      title: event.title,
      organizer: event.organizer,
      description: event.description,
      category: event.category as any,
      type: event.type,
      price_type: event.price_type,
      price: event.price,
      location: event.location || "",
      capacity: event.capacity,
      cover_image_url: event.cover_image_url,
      start_date: event.start_date || null,
      end_date: event.end_date || null,
      registration_start_date: event.registration_start_date || null,
      registration_end_date: event.registration_end_date || null,
      status: event.status,
      is_featured: event.is_featured,
    });
    setImagePreview(event.cover_image_url || null);
    setImageFile(null);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setIsEditMode(false);
    setSelectedEvent(null);
    form.reset({
      title: "",
      organizer: "",
      description: "",
      category: "Networking",
      type: "Physical",
      price_type: "Free",
      price: 0,
      location: "",
      capacity: 100,
      cover_image_url: null,
      start_date: null,
      end_date: null,
      registration_start_date: null,
      registration_end_date: null,
      status: "draft",
      is_featured: false,
    });
    setImageFile(null);
    setImagePreview(null);
    setIsDialogOpen(true);
  };

  const onSubmit = (values: EventFormValues) => {
    if (isEditMode && selectedEvent) {
      updateMutation.mutate({ id: selectedEvent.id, values });
    } else {
      createMutation.mutate(values);
    }
  };

  useCreateShortcut(handleCreate);
  const rows = filteredEvents ?? [];
  const current = eventId ? (events as Event[] | undefined)?.find((event) => event.id === eventId) : undefined;
  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this event?")) deleteMutation.mutate(id);
  };

  const list = (
    <>
      <Toolbar>
        <FilterTabs label="Filter by status" options={withAll(toOptions(STATUSES))} value={statusFilter} onChange={setStatusFilter} />
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search events" className="md:ml-auto md:w-72" />
      </Toolbar>

      <ListState
        what="events"
        loading={isLoading}
        failed={isError}
        onRetry={() => refetch()}
        count={rows.length}
        skeleton={<GridSkeleton />}
        onClear={searchQuery || statusFilter !== "all" ? () => { setSearchQuery(""); setStatusFilter("all"); } : undefined}
        empty={{
          icon: CalendarDays,
          title: "No events on the calendar",
          description: "Create a workshop, webinar or meetup. You can keep it as a draft until it is ready.",
          action: <Button variant="outline" onClick={handleCreate}>Create the first event</Button>,
        }}
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((event, index) => {
            const registered = event.registration_count || 0;
            return (
              <Reveal key={event.id} index={index}>
                <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-border-strong">
                  <EventCover event={event} />
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap gap-2">
                      <Tag tone="brand">{event.category}</Tag>
                      <Tag>{event.type}</Tag>
                    </div>
                    <h2 className="type-h4 mt-3 break-words transition-colors group-hover:text-primary">
                      <Link to={adminLinks.event(event.id)} className={stretchedLink}>{event.title}</Link>
                    </h2>
                    <p className="type-caption mt-1 text-foreground-subtle">By {event.organizer}</p>
                    <div className="type-body-small mb-5 mt-4 space-y-1.5 text-foreground-secondary">
                      <p className="flex items-center gap-2">
                        <CalendarClock aria-hidden="true" className="h-4 w-4 shrink-0 text-foreground-subtle" />
                        {formatDate(event.start_date, "EEE d MMM yyyy, HH:mm") || "Date to be announced"}
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-foreground-subtle" />
                        <span className="truncate">{event.location || "Location to be announced"}</span>
                      </p>
                    </div>
                    <div className="mt-auto">
                      <div className="type-caption mb-2 flex justify-between text-muted-foreground">
                        <span>Registrations</span>
                        <span className="tabular-nums text-foreground">{registered} / {event.capacity}</span>
                      </div>
                      <AnimatedBar
                        className="h-1.5"
                        segments={[{ key: "registered", className: "bg-primary", value: event.capacity > 0 ? (registered / event.capacity) * 100 : 0 }]}
                      />
                    </div>
                  </div>
                  <div className="relative flex justify-end border-t border-border px-2 py-1.5">
                    <EditDeleteActions
                      target={event.title}
                      viewHref={adminLinks.event(event.id)}
                      onEdit={() => handleEdit(event)}
                      onDelete={() => handleDelete(event.id)}
                    />
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </ListState>
    </>
  );

  return (
    <AdminPage
      back={eventId ? BACK : undefined}
      title={eventId ? current?.title ?? "Event" : "Events"}
      description={eventId ? current && `Hosted by ${current.organizer}` : "Plan workshops, webinars and meetups, and follow registrations."}
      tags={
        current && (
          <div className="flex flex-wrap gap-2">
            <EventTags event={current} />
            <Tag>{current.category}</Tag>
            <Tag>{current.type}</Tag>
          </div>
        )
      }
      actions={
        eventId ? (
          current && (
            <DetailActions
              memberHref={current.status === "published" ? eventHref(current.id) : undefined}
              onEdit={() => handleEdit(current)}
              onDelete={() => handleDelete(current.id)}
              deleting={deleteMutation.isPending}
            />
          )
        ) : (
          <Button onClick={handleCreate} className="font-bold">
            <Plus aria-hidden="true" /> New event
          </Button>
        )
      }
    >
      {eventId ? (
        <DetailState
          what="event"
          icon={CalendarDays}
          back={BACK}
          loading={isLoading}
          failed={isError}
          onRetry={() => refetch()}
          record={current}
        >
          {(event) => <AdminEventDetail key={event.id} event={event} cover={<EventCover event={event} large />} />}
        </DetailState>
      ) : (
        list
      )}

      <AdminDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        wide
        title={isEditMode ? "Edit event" : "New event"}
        description={isEditMode ? "Update the details of this event." : "Creating an event sends an in-app notification to members."}
      >
        <AdminForm
          form={form}
          onSubmit={form.handleSubmit(onSubmit)}
          submitLabel={isEditMode ? "Save changes" : "Create event"}
          pending={createMutation.isPending || updateMutation.isPending}
          onCancel={() => {
            setIsDialogOpen(false);
            setIsEditMode(false);
            setSelectedEvent(null);
            form.reset();
            setImageFile(null);
            setImagePreview(null);
          }}
        >
          <FormSection title="Details">
            <Columns>
              <InputField name="title" label="Title" placeholder="Event title" />
              <InputField name="organizer" label="Organizer" placeholder="Organizer name" />
            </Columns>
            <AreaField name="description" label="Description" placeholder="What members can expect" />
            <Columns three>
              <ChoiceField name="category" label="Category" options={toOptions(CATEGORIES)} />
              <ChoiceField name="type" label="Type" options={toOptions(TYPES)} />
              <ChoiceField name="status" label="Status" options={toOptions(STATUSES)} />
            </Columns>
          </FormSection>
          <FormSection title="Place and pricing">
            <Columns>
              <InputField name="location" label="Location" optional placeholder="Venue or online" />
              <NumberField name="capacity" label="Capacity" parse={parseInt} />
            </Columns>
            <Columns>
              <ChoiceField name="price_type" label="Pricing" options={toOptions(["Free", "Paid"])} />
              {form.watch("price_type") === "Paid" && <NumberField name="price" label="Price ($)" step="0.01" />}
            </Columns>
          </FormSection>
          <FormSection title="Schedule">
            <Columns>
              <DateTimeField name="start_date" label="Starts" />
              <DateTimeField name="end_date" label="Ends" />
              <DateTimeField name="registration_start_date" label="Registration opens" />
              <DateTimeField name="registration_end_date" label="Registration closes" />
            </Columns>
          </FormSection>
          <FormSection title="Presentation">
            <ImageField label="Cover image" preview={imagePreview} uploading={uploadingImage} onChange={handleImageChange} onRemove={removeImage} />
            <ToggleField name="is_featured" label="Featured event" hint="Highlights this event in the listing." />
          </FormSection>
        </AdminForm>
      </AdminDialog>
    </AdminPage>
  );
};

export default AdminEvents;
