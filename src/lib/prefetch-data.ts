import supabase from "@/integrations/supabase/client";
import { adminQuery } from "@/hooks/use-admin";
import {
  analysisQuery,
  eventQuery,
  eventsQuery,
  latestAnalysesQuery,
  purchasesQuery,
  sentimentVotesQuery,
  signalAccessQuery,
  signalsQuery,
  tipsQuery,
} from "@/hooks/use-member-data";
import { notificationsQuery, unreadCountQuery } from "@/hooks/use-notifications";
import { queryClient } from "./query-client";

import { isMemberView } from "./member-view";

const warm = queryClient.prefetchQuery.bind(queryClient);

const decode = (id: string) => {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
};

async function warmSignals(userId: string) {
  const access = await queryClient.fetchQuery(signalAccessQuery(userId));
  if (access.active) await warm(signalsQuery(userId, true));
}

/** Starts fetching what a member page shows before the page renders. */
function warmMemberPage(pathname: string, userId: string) {
  const [, , section = "", id] = pathname.split("/");
  warm(notificationsQuery(userId));
  warm(unreadCountQuery(userId));
  if (!section || section === "signals") warmSignals(userId).catch(() => {});
  else warm(signalAccessQuery(userId));

  switch (section) {
    case "":
      warm(tipsQuery);
      warm(latestAnalysesQuery(6));
      warm(eventsQuery);
      break;
    case "events":
      if (id) warm(eventQuery(decode(id), userId));
      else warm(eventsQuery);
      break;
    case "trade-analysis":
      warm(latestAnalysesQuery(6));
      warm(purchasesQuery(userId));
      if (id) warm(analysisQuery(decode(id)));
      break;
    case "tips":
      warm(tipsQuery);
      break;
    case "sentiment":
      warm(sentimentVotesQuery);
      break;
    case "notifications":
      warm(notificationsQuery(userId, { limit: 20 }));
      break;
  }
}

const ADMIN_HINT = "savannafx.adminHint";

// Only decides what to fetch early. Access still depends on the role check.
function knownAdmin(userId: string) {
  try {
    return localStorage.getItem(ADMIN_HINT) === userId;
  } catch {
    return false;
  }
}

function rememberAdmin(userId: string, isAdmin: boolean) {
  try {
    if (isAdmin) localStorage.setItem(ADMIN_HINT, userId);
    else localStorage.removeItem(ADMIN_HINT);
  } catch {
    /* The hint is optional. */
  }
}

/** Fetches a page's role check and data while its code is still loading. */
export async function prefetchData(pathname: string, warmAdmin: (path: string) => Promise<void>) {
  const path = pathname.replace(/\/+$/, "");
  const member = path === "/dashboard" || path.startsWith("/dashboard/");
  const admin = path === "/admin" || path.startsWith("/admin/");
  if (!member && !admin) return;
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return;

  // Admins who open the overview are sent on to /admin.
  const mayRedirect = path === "/dashboard" && !isMemberView();
  const adminPath = admin ? path : mayRedirect ? "/admin" : null;
  const hinted = knownAdmin(userId);
  if (member && !(mayRedirect && hinted)) warmMemberPage(path, userId);
  if (adminPath && hinted) warmAdmin(adminPath).catch(() => {});

  const isAdmin = await queryClient.fetchQuery(adminQuery(userId));
  rememberAdmin(userId, isAdmin);
  if (hinted) {
    if (!isAdmin && mayRedirect) warmMemberPage(path, userId);
  } else if (isAdmin && adminPath) await warmAdmin(adminPath);
}
