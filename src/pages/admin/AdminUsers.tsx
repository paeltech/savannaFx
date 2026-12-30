import React, { useState } from "react";
import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryClient as cache } from "@/lib/query-client";
import { Eye, ShieldCheck, UserCheck, UserRound, UsersRound } from "lucide-react";
import supabase from "@/integrations/supabase/client";
import { showSuccess, showError } from "@/utils/toast";
import { ArrowLink, SearchField, Tag, type Tone } from "@/components/dashboard/ui";
import { AdminDialog, AdminPage, AdminSelect, CellStack, DataTable, DetailList, FilterTabs, Initials, ListState, RowAction, RowLink, StatStrip, Toolbar } from "@/components/admin/ui";
import { UserTimeline } from "@/components/admin/activity";
import { prefetchProfiles, type Person } from "@/hooks/use-admin-data";
import { useLinkedRecord } from "@/hooks/use-linked-record";
import { adminLinks, shortId, toOptions, withAll } from "@/utils/admin";
import { formatDate, pluralize } from "@/utils/dashboard";

const roles: Record<string, { label: string; tone: Tone; icon: typeof ShieldCheck }> = {
  admin: { label: "Admin", tone: "brand", icon: ShieldCheck },
  moderator: { label: "Moderator", tone: "info", icon: UserCheck },
  user: { label: "User", tone: "neutral", icon: UserRound },
};
const roleOptions = toOptions(["user", "moderator", "admin"]);
const roleFilters = withAll(toOptions(["admin", "moderator", "user"]));

interface UserWithRole {
  user_id: string;
  full_name?: string | null;
  email: string;
  created_at: string;
  role: "admin" | "moderator" | "user";
  role_created_at: string | null;
  phone_number?: string | null;
}

const adminAllUsersQuery = (roleFilter: string) =>
  queryOptions<UserWithRole[]>({
    queryKey: ["admin-all-users", roleFilter],
    queryFn: async () => {
      const profilesFor = prefetchProfiles<Pick<Person, "id" | "full_name" | "phone_number" | "email">>("id, full_name, phone_number, email");
      // Call the database function to get all users with their roles
      const { data, error } = await supabase.rpc("get_all_users_with_roles");

      if (error) {
        // If function doesn't exist, fall back to manual query
        console.warn("get_all_users_with_roles function not found, using fallback query:", error);
      
        // Fallback: Get all users from user_roles (which should now have all users after migration)
        let query = supabase.from("user_roles").select("*").order("created_at", { ascending: false });

        if (roleFilter !== "all") {
          query = query.eq("role", roleFilter);
        }

        const { data: roles, error: rolesError } = await query;
        if (rolesError) throw rolesError;

        // Get user emails from auth.users (we'll need to use a service role or admin function for this)
        // For now, return users with roles and mark emails as unavailable
        const usersWithRoles = (roles || []).map((role: { user_id: string; created_at: string; role: UserWithRole["role"] }) => ({
          user_id: role.user_id,
          full_name: null,
          email: "", // Email not available in fallback without service role
          created_at: role.created_at,
          role: role.role,
          role_created_at: role.created_at,
          phone_number: null,
        }));

        // Fetch full_name and phone_number from user_profiles
        const userIds = usersWithRoles.map((u: UserWithRole) => u.user_id);
        if (userIds.length > 0) {
          const { data: profiles, error: profilesError } = await profilesFor(userIds);

          if (!profilesError && profiles) {
            const byId = new Map(profiles.map((p) => [p.id, p]));
            return usersWithRoles.map((user: UserWithRole) => {
              const profile = byId.get(user.user_id);
              return {
                ...user,
                full_name: profile?.full_name ?? null,
                phone_number: profile?.phone_number ?? null,
                email: (user.email?.trim() && user.email) || (profile?.email ?? ""),
              };
            });
          }
        }

        return usersWithRoles;
      }

      // Filter by role if needed
      let filteredData = data || [];
      if (roleFilter !== "all") {
        filteredData = filteredData.filter((user: UserWithRole) => user.role === roleFilter);
      }

      // Fetch full_name, phone_number, email from user_profiles (email in case RPC omits it)
      const userIds = filteredData.map((user: UserWithRole) => user.user_id);
      if (userIds.length > 0) {
        const { data: profiles, error: profilesError } = await profilesFor(userIds);

        if (!profilesError && profiles) {
          const byId = new Map(profiles.map((p) => [p.id, p]));
          filteredData = filteredData.map((user: UserWithRole) => {
            const profile = byId.get(user.user_id);
            return {
              ...user,
              full_name: profile?.full_name ?? user.full_name ?? null,
              phone_number: profile?.phone_number ?? user.phone_number ?? null,
              email: (user.email?.trim() && user.email) || (profile?.email ?? user.email ?? ""),
            };
          });
        }
      }

      return filteredData as UserWithRole[];
    },
  });

/** Starts loading this page's data before it opens. */
export const prefetch = () => {
  cache.prefetchQuery(adminAllUsersQuery("all"));
};

