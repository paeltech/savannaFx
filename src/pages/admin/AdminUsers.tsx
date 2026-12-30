import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, UserCheck, UserRound, UsersRound } from "lucide-react";
import supabase from "@/integrations/supabase/client";
import { showSuccess, showError } from "@/utils/toast";
import { SearchField, Tag, type Tone } from "@/components/dashboard/ui";
import { AdminPage, AdminSelect, CellStack, DataTable, FilterTabs, Initials, ListState, StatStrip, Toolbar } from "@/components/admin/ui";
import { shortId, toOptions, withAll } from "@/utils/admin";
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

const AdminUsers: React.FC = () => {
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const queryClient = useQueryClient();

  const { data: users, isLoading, isError, refetch } = useQuery<UserWithRole[]>({
    queryKey: ["admin-all-users", roleFilter],
    queryFn: async () => {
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
          const { data: profiles, error: profilesError } = await supabase
            .from("user_profiles")
            .select("id, full_name, phone_number, email")
            .in("id", userIds);

          if (!profilesError && profiles) {
            return usersWithRoles.map((user: UserWithRole) => {
              const profile = profiles.find((p) => p.id === user.user_id);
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
        const { data: profiles, error: profilesError } = await supabase
          .from("user_profiles")
          .select("id, full_name, phone_number, email")
          .in("id", userIds);

        if (!profilesError && profiles) {
          filteredData = filteredData.map((user: UserWithRole) => {
            const profile = profiles.find((p) => p.id === user.user_id);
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
          columns={[
            {
              header: "User",
              narrow: "title",
              className: "max-w-[340px]",
              cell: (user) => (
                <div className="flex items-center gap-3">
                  <Initials name={user.full_name || user.email || "?"} className={user.role === "admin" ? "bg-primary-muted text-primary" : undefined} />
                  <CellStack primary={user.full_name || "No name"} secondary={user.email || "No email"} />
                </div>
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
            <AdminSelect
              label={`Change role for ${nameOf(user)}`}
              options={roleOptions}
              value={user.role}
              className="max-xl:m-1 max-xl:w-full"
              onChange={(value) => updateRoleMutation.mutate({ userId: user.user_id, role: value as UserWithRole["role"] })}
            />
          )}
        />
      </ListState>
    </AdminPage>
  );
};

export default AdminUsers;
