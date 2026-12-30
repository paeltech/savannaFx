import React from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import supabase from "@/integrations/supabase/client";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { showError, showSuccess } from "@/utils/toast";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { FieldRow, TextField } from "./fields";

const schema = z.object({
  email: z.string().email("Please enter a valid email"),
  broker_account_id: z.string().min(3, "Account ID is too short").optional().or(z.literal("")),
  telegram_username: z.string().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

const BrokerVerificationForm: React.FC<{ onSubmitted?: () => void }> = ({ onSubmitted }) => {
  const { session } = useSupabaseSession();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      broker_account_id: "",
      telegram_username: "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    if (!session?.user?.id) {
      showError("You must be signed in to submit verification");
      throw new Error("Not authenticated");
    }
    const payload = {
      user_id: session.user.id,
      email: values.email,
      broker_account_id: values.broker_account_id || null,
      telegram_username: values.telegram_username || null,
      status: "pending",
    };
    const { error } = await supabase.from("broker_verifications").insert(payload);
    if (error) {
      showError(error.message);
      throw error;
    }
    showSuccess("Verification request sent. We'll review it and contact you.");
    form.reset();
    onSubmitted?.();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <TextField name="email" label="Broker account email" type="email" autoComplete="email" placeholder="you@example.com" />
        <FieldRow>
          <TextField name="broker_account_id" label="Account ID" optional placeholder="12345678" />
          <TextField name="telegram_username" label="Telegram" optional placeholder="@yourhandle" />
        </FieldRow>
        <div className="flex justify-end">
          <Button type="submit" size="lg" disabled={form.formState.isSubmitting} className="w-full font-bold sm:w-auto">
            {form.formState.isSubmitting ? "Sending…" : "Send for verification"}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default BrokerVerificationForm;