const AdminUsers: React.FC = () => {
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewed, setViewed] = useState<UserWithRole | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: users, isLoading, isError, refetch } = useQuery(adminAllUsersQuery(roleFilter));

  const updateRoleMutation = useMutation({
    mutationFn: async ({
      userId,
      role,
    }: {
      userId: string;
      role: "admin" | "moderator" | "user";
    }) => {
      // Check if role exists
      const { data: existing } = await supabase
        .from("user_roles")
        .select("id")
        .eq("user_id", userId)
        .single();

      if (existing) {
        // Update existing role
        const { error } = await supabase
          .from("user_roles")
          .update({ role })
          .eq("user_id", userId);

        if (error) throw error;
      } else {
        // Create new role
        const { error } = await supabase.from("user_roles").insert({
          user_id: userId,
          role,
        });

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-all-users"] });
      queryClient.invalidateQueries({ queryKey: ["is-admin"] });
      showSuccess("User role updated successfully");
    },
    onError: (error: Error) => {
      showError(error.message || "Failed to update user role");
    },
  });

  const filteredUsers = users?.filter((user) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      user.user_id.toLowerCase().includes(query) ||
      user.full_name?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query) ||
      user.phone_number?.toLowerCase().includes(query) ||
      user.role.toLowerCase().includes(query)
    );
  });

  // Calculate statistics
  const stats = {
    total: users?.length || 0,
    admins: users?.filter((u) => u.role === "admin").length || 0,
    moderators: users?.filter((u) => u.role === "moderator").length || 0,
    regularUsers: users?.filter((u) => u.role === "user").length || 0,
  };

  const rows = filteredUsers ?? [];
  const filtered = roleFilter !== "all";
  const nameOf = (user: UserWithRole) => user.full_name || user.email || shortId(user.user_id);
  const openUser = (user: UserWithRole) => {
    setViewed(user);
    setIsDialogOpen(true);
  };
  useLinkedRecord("id", users, (user) => user.user_id, openUser, "user");

  return (
    <AdminPage title="Users" description="Everyone with a SavannaFX account, and the role each one holds.">
      <Toolbar>
        <FilterTabs label="Filter by role" options={roleFilters} value={roleFilter} onChange={setRoleFilter} />
        {!isLoading && !isError && searchQuery && (
          <p className="type-body-small text-muted-foreground" aria-live="polite">{pluralize(rows.length, "user")}</p>
        )}
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search name, email or phone" className="md:ml-auto md:w-72" />
      </Toolbar>

      <StatStrip
        loading={isLoading}
        stats={[
          { label: filtered ? "Users listed" : "All users", value: stats.total },
          { label: "Admins", value: stats.admins },
          { label: "Moderators", value: stats.moderators },
          { label: "Members", value: stats.regularUsers },
        ]}
      />

      <ListState
        what="users"
        loading={isLoading}
        failed={isError}
        onRetry={() => refetch()}
        count={rows.length}
        onClear={searchQuery || filtered ? () => { setSearchQuery(""); setRoleFilter("all"); } : undefined}
        empty={{ icon: UsersRound, title: "No users yet", description: "Accounts will be listed here as people sign up." }}
      >
        <DataTable
          label="Users"
          dense
          rows={rows}
          rowKey={(user) => user.user_id}
          onOpen={(user) => () => openUser(user)}
          columns={[
            {
              header: "User",
              narrow: "title",
              className: "max-w-[340px]",
              cell: (user) => (
                <RowLink onClick={() => openUser(user)}>
                  <div className="flex items-center gap-3">
                    <Initials name={user.full_name || user.email || "?"} className={user.role === "admin" ? "bg-primary-muted text-primary" : undefined} />
                    <CellStack primary={user.full_name || "No name"} secondary={user.email || "No email"} />
                  </div>
                </RowLink>
              ),
            },
            { header: "Phone", className: "whitespace-nowrap tabular-nums", cell: (user) => user.phone_number || <span className="text-foreground-subtle">—</span> },
            { header: "ID", cell: (user) => <span title={user.user_id} className="font-mono text-xs text-muted-foreground">{shortId(user.user_id)}</span> },
            {
              header: "Joined",
              className: "whitespace-nowrap",
              cell: (user) => <CellStack primary={formatDate(user.created_at)} secondary={formatDate(user.created_at, "HH:mm:ss")} />,
            },
            {
              header: "Role",
              narrow: "badge",
              cell: (user) => {
                const role = roles[user.role] || roles.user;
                return <Tag tone={role.tone} icon={role.icon}>{role.label}</Tag>;
              },
            },
          ]}
          actions={(user) => (
            <div className="flex w-full items-center gap-1">
              <RowAction icon={Eye} label="View" target={nameOf(user)} onClick={() => openUser(user)} />
              <AdminSelect
                label={`Change role for ${nameOf(user)}`}
                options={roleOptions}
                value={user.role}
                className="max-xl:m-1 max-xl:w-auto max-xl:flex-1"
                onChange={(value) => updateRoleMutation.mutate({ userId: user.user_id, role: value as UserWithRole["role"] })}
              />
            </div>
          )}
        />
      </ListState>

      <AdminDialog
        wide
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        title={viewed ? nameOf(viewed) : "User"}
        description={viewed ? `Joined ${formatDate(viewed.created_at, "d MMM yyyy, HH:mm")}` : ""}
      >
        {viewed && (
          <>
            <DetailList
              items={[
                ["Name", viewed.full_name],
                ["Role", (roles[viewed.role] || roles.user).label],
                ["Email", viewed.email && <a href={`mailto:${viewed.email}`} className="text-primary hover:underline">{viewed.email}</a>],
                ["Phone", viewed.phone_number],
                ["User ID", <span className="break-all font-mono text-xs">{viewed.user_id}</span>],
              ]}
            />
            <div className="mt-6 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:gap-6">
              <ArrowLink to={adminLinks.access(viewed.user_id)}>Signal access</ArrowLink>
              <ArrowLink to={adminLinks.purchases(viewed.user_id)}>Analysis purchases</ArrowLink>
            </div>
            <UserTimeline
              key={viewed.user_id}
              user={{ id: viewed.user_id, full_name: viewed.full_name, email: viewed.email, phone_number: viewed.phone_number, created_at: viewed.created_at }}
            />
          </>
        )}
      </AdminDialog>
    </AdminPage>
  );
};

export default AdminUsers;
