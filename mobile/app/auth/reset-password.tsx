import React, { useState, useEffect } from 'react';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { Link2Off } from 'lucide-react-native';
import { supabase } from '../../lib/supabase';
import AuthField from '../../components/auth/AuthField';
import AuthLayout, { AuthLink, AuthStatus, FormError } from '../../components/auth/AuthLayout';
import PasswordRules from '../../components/auth/PasswordRules';
import { FieldPresets, LENGTH_RULE, MIN_PASSWORD, type PasswordRule, useAuthForm, useSubmit } from '../../components/auth/useAuthForm';
import { Button, Skeleton, Text } from '../../components/ui';

const RULES: PasswordRule[] = [
  LENGTH_RULE,
  { label: 'One uppercase letter', test: (v) => /[A-Z]/.test(v) },
  { label: 'One lowercase letter', test: (v) => /[a-z]/.test(v) },
  { label: 'One number', test: (v) => /\d/.test(v) },
];

const NEW_PASSWORD = {
  ...FieldPresets.newPassword,
  passwordRules: `minlength: ${MIN_PASSWORD}; required: lower; required: upper; required: digit;`,
};

function parseHashFragment(url: string | null): Record<string, string> {
  if (!url || !url.includes('#')) return {};
  const hash = url.split('#')[1];
  if (!hash) return {};
  const params: Record<string, string> = {};
  hash.split('&').forEach((part) => {
    const [key, value] = part.split('=');
    if (key && value) params[decodeURIComponent(key)] = decodeURIComponent(value);
  });
  return params;
}

export default function ResetPasswordScreen() {
  const form = useAuthForm({
    password: (v: string) =>
      v.length < MIN_PASSWORD
        ? `Use at least ${MIN_PASSWORD} characters`
        : !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(v)
          ? 'Meet all the requirements below'
          : undefined,
    confirmPassword: (v: string, all) => (!v && all.password ? 'Confirm your password' : v !== all.password ? 'Passwords do not match' : undefined),
  });
  const { password, confirmPassword } = form.values;
  const { loading: submitting, run } = useSubmit();
  const [loading, setLoading] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let mounted = true;

    const applySessionFromUrl = async (url: string) => {
      const params = parseHashFragment(url);
      const accessToken = params.access_token;
      const refreshToken = params.refresh_token;
      const type = params.type;

      if (type !== 'recovery' || !accessToken) {
        if (mounted) {
          setTokenValid(false);
          setErrorMessage('Invalid or expired reset link. Request a new one.');
        }
        return;
      }

      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken || '',
      });

      if (!mounted) return;
      if (error) {
        setTokenValid(false);
        setErrorMessage('Invalid or expired reset link. Request a new one.');
        return;
      }
      setTokenValid(true);
      setErrorMessage(null);
    };

    const handleUrl = async (url: string | null) => {
      if (!url) {
        if (mounted) {
          setTokenValid(false);
          setErrorMessage('Open the reset link from your email to set a new password.');
        }
        return;
      }
      await applySessionFromUrl(url);
    };

    Linking.getInitialURL()
      .then(handleUrl)
      .catch(() => {
        if (mounted) {
          setTokenValid(false);
          setErrorMessage('Could not read reset link.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = () => {
    if (submitting || !form.validate()) return;

    void run(async () => {
      try {
        const { data, error } = await supabase.auth.updateUser({ password });

        if (error) {
          form.fail(error.message || 'An error occurred');
          return;
        }

        // Stop pushes to signed-out devices. Signing in again registers them.
        if (data.user) {
          const { error: tokenError } = await supabase.from('push_tokens').delete().eq('user_id', data.user.id);
          if (tokenError) console.warn('Could not clear push tokens:', tokenError.message);
        }

        await supabase.auth.signOut();

        setDone(true);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'An error occurred';
        form.fail(message || 'An error occurred');
      }
    });
  };

  const toLogin = () => router.replace('/auth/login');

  if (loading) {
    return (
      <AuthLayout onBack={toLogin}>
        <Text tone="muted" accessibilityLiveRegion="polite">
          Checking your link…
        </Text>
        <Skeleton height={60} radius={16} />
        <Skeleton height={60} radius={16} />
      </AuthLayout>
    );
  }

  if (!tokenValid) {
    return (
      <AuthStatus
        onBack={toLogin}
        icon={Link2Off}
        title="Invalid or expired link"
        message={errorMessage || 'Open the reset link from your email to set a new password.'}
        actionLabel="Request new link"
        onAction={() => router.replace('/auth/forgot-password')}
        secondary={<AuthLink label="Back to log in" onPress={toLogin} />}
      />
    );
  }

  if (done) {
    return <AuthStatus onBack={toLogin} title="Password updated" message="Log in with your new password." actionLabel="Continue to log in" onAction={toLogin} />;
  }

  return (
    <AuthLayout
      onBack={toLogin}
      title="Set new password"
      action={
        <>
          <FormError message={form.formError} errorKey={form.attempt} />
          <Button label={submitting ? 'Updating…' : 'Reset password'} size="lg" fullWidth loading={submitting} onPress={handleSubmit} />
        </>
      }
      secondary={<AuthLink label="Back to log in" disabled={submitting} onPress={toLogin} />}
    >
      <AuthField label="New password" {...NEW_PASSWORD} {...form.field('password', 'confirmPassword')} onBlur={undefined} editable={!submitting} />
      <PasswordRules rules={RULES} value={password} invalid={Boolean(form.errors.password)} />
      <AuthField
        label="Confirm password"
        {...NEW_PASSWORD}
        {...form.field('confirmPassword', handleSubmit)}
        hint={confirmPassword && confirmPassword === password ? 'Passwords match' : undefined}
        editable={!submitting}
      />
    </AuthLayout>
  );
}
