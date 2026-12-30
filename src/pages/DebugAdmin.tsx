import React from "react";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import supabase from "@/integrations/supabase/client";
import EmptyState from "@/components/common/EmptyState";
import { ListSkeleton, Panel } from "@/components/dashboard/ui";
import { AdminPage } from "@/components/admin/ui";

const DebugBlock = ({ title, value }: { title: string; value: unknown }) => (
  <Panel title={title}>
    <pre className="mx-5 mb-5 overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-background p-4 text-xs leading-5 text-foreground-secondary">
      {JSON.stringify(value, null, 2)}
    </pre>
  </Panel>
);

const DebugAdmin: React.FC = () => {
  const { session } = useSupabaseSession();
  const [debugInfo, setDebugInfo] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchDebugInfo = async () => {
      if (!session?.user?.id) {
        setDebugInfo({ error: "No session found" });
        setLoading(false);
        return;
      }

      try {
        // Get user ID
        const userId = session.user.id;

        // Try to query user_roles
        const { data: roleData, error: roleError } = await supabase
          .from("user_roles")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle();

        // Try to query all user_roles (to see if table exists and RLS allows)
        const { data: allRoles, error: allRolesError } = await supabase
          .from("user_roles")
          .select("*")
          .limit(5);

        setDebugInfo({
          userId,
          userEmail: session.user.email,
          roleData,
          roleError: roleError ? {
            message: roleError.message,
            code: roleError.code,
            details: roleError.details,
            hint: roleError.hint,
          } : null,
          allRoles,
          allRolesError: allRolesError ? {
            message: allRolesError.message,
            code: allRolesError.code,
          } : null,
        });
      } catch (error: any) {
        setDebugInfo({
          error: error.message,
          stack: error.stack,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDebugInfo();
  }, [session]);

  return (
    <AdminPage title="Admin diagnostics" description="Check how your account's role is read from the database.">
      {loading ? (
        <ListSkeleton />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[1fr_320px]">
          <div className="min-w-0 space-y-5">
            {debugInfo?.error && <EmptyState tone="error" compact title="Diagnostics failed" description={JSON.stringify(debugInfo.error, null, 2)} />}
            <DebugBlock title="Your account" value={{ userId: debugInfo?.userId, userEmail: debugInfo?.userEmail }} />
            <DebugBlock title="Your role" value={{ roleData: debugInfo?.roleData, roleError: debugInfo?.roleError }} />
            <DebugBlock title="All roles (first 5)" value={{ allRoles: debugInfo?.allRoles, allRolesError: debugInfo?.allRolesError }} />
          </div>
          <Panel title="What to check">
            <ol className="type-body-small list-decimal space-y-3 pb-5 pl-9 pr-5 text-foreground-secondary marker:text-primary">
              <li>Check your <code className="rounded bg-background px-1">userId</code>.</li>
              <li>Verify that this ID matches the user_id in your user_roles table.</li>
              <li>If the IDs don't match, update the INSERT statement in the migration file.</li>
              <li>If roleData is null, you need to insert a role for your user.</li>
              <li>If you see an RLS error, the policies might need adjustment.</li>
            </ol>
          </Panel>
        </div>
      )}
    </AdminPage>
  );
};

export default DebugAdmin;
