import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, type TextInputInstance, type TextInputProps } from 'react-native';
import { haptic } from '../motion/haptics';
import { Space } from '../ui/theme';

/** Bottom padding for docked actions. */
export const dockInset = (bottom: number) => (bottom > 0 ? bottom + Space.xs : Space.xxl);

/** Lets the surrounding layout scroll a focused field into view. */
export const RevealFieldContext = createContext<(input: TextInputInstance | null) => void>(() => {});

type Validator<K extends string> = (value: string, values: Record<K, string>) => string | undefined;

/** Lenient shape check. The server remains the judge of deliverable addresses. */
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export const validateEmail = (value: string) =>
  !value.trim() ? 'Enter your email' : !isEmail(value) ? 'Enter a valid email address' : undefined;

export const MIN_PASSWORD = 8;

export interface PasswordRule {
  label: string;
  test: (value: string) => boolean;
}

export const LENGTH_RULE: PasswordRule = { label: `At least ${MIN_PASSWORD} characters`, test: (v) => v.length >= MIN_PASSWORD };

/**
 * Field state and inline validation for the auth forms.
 * A field is checked when the user leaves it filled or submits. Once it shows
 * an error it is rechecked on every keystroke, so the error clears as soon as
 * the value is fixed.
 */
export function useAuthForm<K extends string>(
  validators: Record<K, Validator<K>>,
  initial: Partial<Record<K, string>> = {},
) {
  const keys = Object.keys(validators) as K[];
  const [values, setValues] = useState(() => Object.fromEntries(keys.map((k) => [k, initial[k] ?? ''])) as Record<K, string>);
  const [errors, setErrors] = useState<Partial<Record<K, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const refs = useRef<Partial<Record<K, TextInputInstance | null>>>({});
  // Autofill can fill several fields before the next render.
  const latest = useRef(values);

  const check = (key: K, all: Record<K, string>) => validators[key](all[key], all);

  const focus = useCallback((key: K) => refs.current[key]?.focus(), []);

  const fail = (message: string) => {
    setFormError(message);
    setAttempt((n) => n + 1);
  };

  /** Validates `fields` and focuses the first invalid one. */
  const validate = (fields: K[] = keys) => {
    const next: Partial<Record<K, string>> = {};
    for (const key of fields) {
      const message = check(key, latest.current);
      if (message) next[key] = message;
    }
    setErrors(next);
    setFormError(null);
    const first = fields.find((key) => next[key]);
    if (!first) {
      Keyboard.dismiss();
      return true;
    }
    haptic('error');
    setAttempt((n) => n + 1);
    focus(first);
    return false;
  };

  const field = (key: K, next?: K | (() => void)) => ({
    ref: (input: TextInputInstance | null) => {
      refs.current[key] = input;
    },
    value: values[key],
    error: errors[key],
    errorKey: attempt,
    onChangeText: (text: string) => {
      const all = { ...latest.current, [key]: text };
      latest.current = all;
      setValues(all);
      setFormError(null);
      setErrors((current) => {
        const shown = (Object.keys(current) as K[]).filter((k) => current[k]);
        if (shown.length === 0) return current;
        return Object.fromEntries(shown.map((k) => [k, check(k, all)])) as Partial<Record<K, string>>;
      });
    },
    onBlur: () => {
      if (!latest.current[key]) return;
      const message = check(key, latest.current);
      if (message) setErrors((current) => ({ ...current, [key]: message }));
    },
    ...(typeof next === 'string'
      ? { returnKeyType: 'next' as const, submitBehavior: 'submit' as const, onSubmitEditing: () => focus(next) }
      : next
        ? { returnKeyType: 'go' as const, submitBehavior: 'submit' as const, onSubmitEditing: () => next() }
        : null),
  });

  return { values, errors, formError, attempt, field, validate, fail, focus };
}

/** Opens the keyboard on a field once the screen transition has settled. */
export function useAutoFocus<K extends string>(focus: (key: K) => void, key: K | null) {
  useEffect(() => {
    if (!key || Platform.OS === 'web') return;
    const timer = setTimeout(() => focus(key), 450);
    return () => clearTimeout(timer);
  }, [focus, key]);
}

/** Runs one submission at a time, even when taps land in the same frame. */
export function useSubmit() {
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const run = async (task: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      await task();
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };
  return { loading, run };
}

/** Keyboard and autofill settings shared by the auth forms. */
export const FieldPresets = {
  name: { autoComplete: 'name', textContentType: 'name', autoCapitalize: 'words', autoCorrect: false },
  email: { autoComplete: 'email', textContentType: 'emailAddress', keyboardType: 'email-address', autoCapitalize: 'none', autoCorrect: false, spellCheck: false },
  username: { autoComplete: 'username', textContentType: 'username', keyboardType: 'email-address', autoCapitalize: 'none', autoCorrect: false, spellCheck: false },
  phone: { autoComplete: 'tel', textContentType: 'telephoneNumber', keyboardType: 'phone-pad', autoCorrect: false },
  password: { autoComplete: 'current-password', textContentType: 'password', secureTextEntry: true, autoCapitalize: 'none', autoCorrect: false, spellCheck: false },
  newPassword: {
    autoComplete: 'new-password',
    textContentType: 'newPassword',
    passwordRules: `minlength: ${MIN_PASSWORD};`,
    secureTextEntry: true,
    autoCapitalize: 'none',
    autoCorrect: false,
    spellCheck: false,
  },
} satisfies Record<string, TextInputProps>;
