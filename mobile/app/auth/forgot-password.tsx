import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';
import AuthField from '../../components/auth/AuthField';
import AuthLayout, { AuthLink, AuthStatus, FormError } from '../../components/auth/AuthLayout';
import { FieldPresets, useAuthForm, useAutoFocus, useSubmit, validateEmail } from '../../components/auth/useAuthForm';
import { Button, Text } from '../../components/ui';

// Redirect URL for password reset email. Add this exact URL to Supabase Auth > URL Configuration > Redirect URLs.
const PASSWORD_RESET_REDIRECT_URL = 'savannafx://auth/reset-password';

export default function ForgotPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const prefill = typeof params.email === 'string' ? params.email : '';
  const form = useAuthForm({ email: validateEmail }, { email: prefill });
  const { email } = form.values;
  const { loading, run } = useSubmit();
  const [sent, setSent] = useState(false);
  useAutoFocus(form.focus, prefill ? null : 'email');

  const handleSendResetLink = () => {
    if (loading || !form.validate()) return;
    const trimmed = email.trim();
    void run(async () => {
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
          redirectTo: PASSWORD_RESET_REDIRECT_URL,
        });

        if (error) {
          form.fail(error.message || 'An error occurred');
          return;
        }

        setSent(true);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'An error occurred';
        form.fail(message || 'An error occurred');
      }
    });
  };

  if (sent) {
    return (
      <AuthStatus
        title="Check your email"
        message={
          <>
            We sent a reset link to <Text inline weight="bold" tone="default">{email.trim()}</Text>. Open it on this device.
          </>
        }
        actionLabel="Back to log in"
        onAction={() => router.replace('/auth/login')}
      />
    );
  }

  return (
    <AuthLayout
      back="/auth/login"
      title="Reset password"
      subtitle="We'll email you a reset link."
      action={
        <>
          <FormError message={form.formError} errorKey={form.attempt} />
          <Button label={loading ? 'Sending…' : 'Send reset link'} size="lg" fullWidth loading={loading} onPress={handleSendResetLink} />
        </>
      }
      secondary={<AuthLink label="Back to log in" disabled={loading} onPress={() => router.dismissTo('/auth/login')} />}
    >
      <AuthField
        label="Email"
        placeholder="you@example.com"
        {...FieldPresets.email}
        {...form.field('email', handleSendResetLink)}
        returnKeyType="send"
        editable={!loading}
      />
    </AuthLayout>
  );
}
