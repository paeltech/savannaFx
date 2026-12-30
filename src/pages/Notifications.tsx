import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import SlidingTabs, { type TabOption } from "@/components/dashboard/SlidingTabs";
import { ListSkeleton, LoadError } from "@/components/dashboard/ui";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Bell, CheckCheck, Settings } from "lucide-react";
import { useNotifications, useMarkAllAsRead } from "@/hooks/use-notifications";
import NotificationItem from "@/components/notifications/NotificationItem";
import type { NotificationType } from "@/utils/notifications";

type Filter = "all" | NotificationType | "unread";

const filters: TabOption<Filter>[] = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "signal", label: "Signals" },
  { value: "event", label: "Events" },
  { value: "announcement", label: "Announcements" },
  { value: "system", label: "System" },
  { value: "tip", label: "Tips" },
];

const Notifications: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Filter>("all");
  const [limit, setLimit] = useState(20);

  // Determine query options based on active tab
  const queryOptions = {
    limit,
    ...(activeTab === "unread" ? { unreadOnly: true } : {}),
    ...(activeTab !== "all" && activeTab !== "unread" ? { type: activeTab } : {}),
  };

  const { data: notifications, isLoading, isError, refetch } = useNotifications(queryOptions);
  const markAllAsReadMutation = useMarkAllAsRead();

  const handleMarkAllAsRead = () => {
    markAllAsReadMutation.mutate(undefined, {
      onSuccess: () => {
        refetch();
      },
    });
  };

  const handleLoadMore = () => {
    setLimit((prev) => prev + 20);
  };

  const unreadCount = notifications?.filter((n) => !n.read).length || 0;

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl">
        <PageHeader
          eyebrow="Account"
          title="Notifications"
          description="Updates on signals, events and announcements."
          actions={
            <>
              {unreadCount > 0 && (
                <Button variant="outline" onClick={handleMarkAllAsRead} disabled={markAllAsReadMutation.isPending}>
                  <CheckCheck />
                  Mark all read ({unreadCount})
                </Button>
              )}
              <Button asChild variant="ghost">
                <Link to="/dashboard/notification-preferences">
                  <Settings />
                  Preferences
                </Link>
              </Button>
            </>
          }
        >
          <SlidingTabs label="Filter notifications" kind="filter" options={filters} value={activeTab} onChange={setActiveTab} />
        </PageHeader>

        {isLoading ? (
          <ListSkeleton rows={4} />
        ) : isError && !notifications ? (
          <LoadError what="your notifications" onRetry={() => refetch()} />
        ) : notifications && notifications.length > 0 ? (
          <>
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              <AnimatePresence initial={false}>
                {notifications.map((notification) => (
                  <NotificationItem key={notification.id} notification={notification} />
                ))}
              </AnimatePresence>
            </div>

            {notifications.length >= limit && (
              <div className="mt-6 text-center">
                <Button onClick={handleLoadMore} variant="outline">
                  Show more
                </Button>
              </div>
            )}
          </>
        ) : (
          <EmptyState
            icon={Bell}
            title={activeTab === "unread" ? "You're up to date" : "No notifications"}
            description={
              activeTab === "unread"
                ? "You have no unread notifications."
                : activeTab === "all"
                  ? "Updates on signals, events and announcements will appear here."
                  : `You have no ${activeTab} notifications yet.`
            }
            action={
              activeTab !== "all" && (
                <Button variant="outline" size="sm" onClick={() => setActiveTab("all")}>
                  Show all
                </Button>
              )
            }
          />
        )}
      </div>
    </DashboardLayout>
  );
};

export default Notifications;
