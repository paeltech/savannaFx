import React, { useState } from 'react';
import { router } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { supabase } from '../../lib/supabase';
import AuthLayout, { AuthLink, AuthSuccess, FormError } from '../../components/auth/AuthLayout';
import { haptic } from '../../components/motion';
import { Button, Input } from '../../components/ui';

// Redirect URL for password reset email. Add this exact URL to Supabase Auth > URL Configuration > Redirect URLs.
const PASSWORD_RESET_REDIRECT_URL = 'savannafx://auth/reset-password';

type Errors = { email?: string; form?: string };

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [errorKey, setErrorKey] = useState(0);

  const showErrors = (next: Errors) => {
    setErrors(next);
    setErrorKey((k) => k + 1);
  };

  const handleSendResetLink = async () => {
    const trimmed = email.trim();
    if (!trimmed) {
      haptic('error');
      showErrors({ email: 'Please enter your email address' });
      return;
    }

    setErrors({});
    try {
      setLoading(true);
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo: PASSWORD_RESET_REDIRECT_URL,
      });

      if (error) {
        showErrors({ form: error.message || 'An error occurred' });
        return;
      }

      setSent(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred';
      showErrors({ form: message || 'An error occurred' });
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthSuccess
        title="Check your email"
        message="We've sent you a link to reset your password. Open the link from this device to set a new password."
        actionLabel="Back to log in"
        onAction={() => router.replace('/auth/login')}
      />
    );
  }

  return (
    <AuthLayout
      back="/auth/login"
      title="Reset password"
      subtitle="Enter your email and we'll send you a link to reset your password."
      footer={<AuthLink label="Back to log in" disabled={loading} onPress={() => router.dismissTo('/auth/login')} />}
    >
      <Input
        label="Email"
        icon={Mail}
        placeholder="you@example.com"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          if (errors.email) setErrors({});
        }}
        error={errors.email}
        errorKey={errorKey}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        editable={!loading}
        autoComplete="email"
        returnKeyType="send"
        onSubmitEditing={() => {
          if (!loading) void handleSendResetLink();
        }}
      />

      <FormError message={errors.form} errorKey={errorKey} />

      <Button label={loading ? 'Sending...' : 'Send reset link'} size="lg" fullWidth loading={loading} onPress={handleSendResetLink} />
    </AuthLayout>
  );
}
