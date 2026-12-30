"use client";

import React from "react";
import { useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import supabase from "@/integrations/supabase/client";
import { showError, showSuccess } from "@/utils/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AuthLayout from "@/components/auth-layout/AuthLayout";
import { authInput, authLabel, authLink, authSubmit } from "@/components/auth-layout/styles";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    try {
      const redirectUrl = `${window.location.origin}/reset-password`;

      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo: redirectUrl,
      });

      if (error) {
        showError(error.message);
        return;
      }

      showSuccess(
        "Password reset email sent! Check your inbox and follow the link to set a new password."
      );
      form.reset();
      navigate("/login", { replace: true });
    } catch (error) {
      showError("An error occurred. Please try again.");
      console.error("Forgot password error:", error);
    }
  };

  return (
    <AuthLayout
      title="Reset password"
      description="Enter your email and we'll send you a link to reset your password."
      back={{ to: "/login", label: "Back to log in" }}
      footer={
        <>
          Remember your password?{" "}
          <Link to="/login" className={authLink}>
            Log in
          </Link>
        </>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={authLabel}>Email address</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" placeholder="Enter your email" className={authInput} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className={authSubmit} disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Sending..." : "Send reset link"}
          </Button>
        </form>
      </Form>
    </AuthLayout>
  );
};

export default ForgotPassword;
