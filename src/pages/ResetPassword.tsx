"use client";

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import supabase from "@/integrations/supabase/client";
import { showError, showSuccess } from "@/utils/toast";
import { Button } from "@/components/ui/button";
import AuthLayout, { AuthLoading } from "@/components/auth-layout/AuthLayout";
import PasswordInput from "@/components/auth-layout/PasswordInput";
import { authLabel, authLink, authSubmit } from "@/components/auth-layout/styles";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        "Password must contain at least one uppercase letter, one lowercase letter, and one number"
      ),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

const ResetPassword: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isValidToken, setIsValidToken] = useState(false);
  const navigate = useNavigate();

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    // Check if we have a valid session or token
    const checkToken = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        // Check for token in URL hash (Supabase redirects with hash fragments)
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get("access_token");
        const type = hashParams.get("type");

        if (type === "recovery" && accessToken) {
          // We have a recovery token, set the session
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: hashParams.get("refresh_token") || "",
          });

          if (sessionError) {
            showError("Invalid or expired reset link. Please request a new one.");
            setIsValidToken(false);
            setLoading(false);
            setTimeout(() => navigate("/"), 3000);
            return;
          }

          setIsValidToken(true);
        } else if (session) {
          // Already have a session (user might be logged in)
          setIsValidToken(true);
        } else {
          // No valid token or session
          showError("Invalid or expired reset link. Please request a new one.");
          setIsValidToken(false);
          setTimeout(() => navigate("/"), 3000);
        }
      } catch (error) {
        console.error("Token check error:", error);
        showError("An error occurred while validating the reset link.");
        setIsValidToken(false);
        setTimeout(() => navigate("/"), 3000);
      } finally {
        setLoading(false);
      }
    };

    checkToken();
  }, [navigate]);

  const onSubmit = async (values: ResetPasswordFormValues) => {
    try {
      const { error } = await supabase.auth.updateUser({
        password: values.password,
      });

      if (error) {
        showError(error.message);
        return;
      }

      showSuccess("Password reset successfully! You can now sign in with your new password.");
      form.reset();
      
      // Sign out the user after password reset (they'll need to sign in again)
      await supabase.auth.signOut();
      
      setTimeout(() => {
        navigate("/");
      }, 2000);
    } catch (error) {
      showError("An error occurred. Please try again.");
      console.error("Reset password error:", error);
    }
  };

  if (loading) return <AuthLoading label="Validating reset link..." />;

  if (!isValidToken) {
    return (
      <AuthLayout
        title="Invalid reset link"
        description="The password reset link is invalid or has expired. Please request a new one."
      >
        <Button onClick={() => navigate("/")} className={authSubmit}>
          Go to home
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Reset your password"
      description="Use at least 8 characters with an uppercase letter, a lowercase letter and a number."
      footer={
        <>
          Remember your password?{" "}
          <button type="button" onClick={() => navigate("/login")} className={authLink}>
            Log in
          </button>
        </>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={authLabel}>New password</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="new-password" placeholder="Enter your new password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={authLabel}>Confirm password</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="new-password" placeholder="Confirm your new password" visible={showConfirmPassword} onToggle={() => setShowConfirmPassword(!showConfirmPassword)} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" className={authSubmit} disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Saving..." : "Reset password"}
          </Button>
        </form>
      </Form>
    </AuthLayout>
  );
};

export default ResetPassword;
