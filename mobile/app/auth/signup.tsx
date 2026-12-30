import React, { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import { router } from 'expo-router';
import { Lock, Mail, Phone, UserRound } from 'lucide-react-native';
import { formatAuthErrorMessage } from '../../lib/auth-errors';
import { supabase, canReachSupabase } from '../../lib/supabase';
import AuthLayout, { AuthLink, AuthSuccess, FormError } from '../../components/auth/AuthLayout';
import { haptic } from '../../components/motion';
import { Button, Input, Space } from '../../components/ui';

type Field = 'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword';
type FieldErrors = Partial<Record<Field | 'form', string>>;

export default function SignupScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [errorKey, setErrorKey] = useState(0);
  const refs = useRef<Partial<Record<Field, TextInputInstance | null>>>({});

  const showError = (field: Field | 'form', message: string) => {
    setErrors({ [field]: message });
    setErrorKey((k) => k + 1);
    if (field !== 'form') {
      haptic('error');
      refs.current[field]?.focus();
    }
  };

  /** Binds an input to its state and clears its error as the user types. */
  const bind = (field: Field, value: string, setValue: (value: string) => void, next?: Field) => ({
    ref: (input: TextInputInstance | null) => {
      refs.current[field] = input;
    },
    value,
    onChangeText: (text: string) => {
      setValue(text);
      if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
    },
    error: errors[field],
    errorKey,
    editable: !loading,
    returnKeyType: next ? ('next' as const) : ('go' as const),
    submitBehavior: next ? ('submit' as const) : ('blurAndSubmit' as const),
    onSubmitEditing: () => {
      if (next) refs.current[next]?.focus();
      else if (!loading) void handleSignup();
    },
  });

  const validateInputs = () => {
    if (!fullName.trim()) {
      showError('fullName', 'Please enter your full name');
      return false;
    }
    if (!email.trim()) {
      showError('email', 'Please enter your email');
      return false;
    }
    const phoneTrimmed = phone.trim();
    if (phoneTrimmed.length > 0 && phoneTrimmed.length < 10) {
      showError('phone', 'Please enter a valid phone number or leave it blank');
      return false;
    }
    if (!password) {
      showError('password', 'Please enter a password');
      return false;
    }
    if (password.length < 8) {
      showError('password', 'Password must be at least 8 characters');
      return false;
    }
    if (password !== confirmPassword) {
      showError('confirmPassword', 'Passwords do not match');
      return false;
    }
    return true;
  };

  const handleSignup = async () => {
    if (!validateInputs()) return;

    setErrors({});
    try {
      setLoading(true);

      const reachable = await canReachSupabase();
      if (!reachable) {
        showError(
          'form',
          'SavannaFX could not reach the server. Check Wi‑Fi or cellular data, turn off VPN if you use one, then try again.'
        );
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
        showError('form', formatAuthErrorMessage(authError));
        return;
      }

      if (authData.user) {
        const fullPhoneNumber = fullPhoneForMetadata ?? '';
        const { error: profileError } = await supabase.rpc('update_user_profile_on_signup', {
          user_id: authData.user.id,
          phone_number_param: fullPhoneNumber,
          phone_verified_param: hasPhone,
          whatsapp_notifications_param: hasPhone,
          email_notifications_param: true,
          full_name_param: fullName.trim() || null,
        });

        if (profileError) {
          console.warn('Profile update after signup:', profileError.message);
        }

        setCreated(true);
      }
    } catch (error: unknown) {
      showError('form', formatAuthErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  if (created) {
    return (
      <AuthSuccess
        title="Check your email"
        message="Your account has been created. Please check your email to verify your account."
        actionLabel="Continue to log in"
        onAction={() => router.replace('/auth/login')}
      />
    );
  }

  return (
    <AuthLayout
      compact
      back="/"
      title="Create your account"
      subtitle="Start building a disciplined process."
      // Signup opens from both the welcome and login screens.
      footer={<AuthLink prompt="Already have an account?" label="Log in" onPress={() => router.dismissTo('/auth/login')} />}
    >
      <Input label="Full name" icon={UserRound} placeholder="Your full name" autoComplete="name" autoCapitalize="words" {...bind('fullName', fullName, setFullName, 'email')} />

      <Input
        label="Email"
        icon={Mail}
        placeholder="you@example.com"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        autoComplete="email"
        {...bind('email', email, setEmail, 'phone')}
      />

      <Input
        label="Phone number (optional)"
        icon={Phone}
        placeholder="+255 700 000 000"
        hint="Include your country code to get WhatsApp updates."
        keyboardType="phone-pad"
        autoComplete="tel"
        {...bind('phone', phone, setPhone, 'password')}
      />

      <Input
        label="Password"
        icon={Lock}
        placeholder="At least 8 characters"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="password-new"
        {...bind('password', password, setPassword, 'confirmPassword')}
      />

      <Input
        label="Confirm password"
        icon={Lock}
        placeholder="Repeat your password"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="password-new"
        {...bind('confirmPassword', confirmPassword, setConfirmPassword)}
      />

      <FormError message={errors.form} errorKey={errorKey} />

      <Button
        label={loading ? 'Creating account...' : 'Create account'}
        size="lg"
        fullWidth
        loading={loading}
        onPress={handleSignup}
        style={{ marginTop: Space.sm }}
      />
    </AuthLayout>
  );
}
