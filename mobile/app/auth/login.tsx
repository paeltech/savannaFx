import React, { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import { router } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import { formatAuthErrorMessage } from '../../lib/auth-errors';
import { supabase, canReachSupabase } from '../../lib/supabase';
import AuthLayout, { AuthLink, FormError } from '../../components/auth/AuthLayout';
import { haptic } from '../../components/motion';
import { Button, resetTo, Input, Space } from '../../components/ui';

type Errors = { email?: string; password?: string; form?: string };

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [errorKey, setErrorKey] = useState(0);
  const passwordRef = useRef<TextInputInstance>(null);

  const showErrors = (next: Errors) => {
    setErrors(next);
    setErrorKey((k) => k + 1);
  };

  const handleLogin = async () => {
    if (!email || !password) {
      haptic('error');
      showErrors({
        email: email ? undefined : 'Enter your email address',
        password: password ? undefined : 'Enter your password',
      });
      return;
    }

    setErrors({});
    try {
      setLoading(true);

      const reachable = await canReachSupabase();
      if (!reachable) {
        showErrors({
          form: 'SavannaFX could not reach the server. Check Wi‑Fi or cellular data, turn off VPN if you use one, then try again.',
        });
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        showErrors({ form: formatAuthErrorMessage(error) });
        return;
      }

      if (data.session) {
        resetTo('/home');
      }
    } catch (error: unknown) {
      showErrors({ form: formatAuthErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      back="/"
      title="Welcome back"
      subtitle="Log in to continue where you left off."
      footer={<AuthLink prompt="New to SavannaFX?" label="Create an account" onPress={() => router.push('/auth/signup')} />}
    >
      <Input
        label="Email"
        icon={Mail}
        placeholder="you@example.com"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
        }}
        error={errors.email}
        errorKey={errorKey}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        editable={!loading}
        autoComplete="email"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />

      <Input
        ref={passwordRef}
        label="Password"
        icon={Lock}
        placeholder="Your password"
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
        }}
        error={errors.password}
        errorKey={errorKey}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        editable={!loading}
        autoComplete="password"
        returnKeyType="go"
        onSubmitEditing={() => {
          if (!loading) void handleLogin();
        }}
      />

      <AuthLink label="Forgot password?" onPress={() => router.push('/auth/forgot-password')} style={{ alignSelf: 'flex-end', marginVertical: -Space.sm }} />

      <FormError message={errors.form} errorKey={errorKey} />

      <Button label={loading ? 'Logging in...' : 'Log in'} size="lg" fullWidth loading={loading} onPress={handleLogin} />
    </AuthLayout>
  );
}
