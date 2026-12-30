import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { addDays, format, isValid, parseISO, startOfDay, subDays } from "date-fns";
import { Activity as ActivityIcon, Check, ChevronsUpDown, RefreshCw, UserRound, X } from "lucide-react";
import { ActivityList, PartialFailure } from "@/components/admin/activity";
import { AdminPage, AdminSelect, Initials, ListState, Toolbar } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { activityTypes, isActivityType, MAX_ACTIVITY, useActivity, useActivityUsers, type ActivityUser } from "@/hooks/use-admin-activity";
import { cn } from "@/lib/utils";
import { adminLinks, personName, withAll, type Option } from "@/utils/admin";
import { formatDate, pluralize } from "@/utils/dashboard";

const PAGE = 50;
const control = "h-[42px] w-full border-border bg-card";

const ranges: (Option & { days?: number })[] = [
  { value: "all", label: "All time" },
  { value: "today", label: "Today", days: 0 },
  { value: "7d", label: "Last 7 days", days: 6 },
  { value: "30d", label: "Last 30 days", days: 29 },
  { value: "90d", label: "Last 90 days", days: 89 },
  { value: "custom", label: "Custom range" },
];

const parseDay = (value: string | null) => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = parseISO(value);
  return isValid(date) ? date : null;
};

const isUserId = (value: string | null) => !!value && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

