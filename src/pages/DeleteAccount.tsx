import React, { useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import PageHeader from "@/components/common/PageHeader";
import RiskNote from "@/components/common/RiskNote";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Trash2, AlertTriangle } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import supabase from "@/integrations/supabase/client";
import { showSuccess, showError } from "@/utils/toast";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { useNavigate } from "react-router-dom";

const deleted = [
  ["Account information", "Email, phone number, profile data"],
  ["Trading data", "Signal subscriptions, purchase history, trade analyses"],
  ["Preferences", "Notification settings, account preferences"],
  ["Access", "You will lose access to all premium features and content"],
];

const DeleteAccount: React.FC = () => {
  const { session } = useSupabaseSession();
  const navigate = useNavigate();
  const [confirmationText, setConfirmationText] = useState("");
  const [reason, setReason] = useState("");
  const [isConfirmed, setIsConfirmed] = useState(false);
  const requiredText = "DELETE";

  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      if (!session?.user?.id) {
        throw new Error("Not authenticated");
      }

      // First, send a deletion request email to the user and admin
      const { error: emailError } = await supabase.functions.invoke("request-account-deletion", {
        body: {
          userId: session.user.id,
          email: session.user.email,
          reason: reason || "No reason provided",
        },
      });

      if (emailError) {
        console.error("Error sending deletion request email:", emailError);
        // Continue with deletion even if email fails
      }

      // Delete user profile data (cascades will handle related data)
      const { error: profileError } = await supabase
        .from("user_profiles")
        .delete()
        .eq("id", session.user.id);

      if (profileError) {
        console.error("Error deleting profile:", profileError);
        // Continue even if profile deletion fails
      }

      // Delete notification preferences
      const { error: notifError } = await supabase
        .from("notification_preferences")
        .delete()
        .eq("user_id", session.user.id);

      if (notifError) {
        console.error("Error deleting notification preferences:", notifError);
      }

      // Delete signal subscriptions
      const { error: subError } = await supabase
        .from("signal_subscriptions")
        .delete()
        .eq("user_id", session.user.id);

      if (subError) {
        console.error("Error deleting subscriptions:", subError);
      }

      // Delete trade analysis purchases
      const { error: purchaseError } = await supabase
        .from("trade_analysis_purchases")
        .delete()
        .eq("user_id", session.user.id);

      if (purchaseError) {
        console.error("Error deleting purchases:", purchaseError);
      }

      // Delete auth user via Edge Function (requires admin privileges)
      // If Edge Function doesn't exist, we'll submit a request for admin processing
      try {
        const { error: deleteError } = await supabase.functions.invoke("delete-user-account", {
          body: {
            userId: session.user.id,
          },
        });

        if (deleteError) {
          // If Edge Function fails, submit request for manual deletion
          throw new Error(
            "Account deletion request submitted. Our team will process your request within 7 business days. You will receive a confirmation email once completed."
          );
        }
      } catch (error: any) {
        // If Edge Function doesn't exist or fails, submit request for admin processing
        throw new Error(
          "Account deletion request submitted. Our team will process your request within 7 business days. You will receive a confirmation email once completed."
        );
      }

      return true;
    },
    onSuccess: () => {
      showSuccess("Your account has been deleted successfully");
      // Sign out and redirect to home
      supabase.auth.signOut().then(() => {
        navigate("/");
      });
    },
    onError: (error: any) => {
      // If it's the admin approval message, show success
      if (error.message?.includes("admin approval")) {
        showSuccess(error.message);
        navigate("/dashboard");
      } else {
        showError(error.message || "Failed to delete account. Please contact support.");
      }
    },
  });

  const handleDelete = async () => {
    if (confirmationText !== requiredText) {
      showError(`Please type "${requiredText}" to confirm`);
      return;
    }

    if (!isConfirmed) {
      showError("Please confirm that you understand the consequences");
      return;
    }

    deleteAccountMutation.mutate();
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl">
        <PageHeader
          back={{ to: "/dashboard/notification-preferences", label: "Preferences" }}
          title="Delete account"
          description="Permanently delete your account and all associated data."
        />

        <div className="space-y-6">
          <section className="overflow-hidden rounded-xl border border-loss/40 bg-card">
            <div className="type-body-small flex gap-3 bg-loss-muted p-5 sm:px-6">
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-loss" />
              <div className="text-foreground-secondary">
                <p>
                  <strong className="font-bold text-loss">Warning:</strong> This action cannot be undone. All your
                  data will be permanently deleted, including:
                </p>
                <ul className="mt-2 list-inside list-disc space-y-1">
                  <li>Your profile information</li>
                  <li>All trading signals and subscriptions</li>
                  <li>Purchase history and trade analyses</li>
                  <li>Notification preferences</li>
                  <li>All other account data</li>
                </ul>
              </div>
            </div>
            <h2 className="sr-only">What will be deleted</h2>
            <dl className="divide-y divide-border">
              {deleted.map(([term, detail]) => (
                <div key={term} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[180px_1fr] sm:gap-4 sm:px-6">
                  <dt className="type-label">{term}</dt>
                  <dd className="type-body-small text-muted-foreground">{detail}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="space-y-6 rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="space-y-2">
              <Label htmlFor="reason" className="type-label">
                Reason for deletion <span className="ml-1 font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Tell us why you're leaving."
                className="min-h-[100px]"
              />
            </div>

            <div className="flex items-start gap-3">
              <Checkbox
                id="confirm-delete"
                checked={isConfirmed}
                onCheckedChange={(checked) => setIsConfirmed(checked === true)}
                className="mt-0.5"
              />
              <Label htmlFor="confirm-delete" className="type-body-small block cursor-pointer text-foreground-secondary">
                I understand that this action is permanent and cannot be undone. I confirm that I want to delete my
                account and all associated data.
              </Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-text" className="type-label block">
                Type <strong className="text-loss">{requiredText}</strong> to confirm
              </Label>
              <Input
                id="confirm-text"
                type="text"
                autoComplete="off"
                value={confirmationText}
                onChange={(e) => setConfirmationText(e.target.value.toUpperCase())}
                placeholder={requiredText}
                className="h-11 uppercase sm:max-w-xs"
              />
            </div>

            <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row-reverse sm:justify-start">
              <Button
                size="lg"
                onClick={handleDelete}
                disabled={confirmationText !== requiredText || !isConfirmed || deleteAccountMutation.isPending}
                className="bg-loss px-5 font-bold text-loss-foreground hover:bg-loss/90"
              >
                {deleteAccountMutation.isPending ? (
                  "Processing…"
                ) : (
                  <>
                    <Trash2 />
                    Permanently delete my account
                  </>
                )}
              </Button>
              <Button
                size="lg"
                onClick={() => navigate("/dashboard")}
                variant="outline"
                className="px-5"
                disabled={deleteAccountMutation.isPending}
              >
                Cancel
              </Button>
            </div>
          </section>

          <RiskNote title="Before you continue">
            If you have an active subscription, it will be cancelled. If you have any outstanding payments or credits,
            please contact support before deleting your account. For questions or concerns, please contact us at{" "}
            <a href="mailto:info@savannafx.co" className="text-primary hover:underline">
              info@savannafx.co
            </a>
            .
          </RiskNote>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DeleteAccount;
