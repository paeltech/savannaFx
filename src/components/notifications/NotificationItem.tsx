import React from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { tween } from "@/lib/animations";
import {
  getNotificationHref,
  getNotificationIcon,
  getNotificationColor,
  formatRelativeTime,
  type Notification,
} from "@/utils/notifications";
import { useMarkAsRead, useDeleteNotification } from "@/hooks/use-notifications";

interface NotificationItemProps {
  notification: Notification;
  compact?: boolean;
  onClose?: () => void;
}

const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  compact = false,
  onClose,
}) => {
  const navigate = useNavigate();
  const markAsReadMutation = useMarkAsRead();
  const deleteNotificationMutation = useDeleteNotification();

  const Icon = getNotificationIcon(notification.notification_type);
  const iconColor = getNotificationColor(notification.notification_type);

  // In the dropdown, messages are cut short, so unlinked ones open the full list.
  const href = getNotificationHref(notification) ?? (compact ? "/dashboard/notifications" : null);

  const handleClick = () => {
    if (!notification.read) {
      markAsReadMutation.mutate(notification.id);
    }
    if (href) {
      navigate(href);
      onClose?.();
    }
  };

  const interactive = !notification.read || !!href;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, height: 0 }}
      transition={tween("fast")}
      className={cn("group relative overflow-hidden", !notification.read && "bg-primary-muted/50")}
    >
      <button
        type="button"
        onClick={handleClick}
        disabled={!interactive}
        className={cn(
          "flex w-full items-start gap-3 text-left transition-colors focus-visible:outline-offset-[-2px] disabled:cursor-default",
          compact ? "p-4 pr-11" : "p-4 pr-12 sm:px-5 sm:pr-14",
          interactive && "hover:bg-surface-raised",
        )}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface-raised">
          <Icon aria-hidden="true" className={cn(iconColor, "h-[18px] w-[18px]")} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            {!notification.read && (
              <span className="h-2 w-2 shrink-0 rounded-full bg-primary">
                <span className="sr-only">Unread:</span>
              </span>
            )}
            <span className={cn("text-sm", compact ? "truncate" : "break-words", notification.read ? "text-foreground-secondary" : "font-bold text-foreground")}>
              {notification.title}
            </span>
          </span>
          <span className={cn("mt-1 block text-sm text-muted-foreground", compact && "line-clamp-2")}>
            {notification.message}
          </span>
          <span className="type-caption mt-1.5 block text-foreground-subtle">
            {formatRelativeTime(notification.created_at)}
          </span>
        </span>
        {href && <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 self-center text-foreground-subtle" />}
      </button>
      <button
        type="button"
        onClick={() => deleteNotificationMutation.mutate(notification.id)}
        className="absolute right-2 top-3 flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
        aria-label={`Delete notification: ${notification.title}`}
      >
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  );
};

export default NotificationItem;
