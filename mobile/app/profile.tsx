import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import type { User } from '@supabase/supabase-js';
import { Bell, ChartCandlestick, CircleCheck, CircleHelp, FileText, Info, LifeBuoy, Lightbulb, Lock, LogOut, Mail, Pencil, Phone, Shield, SlidersHorizontal, Trash2, UserRound } from 'lucide-react-native';
import { router, type Href } from 'expo-router';
import { supabase } from '../lib/supabase';
import { appVersionLabel } from '../lib/app-version';
import { fetchPaidSignalAccess } from '../../shared/utils/signal-payment';
import { Colors } from '../constants/Colors';
import NotificationBell from '../components/app/NotificationBell';
import { Reveal } from '../components/motion';
import { Badge, BottomSheet, BrandPanel, Button, Card, Column, FieldError, Input, ListGroup, ListItem, Meta, Row, Screen, Section, showAlert, SkeletonList, Space, Text, toast, type IconType } from '../components/ui';

interface Profile {
  full_name: string | null;
  phone_number: string | null;
}

interface MenuItem {
  icon: IconType;
  title: string;
  subtitle?: string;
  route: Href;
}

const MENU: { title: string; items: MenuItem[] }[] = [
  {
    title: 'Settings',
    items: [
      { icon: Bell, title: 'Notifications', subtitle: 'Updates sent to you', route: '/notifications' },
      { icon: SlidersHorizontal, title: 'Notification preferences', subtitle: 'Choose what you receive', route: '/notification-preferences' },
      { icon: Lightbulb, title: 'Tips and quotes', subtitle: 'A short thought for each day', route: '/tips' },
    ],
  },
  {
    title: 'Support',
    items: [
      { icon: LifeBuoy, title: 'Help and enquiries', subtitle: 'Send our team a message', route: '/help' },
      { icon: CircleHelp, title: 'FAQ', subtitle: 'Answers to common questions', route: '/faq' },
      { icon: Info, title: 'About SavannaFX', subtitle: 'Our purpose and principles', route: '/about' },
    ],
  },
  {
    title: 'Legal',
    items: [
      { icon: FileText, title: 'Terms and conditions', route: '/terms' },
      { icon: Shield, title: 'Privacy policy', route: '/privacy' },
    ],
  },
];

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

