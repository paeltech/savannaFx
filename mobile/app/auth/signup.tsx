import React, { useEffect, useState } from 'react';
import { BackHandler, Keyboard } from 'react-native';
import { router, Stack } from 'expo-router';
import { formatAuthErrorMessage } from '../../lib/auth-errors';
import { supabase, canReachSupabase } from '../../lib/supabase';
import { BRAND } from '../../content/brand';
import AuthField from '../../components/auth/AuthField';
import AuthLayout, { AuthLink, AuthStatus, FormError } from '../../components/auth/AuthLayout';
import PasswordRules from '../../components/auth/PasswordRules';
import { FieldPresets, isEmail, LENGTH_RULE, MIN_PASSWORD, useAuthForm, useSubmit, validateEmail } from '../../components/auth/useAuthForm';
import { Button, Text } from '../../components/ui';

type Field = 'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword';
type Step = 'details' | 'password';

const DETAILS: Field[] = ['fullName', 'email', 'phone'];
const PASSWORDS: Field[] = ['password', 'confirmPassword'];

const validators = {
  fullName: (v: string) => (v.trim() ? undefined : 'Enter your full name'),
  email: validateEmail,
  phone: (v: string) => (v.trim().length > 0 && v.trim().length < 10 ? 'Enter a valid phone number or leave it blank' : undefined),
  password: (v: string) => (!v ? 'Enter a password' : v.length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters` : undefined),
  confirmPassword: (v: string, all: Record<Field, string>) =>
    !v && all.password ? 'Confirm your password' : v !== all.password ? 'Passwords do not match' : undefined,
};

export default function SignupScreen() {
  const form = useAuthForm<Field>(validators);
  const { fullName, email, phone, password, confirmPassword } = form.values;
  const { loading, run } = useSubmit();
  const [step, setStep] = useState<Step>('details');
  const [created, setCreated] = useState(false);
  const onPassword = step === 'password';

  const goToDetails = () => {
    if (loading) return;
    Keyboard.dismiss();
    setStep('details');
  };

  useEffect(() => {
    if (!onPassword || created) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!loading) {
        Keyboard.dismiss();
        setStep('details');
      }
      return true;
    });
    return () => sub.remove();
  }, [onPassword, created, loading]);

  const handleContinue = () => {
    if (form.validate(DETAILS)) setStep('password');
  };

  const handleSignup = () => {
    if (loading || !form.validate(PASSWORDS)) return;

    void run(async () => {
      try {
        const reachable = await canReachSupabase();
        if (!reachable) {
          form.fail('SavannaFX could not reach the server. Check Wi‑Fi or cellular data, turn off VPN if you use one, then try again.');
          return;
        }

        const phoneTrimmed = phone.trim();
        const hasPhone = phoneTrimmed.length > 0;
        const fullPhoneForMetadata = hasPhone
          ? phoneTrimmed.startsWith('+')
            ? phoneTrimmed
            : `+${phoneTrimmed}`
          : undefined;

        // Sign up the user
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              ...(fullPhoneForMetadata ? { phone: fullPhoneForMetadata } : {}),
            },
          },
        });

        if (authError) {
          form.fail(formatAuthErrorMessage(authError));
          return;
        }

        if (authData.user) {
          // The RPC needs a session. Without one the signup trigger has already
          // copied the name and phone from the metadata.
          if (authData.session) {
            const { error: profileError } = await supabase.rpc('update_user_profile_on_signup', {
              user_id: authData.user.id,
              phone_number_param: fullPhoneForMetadata ?? '',
              email_notifications_param: true,
              full_name_param: fullName.trim() || null,
            });

            if (profileError) {
              console.warn('Profile update after signup:', profileError.message);
            }
          }

          setCreated(true);
        }
      } catch (error: unknown) {
        form.fail(formatAuthErrorMessage(error));
      }
    });
  };

  if (created) {
    return (
      <AuthStatus
        title="Check your email"
        message={
          <>
            Verify <Text inline weight="bold" tone="default">{email.trim()}</Text> to finish setting up your account.
          </>
        }
        actionLabel="Continue to log in"
        onAction={() => router.replace('/auth/login')}
      />
    );
  }

  return (
    <>
      {/* On the second step, back returns to the first instead of leaving. */}
      <Stack.Screen options={{ gestureEnabled: !onPassword }} />
      <AuthLayout
        back="/"
        onBack={onPassword ? goToDetails : undefined}
        step={{ current: onPassword ? 2 : 1, total: 2 }}
        contentKey={step}
        title={onPassword ? 'Create a password' : 'Create your account'}
        subtitle={onPassword ? email.trim() : BRAND.hero.join(' ')}
        action={
          <>
            <FormError message={form.formError} errorKey={form.attempt} />
            {onPassword ? (
              <Button label={loading ? 'Creating account…' : 'Create account'} size="lg" fullWidth loading={loading} onPress={handleSignup} />
            ) : (
              <Button label="Continue" size="lg" fullWidth onPress={handleContinue} />
            )}
          </>
        }
        // Signup opens from both the welcome and login screens.
        secondary={<AuthLink prompt="Have an account?" label="Log in" disabled={loading} onPress={() => router.dismissTo('/auth/login')} />}
      >
        {onPassword ? (
          <>
            <AuthField label="Password" {...FieldPresets.newPassword} {...form.field('password', 'confirmPassword')} onBlur={undefined} editable={!loading} />
            <PasswordRules rules={[LENGTH_RULE]} value={password} invalid={Boolean(form.errors.password)} />
            <AuthField
              label="Confirm password"
              {...FieldPresets.newPassword}
              {...form.field('confirmPassword', handleSignup)}
              hint={confirmPassword && confirmPassword === password ? 'Passwords match' : undefined}
              editable={!loading}
            />
          </>
        ) : (
          <>
            <AuthField label="Full name" {...FieldPresets.name} {...form.field('fullName', 'email')} valid={Boolean(fullName.trim())} />
            <AuthField label="Email" placeholder="you@example.com" {...FieldPresets.email} {...form.field('email', 'phone')} valid={isEmail(email)} />
            <AuthField
              label="Phone number (optional)"
              placeholder="+255 700 000 000"
              hint="Include your country code."
              {...FieldPresets.phone}
              {...form.field('phone', handleContinue)}
              returnKeyType="next"
            />
          </>
        )}
      </AuthLayout>
    </>
  );
}
