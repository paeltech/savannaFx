import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Shield, Trash2, TriangleAlert } from 'lucide-react-native';
import { router } from 'expo-router';
import { Colors, withAlpha } from '../constants/Colors';
import { supabase } from '../lib/supabase';
import { deleteUserAccount } from '../lib/delete-account';
import { FormError } from '../components/auth/AuthLayout';
import { Reveal } from '../components/motion';
import { Button, Card, Column, FieldError, goBack, IconTile, Input, Intro, List, resetTo, RiskNote, Row, Screen, showAlert, Space, Spacing, Text, toast, Toggle } from '../components/ui';

const CONFIRM_WORD = 'DELETE';

const CONSEQUENCES = [
  'Profile and contact information',
  'Notification preferences and device tokens',
  'Event registrations and in-app activity tied to your account',
  'Your ability to sign in with this account',
];

const ACKNOWLEDGEMENT = 'I understand this is permanent and I want to delete my account and associated data.';

type Errors = { understood?: string; confirmation?: string; form?: string };

export default function DeleteAccountScreen() {
  const [confirmationText, setConfirmationText] = useState('');
  const [reason, setReason] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [errorKey, setErrorKey] = useState(0);

  const showErrors = (next: Errors) => {
    setErrors(next);
    setErrorKey((k) => k + 1);
  };

  const canSubmit =
    understood &&
    confirmationText.trim().toUpperCase() === CONFIRM_WORD &&
    !isDeleting;

  const runDeletion = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) {
      toast('Not signed in. Please log in and try again.', 'error');
      router.replace('/auth/login');
      return;
    }

    setErrors({});
    setIsDeleting(true);
    try {
      if (reason.trim()) {
        try {
          await supabase.from('enquiries').insert({
            user_id: session.user.id,
            name: session.user.user_metadata?.full_name || 'App user',
            email: session.user.email || '',
            enquiry_type: 'other',
            subject: 'Account deletion (mobile)',
            message: reason.trim(),
            status: 'pending',
          });
        } catch {
          // Do not block deletion if optional feedback fails to save
        }
      }

      const result = await deleteUserAccount(session.user.id);
      if (!result.ok) {
        showErrors({ form: `Deletion failed. ${result.message}` });
        return;
      }

      await supabase.auth.signOut({ scope: 'local' });

      showAlert(
        'Account deleted',
        'Your account and associated data have been permanently deleted.',
        [{ text: 'OK', onPress: () => resetTo('/auth/login') }]
      );
    } catch (e) {
      console.error('Account deletion error:', e);
      showErrors({ form: 'Something went wrong. Please try again or email info@savannafx.co.' });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeletePress = () => {
    if (!canSubmit) {
      if (!understood) {
        showErrors({ understood: 'Please confirm you understand this action is permanent.' });
      } else {
        showErrors({ confirmation: `Type ${CONFIRM_WORD} in the box to confirm.` });
      }
      return;
    }

    showAlert(
      'Delete account permanently?',
      'This cannot be undone. All profile data, preferences, registrations, and your login will be removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete forever',
          style: 'destructive',
          onPress: () => void runDeletion(),
        },
      ]
    );
  };

  const leave = () => {
    if (!isDeleting) goBack('/profile');
  };

  return (
    <Screen title="Delete account" onBack={leave} keyboard>
      <Intro>
        <Reveal>
          <Column gap={Spacing.item}>
            <IconTile icon={Trash2} tone="loss" size={44} />
            <Text variant="h2">
              Permanent account deletion
            </Text>
            <Text variant="bodySmall" tone="muted">
              This removes your SavannaFX account and data from our systems. It is not a temporary deactivation.
            </Text>
          </Column>
        </Reveal>
      </Intro>

      <List>
        <Reveal index={1}>
          <Card gap={Spacing.item} style={styles.warning}>
            <Row gap={Spacing.item} align="flex-start">
              <TriangleAlert size={20} color={Colors.loss} strokeWidth={2} />
              <Text variant="label" tone="loss" style={styles.fill}>
                This action cannot be undone. The following will be permanently deleted:
              </Text>
            </Row>
            <Column gap={Spacing.related}>
              {CONSEQUENCES.map((item) => (
                <Row key={item} gap={Spacing.item} align="flex-start">
                  <View style={styles.dot} />
                  <Text variant="bodySmall" tone="secondary" style={styles.fill}>
                    {item}
                  </Text>
                </Row>
              ))}
            </Column>
          </Card>
        </Reveal>

        <Reveal index={2}>
          <Card>
            <Row gap={Spacing.item} align="flex-start">
              <Shield size={18} color={Colors.primary} strokeWidth={1.8} style={styles.icon} />
              <Text variant="bodySmall" tone="muted" style={styles.fill}>
                Deletion is completed in this app. You do not need to email support to finish. Optional feedback below is only used to improve SavannaFX.
              </Text>
            </Row>
          </Card>
        </Reveal>
      </List>

      <Reveal index={3} style={styles.form}>
        <Input
          label="Reason (optional)"
          value={reason}
          onChangeText={setReason}
          placeholder="Tell us why you're leaving..."
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          editable={!isDeleting}
        />

        <Column>
          <Card variant="outline">
            <Row gap={Spacing.item}>
              <Text variant="bodySmall" tone="secondary" style={styles.fill} importantForAccessibility="no" accessibilityElementsHidden aria-hidden>
                {ACKNOWLEDGEMENT}
              </Text>
              <Toggle value={understood} onChange={setUnderstood} disabled={isDeleting} label={ACKNOWLEDGEMENT} />
            </Row>
          </Card>
          {errors.understood ? <FieldError message={errors.understood} /> : null}
        </Column>

        <Column>
          <Text variant="label" tone="secondary">
            Type{' '}
            <Text inline tone="loss">
              {CONFIRM_WORD}
            </Text>{' '}
            to confirm
          </Text>
          <Input
            accessibilityLabel={`Type ${CONFIRM_WORD} to confirm`}
            value={confirmationText}
            onChangeText={(t) => setConfirmationText(t.toUpperCase())}
            placeholder={CONFIRM_WORD}
            autoCapitalize="characters"
            autoCorrect={false}
            editable={!isDeleting}
            error={errors.confirmation}
            errorKey={errorKey}
          />
        </Column>

        <FormError message={errors.form} errorKey={errorKey} />

        <Column>
          <Button
            label={isDeleting ? 'Deleting account...' : 'Permanently delete my account'}
            variant="danger"
            icon={Trash2}
            fullWidth
            loading={isDeleting}
            disabled={!canSubmit}
            onPress={handleDeletePress}
            style={canSubmit ? styles.armed : undefined}
          />
          <Button label="Cancel" variant="outline" fullWidth onPress={leave} disabled={isDeleting} />
        </Column>
      </Reveal>

      <RiskNote variant="inline" title={null}>
        Questions? Contact info@savannafx.co before deleting if you need help.
      </RiskNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  icon: { marginTop: 1 },
  warning: { backgroundColor: Colors.lossMuted, borderColor: withAlpha(Colors.loss, 0.3) },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: Space.sm, marginHorizontal: Space.sm, backgroundColor: Colors.loss },
  form: { gap: Spacing.field },
  armed: { borderColor: Colors.loss },
});