export default function ProfileScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isPaidMember, setIsPaidMember] = useState(false);

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session?.user) {
      setUser(session.user);
      
      // Fetch additional profile data
      const { data: profileData, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (!error && profileData) {
        setProfile(profileData);
        setFullName(profileData.full_name || '');
        setPhoneNumber(profileData.phone_number || '');
      } else {
        // Use user metadata if profile doesn't exist
        setFullName(session.user.user_metadata?.full_name || '');
        setPhoneNumber(session.user.user_metadata?.phone_number || '');
      }

      try {
        setIsPaidMember(await fetchPaidSignalAccess(supabase, session.user.id));
      } catch (accessError) {
        console.error('Error checking membership:', accessError);
        setIsPaidMember(false);
      }
    }
    setIsLoading(false);
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setIsSaving(true);
    setSaveError(null);

    const { error } = await supabase
      .from('user_profiles')
      .upsert({
        id: user.id,
        full_name: fullName,
        phone_number: phoneNumber,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      setSaveError('Your profile could not be updated. Please try again.');
      setIsSaving(false);
      console.error('Profile update error:', error);
    } else {
      const name = fullName.trim();
      const parts = name.split(/\s+/).filter(Boolean);
      await supabase.auth.updateUser({
        data: {
          full_name: name || undefined,
          first_name: parts[0] ?? undefined,
          last_name: parts.length > 1 ? parts.slice(1).join(' ') : undefined,
          phone: phoneNumber.trim() || undefined,
        },
      });

      setProfile({ full_name: fullName, phone_number: phoneNumber });
      toast('Profile updated');
      setIsSaving(false);
      setIsEditing(false);
      fetchUserProfile();
    }
  };

  const savedName: string = (profile ? profile.full_name : user?.user_metadata?.full_name) || '';
  const savedPhone: string = (profile ? profile.phone_number : user?.user_metadata?.phone_number) || '';

  const startEditing = () => {
    setFullName(savedName);
    setPhoneNumber(savedPhone);
    setSaveError(null);
    setIsEditing(true);
  };

  const handleLogout = async () => {
    showAlert(
      'Log out?',
      'You will need to log in again to use your account.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log out',
          style: 'destructive',
          onPress: async () => {
            try {
              const { data: { session: s } } = await supabase.auth.getSession();
              if (s?.user) {
                await supabase.from('push_tokens').delete().eq('user_id', s.user.id);
              }
            } catch (error) {
              console.error('Error clearing push token:', error);
            }
            try {
              await supabase.removeAllChannels();
            } catch (error) {
              console.error('Error closing live updates:', error);
            }
            try {
              const { error } = await supabase.auth.signOut();
              if (error) {
                await supabase.auth.signOut({ scope: 'local' });
              }
            } catch (error) {
              console.error('Error logging out:', error);
              try {
                await supabase.auth.signOut({ scope: 'local' });
              } catch {
                // Still leave the signed-in screens below.
              }
            }
            // Clear the signed-in screens so back cannot return to them.
            if (router.canDismiss()) router.dismissAll();
            router.replace('/auth/login');
          },
        },
      ]
    );
  };

  const mark = initials(savedName);

  return (
    <Screen tab title="Profile" headerRight={<NotificationBell />} onRefresh={fetchUserProfile}>
      {isLoading ? (
        <SkeletonList count={3} lines={3} />
      ) : (
        <>
          <Reveal>
            <BrandPanel style={{ padding: Space.xl, gap: Space.lg }}>
              <Row gap={Space.lg}>
                <View style={styles.avatar}>
                  {mark ? (
                    <Text variant="h3" tone="onBrand">
                      {mark}
                    </Text>
                  ) : (
                    <UserRound size={28} color={Colors.primaryForeground} />
                  )}
                </View>
                <Column gap={Space.xs} style={{ flex: 1 }}>
                  <Text variant="h3" numberOfLines={2}>
                    {savedName || 'Your account'}
                  </Text>
                  <Meta icon={Mail} label={user?.email || 'Not available'} />
                  {savedPhone ? <Meta icon={Phone} label={savedPhone} /> : null}
                </Column>
              </Row>
              <Button label="Edit profile" icon={Pencil} variant="secondary" size="sm" onPress={startEditing} style={{ alignSelf: 'flex-start' }} />
            </BrandPanel>
          </Reveal>

          <Reveal index={1}>
            <Card onPress={() => router.navigate('/signals')} accessibilityLabel={isPaidMember ? 'Signal access active. Open signals' : 'No active signal pass. Choose a pass'} gap={Space.sm}>
              <Row justify="space-between" wrap>
                <Row gap={Space.sm}>
                  <ChartCandlestick size={18} color={Colors.primary} />
                  <Text variant="h4">Signal access</Text>
                </Row>
                {isPaidMember ? <Badge label="Active" tone="gain" icon={CircleCheck} style={styles.badge} /> : <Badge label="No pass" icon={Lock} style={styles.badge} />}
              </Row>
              <Text variant="bodySmall" tone="muted">
                {isPaidMember
                  ? 'Your signal access is active.'
                  : Platform.OS === 'android'
                    ? 'Choose a pass and pay with Google Play to see signals.'
                    : 'Choose a pass and pay with mobile money to see signals.'}
              </Text>
            </Card>
          </Reveal>

          {MENU.map((group, i) => (
            <Reveal key={group.title} index={i + 2}>
              <Section title={group.title}>
                <ListGroup>
                  {group.items.map(({ route, ...item }) => (
                    <ListItem key={item.title} {...item} onPress={() => router.push(route)} />
                  ))}
                </ListGroup>
              </Section>
            </Reveal>
          ))}

          <Button label="Log out" icon={LogOut} variant="outline" onPress={handleLogout} style={{ marginTop: Space.md }} />
          <ListGroup>
            <ListItem icon={Trash2} destructive title="Delete account" subtitle="Permanently delete your account and data" onPress={() => router.push('/delete-account')} />
          </ListGroup>
        </>
      )}

      {appVersionLabel && (
        <Text variant="caption" tone="subtle" align="center" style={{ marginTop: Space.sm }}>
          {appVersionLabel}
        </Text>
      )}

      <BottomSheet
        visible={isEditing}
        onClose={() => setIsEditing(false)}
        title="Edit profile"
        footer={<Button label="Save changes" size="lg" loading={isSaving} disabled={!user} onPress={handleSaveProfile} />}
      >
        <Input label="Full name" icon={UserRound} value={fullName} onChangeText={setFullName} placeholder="Your full name" autoComplete="name" autoCapitalize="words" />
        <Input label="Email" icon={Mail} value={user?.email || 'Not available'} editable={false} hint="Your email address cannot be changed here." />
        <Input label="Phone number" icon={Phone} value={phoneNumber} onChangeText={setPhoneNumber} placeholder="Your phone number" keyboardType="phone-pad" autoComplete="tel" />
        {saveError && <FieldError message={saveError} />}
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  badge: { alignSelf: 'center' },
});
