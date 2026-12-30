import { Link } from "react-router-dom";
import { ChevronDown, ExternalLink, LogOut, MessageSquare, Settings, Shield, ShieldCheck } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import supabase from "@/integrations/supabase/client";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { showSuccess } from "@/utils/toast";
import { MEMBER_APP_HREF } from "@/lib/member-view";

const itemClass = "min-h-10 cursor-pointer gap-3 rounded-md px-3 [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0";

const AccountMenu = ({ isAdmin, adminShell }: { isAdmin: boolean; adminShell: boolean }) => {
  const { session } = useSupabaseSession();
  const meta = session?.user?.user_metadata ?? {};
  const email = session?.user?.email ?? "";
  const name = [meta.first_name, meta.last_name].filter(Boolean).join(" ") || meta.full_name || "";
  const initials = (name || email || "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((part: string) => part.charAt(0).toUpperCase())
    .join("");

  const signOut = async () => {
    await supabase.auth.signOut();
    showSuccess("Signed out");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="flex h-11 items-center gap-2 rounded-lg px-1.5 text-sm text-foreground-secondary transition-colors hover:bg-surface-raised data-[state=open]:bg-surface-raised sm:pr-2.5"
        >
          <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-muted text-xs font-bold text-primary">
            {initials}
          </span>
          {meta.first_name && <span className="hidden max-w-32 truncate sm:inline">{meta.first_name}</span>}
          <ChevronDown aria-hidden="true" className="hidden h-4 w-4 text-muted-foreground sm:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} collisionPadding={12} className="w-64 rounded-xl p-1.5 shadow-xl">
        <div className="px-3 py-2.5">
          <p className="type-label truncate text-foreground">{name || "Your account"}</p>
          {email && <p className="type-caption mt-0.5 truncate text-muted-foreground">{email}</p>}
        </div>
        <DropdownMenuSeparator />
        {adminShell ? (
          <>
            <DropdownMenuItem asChild className={itemClass}>
              <a href="/dashboard/notification-preferences?view=member" target="_blank" rel="noopener noreferrer">
                <Settings /> Preferences
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className={itemClass}>
              <a href={MEMBER_APP_HREF} target="_blank" rel="noopener noreferrer">
                <ExternalLink /> Open member app
              </a>
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuItem asChild className={itemClass}>
              <Link to="/dashboard/notification-preferences">
                <Settings /> Preferences
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className={itemClass}>
              <Link to="/dashboard/enquiry">
                <MessageSquare /> Support
              </Link>
            </DropdownMenuItem>
            {isAdmin && (
              <DropdownMenuItem asChild className={itemClass}>
                <Link to="/admin">
                  <ShieldCheck /> Admin dashboard
                </Link>
              </DropdownMenuItem>
            )}
          </>
        )}
        <DropdownMenuItem asChild className={itemClass}>
          <Link to="/privacy">
            <Shield /> Privacy policy
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={signOut} className={itemClass}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default AccountMenu;
