import React from 'react';
import { router } from 'expo-router';
import { formatAuthErrorMessage } from '../../lib/auth-errors';
import { supabase, canReachSupabase } from '../../lib/supabase';
import { BRAND } from '../../content/brand';
import AuthField from '../../components/auth/AuthField';
import AuthLayout, { AuthLink, FormError } from '../../components/auth/AuthLayout';
import { FieldPresets, isEmail, useAuthForm, useSubmit, validateEmail } from '../../components/auth/useAuthForm';
import { Button, resetTo, Space } from '../../components/ui';

export default function LoginScreen() {
  const form = useAuthForm({
    email: validateEmail,
    password: (value) => (value ? undefined : 'Enter your password'),
  });
  const { email, password } = form.values;
  const { loading, run } = useSubmit();

  const handleLogin = () => {
    if (loading || !form.validate()) return;
    void run(async () => {
      try {
        const reachable = await canReachSupabase();
        if (!reachable) {
          form.fail('SavannaFX could not reach the server. Check Wi‑Fi or cellular data, turn off VPN if you use one, then try again.');
          return;
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          form.fail(formatAuthErrorMessage(error));
          return;
        }

        if (data.session) {
          resetTo('/home');
        }
      } catch (error: unknown) {
        form.fail(formatAuthErrorMessage(error));
      }
    });
  };

  const forgotPassword = () =>
    router.push(isEmail(email) ? { pathname: '/auth/forgot-password', params: { email: email.trim() } } : '/auth/forgot-password');

  return (
    <AuthLayout
      back="/"
      title="Log in"
      subtitle={'Welcome back.\nContinue where you left off.'}
      action={
        <>
          <FormError message={form.formError} errorKey={form.attempt} />
          <Button label={loading ? 'Logging in…' : 'Log in'} size="lg" fullWidth loading={loading} onPress={handleLogin} />
        </>
      }
      secondary={<AuthLink prompt="New to SavannaFX?" label={BRAND.cta} disabled={loading} onPress={() => router.push('/auth/signup')} />}
    >
      <AuthField label="Email" placeholder="you@example.com" {...FieldPresets.username} {...form.field('email', 'password')} editable={!loading} />
      <AuthField label="Password" {...FieldPresets.password} {...form.field('password', handleLogin)} editable={!loading} />
      <AuthLink label="Forgot password?" disabled={loading} onPress={forgotPassword} style={{ alignSelf: 'flex-end', marginTop: -Space.xs }} />
    </AuthLayout>
  );
}
