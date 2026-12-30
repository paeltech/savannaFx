import React, { useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { IconTile, ListSkeleton, Tag } from "@/components/dashboard/ui";
import PageHeader from "@/components/common/PageHeader";
import RiskNote from "@/components/common/RiskNote";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Mail, MessageSquare, Send, ShieldAlert, ShieldCheck, type LucideIcon } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import supabase from "@/integrations/supabase/client";
import { showSuccess, showError } from "@/utils/toast";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";

interface UserProfile {
  id: string;
  phone_number: string | null;
  phone_verified: boolean;
  whatsapp_notifications_enabled: boolean;
  email_notifications_enabled: boolean;
  telegram_notifications_enabled: boolean;
}

const NotificationPreferences: React.FC = () => {
  const { session } = useSupabaseSession();
  const queryClient = useQueryClient();
  const [phoneNumber, setPhoneNumber] = useState(
    () => queryClient.getQueryData<UserProfile>(["user-profile", session?.user?.id])?.phone_number ?? "",
  );

  // Fetch user profile
  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ["user-profile", session?.user?.id],
    queryFn: async () => {
      if (!session?.user?.id) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();

      if (error) throw error;
      if (data?.phone_number) {
        setPhoneNumber(data.phone_number);
      }
      return data;
    },
    enabled: !!session?.user?.id,
  });

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (updates: Partial<UserProfile>) => {
      if (!session?.user?.id) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("user_profiles")
        .update(updates)
        .eq("id", session.user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
      showSuccess("Notification preferences updated");
    },
    onError: (error: Error) => {
      showError(error.message || "Failed to update preferences");
    },
  });

  const handleToggle = (field: keyof UserProfile, value: boolean) => {
    updateProfileMutation.mutate({ [field]: value });
  };

  const handlePhoneUpdate = async () => {
    if (!phoneNumber) {
      showError("Please enter a phone number");
      return;
    }

    updateProfileMutation.mutate({
      phone_number: phoneNumber,
      phone_verified: false, // Reset verification when phone changes
    });
  };

  const saving = updateProfileMutation.isPending;
  const channels: {
    field: "whatsapp_notifications_enabled" | "email_notifications_enabled" | "telegram_notifications_enabled";
    icon: LucideIcon;
    title: string;
    description: string;
    checked: boolean;
    disabled: boolean;
  }[] = [
    {
      field: "whatsapp_notifications_enabled",
      icon: MessageSquare,
      title: "WhatsApp",
      description: profile?.phone_number ? "Signal alerts on WhatsApp." : "Add a phone number to use WhatsApp alerts.",
      checked: profile?.whatsapp_notifications_enabled ?? true,
      disabled: !profile?.phone_number || saving,
    },
    {
      field: "email_notifications_enabled",
      icon: Mail,
      title: "Email",
      description: "Signal summaries by email.",
      checked: profile?.email_notifications_enabled ?? true,
      disabled: saving,
    },
    {
      field: "telegram_notifications_enabled",
      icon: Send,
      title: "Telegram",
      description: "Not available yet.",
      checked: profile?.telegram_notifications_enabled ?? false,
      disabled: true, // Disabled until Telegram integration is ready
    },
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl">
        <PageHeader eyebrow="Account" title="Preferences" description="Choose how you receive signal notifications." />

        {isLoading ? (
          <ListSkeleton rows={4} />
        ) : (
          <div className="space-y-6">
            <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <h2 className="type-h4">WhatsApp number</h2>
                {profile?.phone_verified ? (
                  <Tag tone="gain" icon={ShieldCheck}>Verified</Tag>
                ) : (
                  <Tag tone="warning" icon={ShieldAlert}>Not verified</Tag>
                )}
              </div>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  handlePhoneUpdate();
                }}
              >
                <Label htmlFor="phone" className="type-label">Phone number</Label>
                <div className="mt-2 flex gap-2">
                  <Input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+255123456789"
                    aria-describedby="phone-hint"
                    className="h-11 flex-1 tabular-nums"
                  />
                  <Button type="submit" size="lg" disabled={saving} className="px-5 font-bold">
                    Save
                  </Button>
                </div>
                <p id="phone-hint" className="type-caption mt-2 text-muted-foreground">
                  Include your country code, such as +255 for Tanzania.
                  {!profile?.phone_verified && " Phone verification is not available yet."}
                </p>
              </form>
            </section>

            <section className="rounded-xl border border-border bg-card">
              <h2 className="type-h4 px-5 pb-2 pt-5 sm:px-6">Notification channels</h2>
              <ul className="divide-y divide-border">
                {channels.map((channel) => (
                  <li key={channel.field} className="flex items-center gap-4 px-5 py-4 sm:px-6">
                    <IconTile icon={channel.icon} className="bg-surface-raised text-foreground-secondary" />
                    <div className="min-w-0 flex-1">
                      <Label htmlFor={channel.field} className="type-label">{channel.title}</Label>
                      <p id={`${channel.field}-hint`} className="type-body-small mt-0.5 text-muted-foreground">
                        {channel.description}
                      </p>
                    </div>
                    <Switch
                      id={channel.field}
                      aria-describedby={`${channel.field}-hint`}
                      checked={channel.checked}
                      onCheckedChange={(checked) => handleToggle(channel.field, checked)}
                      disabled={channel.disabled}
                    />
                  </li>
                ))}
              </ul>
            </section>

            <RiskNote tone="info" title="Who receives alerts">
              Signal notifications need an active signal subscription. WhatsApp notifications also need a verified phone number.
            </RiskNote>

            <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div>
                <h2 className="type-h4">Delete account</h2>
                <p className="type-body-small mt-1 text-muted-foreground">
                  You have the right to request deletion of your account and all associated data in accordance with our{" "}
                  <Link to="/privacy" className="text-foreground underline underline-offset-4">Privacy Policy</Link>.
                </p>
              </div>
              <Button asChild variant="outline" className="shrink-0 border-loss/40 text-loss hover:bg-loss-muted hover:text-loss">
                <Link to="/dashboard/delete-account">Request deletion</Link>
              </Button>
            </section>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default NotificationPreferences;
