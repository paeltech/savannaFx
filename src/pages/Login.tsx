"use client";

import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import supabase from "@/integrations/supabase/client";
import { showError, showSuccess } from "@/utils/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AuthLayout, { AuthLoading } from "@/components/auth-layout/AuthLayout";
import PasswordInput from "@/components/auth-layout/PasswordInput";
import { usePendingDestination } from "@/components/auth-layout/use-pending-destination";
import { authInput, authLabel, authLink, authSubmit } from "@/components/auth-layout/styles";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { Link } from "react-router-dom";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const Login: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { session, loading } = useSupabaseSession();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const destination = usePendingDestination();

  // Redirect if already authenticated
  useEffect(() => {
    if (!loading && session) {
      const redirectPath = sessionStorage.getItem("redirectAfterLogin") || destination.current || "/dashboard";
      sessionStorage.removeItem("redirectAfterLogin");
      navigate(redirectPath, { replace: true });
    }
  }, [session, loading, navigate, destination]);

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        showError(error.message);
        return;
      }

      showSuccess("Successfully signed in!");
      form.reset();
      
      // Check if there's a redirect path stored
      const redirectPath = sessionStorage.getItem("redirectAfterLogin") || destination.current;
      if (redirectPath) {
        sessionStorage.removeItem("redirectAfterLogin");
        navigate(redirectPath, { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (error) {
      showError("An error occurred. Please try again.");
      console.error("Login error:", error);
    }
  };

  if (loading) return <AuthLoading />;

  // Don't render if already authenticated (redirect will happen)
  if (session) {
    return null;
  }

  return (
    <AuthLayout
      title="Log in"
      description="Welcome back. Continue where you left off."
      line="Clarity before action."
      footer={
        <>
          New to SavannaFX?{" "}
          <Link to="/signup" className={authLink}>
            Start learning
          </Link>
        </>
      }
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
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

          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={authLabel}>Password</FormLabel>
                <FormControl>
                  <PasswordInput autoComplete="current-password" placeholder="Enter your password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex justify-end !mt-2">
            <Link to="/forgot-password" className={`${authLink} text-sm`}>
              Forgot password?
            </Link>
          </div>

          <Button type="submit" className={authSubmit} disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Logging in..." : "Log in"}
          </Button>
        </form>
      </Form>
    </AuthLayout>
  );
};

export default Login;
