import React, { useState, useEffect, useRef } from 'react';
import type { TextInputInstance } from 'react-native';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { Link2Off, Lock } from 'lucide-react-native';
import { supabase } from '../../lib/supabase';
import AuthLayout, { AuthLink, AuthSuccess, FormError } from '../../components/auth/AuthLayout';
import { haptic } from '../../components/motion';
import { Button, Input, SkeletonDetail, Space, Text } from '../../components/ui';

type Errors = { password?: string; confirmPassword?: string; form?: string };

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
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [tokenValid, setTokenValid] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [errorKey, setErrorKey] = useState(0);
  const confirmRef = useRef<TextInputInstance>(null);

  const showErrors = (next: Errors) => {
    if (!next.form) haptic('error');
    setErrors(next);
    setErrorKey((k) => k + 1);
  };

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

  const validatePassword = (): boolean => {
    if (password.length < 8) {
      showErrors({ password: 'Password must be at least 8 characters.' });
      return false;
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      showErrors({
        password: 'Password must contain at least one uppercase letter, one lowercase letter, and one number.',
      });
      return false;
    }
    if (password !== confirmPassword) {
      showErrors({ confirmPassword: 'Passwords do not match.' });
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validatePassword()) return;

    setErrors({});
    try {
      setSubmitting(true);
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        showErrors({ form: error.message || 'An error occurred' });
        return;
      }

      await supabase.auth.signOut();

      setDone(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred';
      showErrors({ form: message || 'An error occurred' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AuthLayout back={false}>
        <Text variant="bodySmall" tone="muted" style={{ marginTop: Space.lg }}>
          Validating reset link...
        </Text>
        <SkeletonDetail />
      </AuthLayout>
    );
  }

  if (!tokenValid) {
    return (
      <AuthLayout
        back={false}
        icon={Link2Off}
        title="Invalid or expired link"
        subtitle={errorMessage || 'Open the reset link from your email to set a new password.'}
        footer={<AuthLink label="Back to log in" onPress={() => router.replace('/auth/login')} />}
      >
        <Button label="Request new link" size="lg" fullWidth onPress={() => router.replace('/auth/forgot-password')} />
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthSuccess
        title="Password updated"
        message="Your password has been updated. Log in with your new password."
        actionLabel="Continue to log in"
        onAction={() => router.replace('/auth/login')}
      />
    );
  }

  return (
    <AuthLayout
      back={false}
      title="Set new password"
      subtitle="Choose a new password for your SavannaFX account."
      footer={<AuthLink label="Back to log in" disabled={submitting} onPress={() => router.replace('/auth/login')} />}
    >
      <Input
        label="New password"
        icon={Lock}
        placeholder="Create a new password"
        hint="At least 8 characters, with an uppercase letter, a lowercase letter and a number."
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          if (errors.password) setErrors({});
        }}
        error={errors.password}
        errorKey={errorKey}
        secureTextEntry
        editable={!submitting}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => confirmRef.current?.focus()}
      />

      <Input
        ref={confirmRef}
        label="Confirm password"
        icon={Lock}
        placeholder="Repeat your new password"
        value={confirmPassword}
        onChangeText={(value) => {
          setConfirmPassword(value);
          if (errors.confirmPassword) setErrors({});
        }}
        error={errors.confirmPassword}
        errorKey={errorKey}
        secureTextEntry
        editable={!submitting}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={() => {
          if (!submitting) void handleSubmit();
        }}
      />

      <FormError message={errors.form} errorKey={errorKey} />

      <Button label={submitting ? 'Updating...' : 'Reset password'} size="lg" fullWidth loading={submitting} onPress={handleSubmit} style={{ marginTop: Space.sm }} />
    </AuthLayout>
  );
}