const UserPicker = ({ users, value, onChange }: { users: ActivityUser[]; value: string | null; onChange: (id: string | null) => void }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = users.find((user) => user.id === value);
  const matches = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users
      .filter((user) => !query || [user.full_name, user.email, user.phone_number, user.id].some((field) => field?.toLowerCase().includes(query)))
      .slice(0, 50);
  }, [users, search]);
  const choose = (id: string | null) => {
    onChange(id);
    setOpen(false);
    setSearch("");
  };
  const label = value ? personName(selected, value) : "All users";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-label={`Filter by user: ${label}`}
          className={cn("flex items-center gap-2 rounded-md border px-3 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", control, "md:w-64")}
        >
          <UserRound aria-hidden="true" className="h-4 w-4 shrink-0 text-foreground-subtle" />
          <span className="min-w-0 flex-1 truncate">{label}</span>
          <ChevronsUpDown aria-hidden="true" className="h-4 w-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={12} className="w-[min(22rem,calc(100vw-1.5rem))] p-0">
        <Command shouldFilter={false} label="Search users">
          <CommandInput value={search} onValueChange={setSearch} placeholder="Search name, email or phone" />
          <CommandList>
            <CommandEmpty>No users match.</CommandEmpty>
            <CommandGroup>
              {!search && (
                <CommandItem value="all" onSelect={() => choose(null)} className="cursor-pointer py-2">
                  <span className="flex-1">All users</span>
                  {!value && <Check aria-hidden="true" className="h-4 w-4 text-primary" />}
                </CommandItem>
              )}
              {matches.map((user) => {
                const name = personName(user, user.id);
                return (
                  <CommandItem key={user.id} value={user.id} onSelect={() => choose(user.id)} className="cursor-pointer gap-3 py-2">
                    <Initials name={name} className="h-8 w-8" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{name}</span>
                      {user.full_name && user.email && <span className="type-caption block truncate text-muted-foreground">{user.email}</span>}
                    </span>
                    {user.id === value && <Check aria-hidden="true" className="h-4 w-4 text-primary" />}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

const AdminActivity = () => {
  const client = useQueryClient();
  const [params, setParams] = useSearchParams();
  const directory = useActivityUsers();
  const users = directory.data ?? [];

  const userParam = params.get("user");
  const userId = isUserId(userParam) ? userParam : null;
  const typeParam = params.get("type");
  const type = isActivityType(typeParam) ? typeParam : null;
  const range = ranges.find((option) => option.value === params.get("range")) ?? ranges[0];
  const custom = range.value === "custom";
  const start = custom ? parseDay(params.get("from")) : range.days !== undefined ? subDays(startOfDay(new Date()), range.days) : null;
  const end = custom ? parseDay(params.get("to")) : null;
  const from = start?.toISOString() ?? null;
  const to = end ? addDays(end, 1).toISOString() : null;
  const backwards = !!from && !!to && from >= to;

  // Paging resets whenever the filters change.
  const filterKey = [userId, type, from, to].join("|");
  const [paging, setPaging] = useState({ key: filterKey, limit: PAGE });
  const limit = paging.key === filterKey ? paging.limit : PAGE;

  const feed = useActivity({ userId, type, from, to, limit });
  const items = feed.data?.items ?? [];
  const missing = feed.data?.missing ?? [];
  const typeOptions = withAll(
    Object.entries(activityTypes)
      .filter(([value]) => value === type || !missing.some((gone) => gone === value))
      .map(([value, meta]) => ({ value, label: meta.label })),
    "All activity",
  );

  const update = (changes: Record<string, string | null>) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value && value !== "all") next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  const filtered = !!userId || !!type || range.value !== "all";
  const clear = () => setParams({}, { replace: true });
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: ["admin-activity-users"] });
    await feed.refetch();
  };

  const selected = users.find((user) => user.id === userId);
  const today = format(new Date(), "yyyy-MM-dd");
  const growing = feed.isPlaceholderData && limit > PAGE;
  const switching = feed.isPlaceholderData && !growing;

  return (
    <AdminPage
      title="Activity"
      description="What members have been doing, newest first."
      actions={
        <Button variant="outline" onClick={refresh} disabled={feed.isFetching} className="border-border bg-card">
          <RefreshCw aria-hidden="true" className={cn("text-primary", feed.isFetching && "animate-spin")} /> Refresh
        </Button>
      }
    >
      <Toolbar>
        <UserPicker users={users} value={userId} onChange={(id) => update({ user: id })} />
        <div className="grid grid-cols-2 gap-3 md:contents">
          <AdminSelect label="Filter by type" options={typeOptions} value={type ?? "all"} onChange={(value) => update({ type: value })} className={cn(control, "md:w-52")} />
          <AdminSelect
            label="Filter by date"
            options={ranges}
            value={range.value}
            onChange={(value) =>
              update(value === "custom" ? { range: value, from: format(subDays(new Date(), 29), "yyyy-MM-dd"), to: today } : { range: value, from: null, to: null })
            }
            className={cn(control, "md:w-44")}
          />
        </div>
        {custom && (
          <div className="grid grid-cols-2 gap-3 md:flex">
            <label className="flex min-w-0 flex-col gap-1 md:flex-row md:items-center md:gap-2">
              <span className="type-caption text-muted-foreground">From</span>
              <Input type="date" value={start ? params.get("from") : ""} max={today} onChange={(event) => update({ from: event.target.value })} className={cn(control, "[color-scheme:dark] md:w-40")} />
            </label>
            <label className="flex min-w-0 flex-col gap-1 md:flex-row md:items-center md:gap-2">
              <span className="type-caption text-muted-foreground">To</span>
              <Input type="date" value={end ? params.get("to") : ""} max={today} onChange={(event) => update({ to: event.target.value })} className={cn(control, "[color-scheme:dark] md:w-40")} />
            </label>
          </div>
        )}
        {filtered && (
          <Button variant="ghost" onClick={clear} className="self-start text-muted-foreground md:self-auto">
            <X aria-hidden="true" /> Clear filters
          </Button>
        )}
      </Toolbar>

      {selected && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:px-5">
          <Initials name={personName(selected, selected.id)} className="bg-primary-muted text-primary" />
          <div className="min-w-0 flex-1">
            <p className="type-label truncate">{personName(selected, selected.id)}</p>
            <p className="type-caption truncate text-muted-foreground">
              {[selected.full_name && selected.email, `Joined ${formatDate(selected.created_at)}`].filter(Boolean).join(" · ")}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to={adminLinks.user(selected.id)}>View user</Link>
          </Button>
        </div>
      )}

      {backwards && <p role="alert" className="type-body-small text-warning">The start date is after the end date.</p>}
      <PartialFailure failed={feed.data?.failed ?? []} onRetry={refresh} />

      <ListState
        what="activities"
        loading={feed.isLoading || switching}
        failed={feed.isError && !feed.data}
        onRetry={refresh}
        count={items.length}
        onClear={filtered ? clear : undefined}
        empty={{ icon: ActivityIcon, title: "No activity yet", description: "Signups, payments, purchases and other member activity will appear here." }}
      >
        <div className="space-y-5">
          <p className="type-body-small text-muted-foreground" aria-live="polite">
            {feed.data?.hasMore ? `Showing the latest ${pluralize(items.length, "activity", "activities")}` : pluralize(items.length, "activity", "activities")}
          </p>
          <ActivityList items={items} />
          {feed.data?.hasMore &&
            (limit < MAX_ACTIVITY ? (
              <div className="flex justify-center">
                <Button variant="outline" className="border-border bg-card" disabled={growing} onClick={() => setPaging({ key: filterKey, limit: Math.min(limit + PAGE, MAX_ACTIVITY) })}>
                  {growing ? "Loading…" : "Show more"}
                </Button>
              </div>
            ) : (
              <p className="type-body-small text-center text-muted-foreground">Choose an earlier date range to see older activity.</p>
            ))}
        </div>
      </ListState>
    </AdminPage>
  );
};

export default AdminActivity;
