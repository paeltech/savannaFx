import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, CheckCheck } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/common/EmptyState";
import { ListSkeleton, LoadError } from "@/components/dashboard/ui";
import { useNotifications, useMarkAllAsRead, useUnreadCount, useNotificationListener } from "@/hooks/use-notifications";
import { spring } from "@/lib/animations";
import NotificationItem from "./NotificationItem";

const NotificationDropdown: React.FC = () => {
  const [open, setOpen] = useState(false);
  const unreadCount = useUnreadCount();
  const { data: notifications, isLoading, isError, refetch } = useNotifications({ limit: 10 });
  const markAllAsReadMutation = useMarkAllAsRead();
  useNotificationListener();
  const close = () => setOpen(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="relative flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-raised hover:text-foreground data-[state=open]:bg-surface-raised data-[state=open]:text-foreground"
          aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
          <AnimatePresence>
            {unreadCount > 0 && (
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                transition={spring("snappy")}
                className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold tabular-nums text-primary-foreground ring-2 ring-background"
              >
                {unreadCount > 9 ? "9+" : unreadCount}
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={12}
        aria-label="Notifications"
        className="w-[380px] max-w-[calc(100vw-24px)] overflow-hidden rounded-xl p-0 shadow-xl"
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <h2 className="type-label text-foreground">Notifications</h2>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => markAllAsReadMutation.mutate()}
              className="-mr-2 h-8 px-2 text-xs text-muted-foreground"
              disabled={markAllAsReadMutation.isPending}
            >
              <CheckCheck />
              Mark all read
            </Button>
          )}
        </div>

        <div className="max-h-[min(400px,60vh)] overflow-y-auto">
          {isLoading ? (
            <ListSkeleton className="p-3" />
          ) : isError ? (
            <LoadError nested what="notifications" onRetry={() => refetch()} />
          ) : notifications && notifications.length > 0 ? (
            <div className="divide-y divide-border">
              <AnimatePresence initial={false}>
                {notifications.map((notification) => (
                  <NotificationItem key={notification.id} notification={notification} compact onClose={close} />
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <EmptyState
              compact
              plain
              icon={Bell}
              title="No notifications yet"
              description="Updates about signals, events and announcements will appear here."
            />
          )}
        </div>

        <div className="border-t border-border p-1.5">
          <Button asChild variant="ghost" className="w-full text-primary">
            <Link to="/dashboard/notifications" onClick={close}>
              View all notifications
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationDropdown;
