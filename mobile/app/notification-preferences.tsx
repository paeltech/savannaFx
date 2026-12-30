import React, { useState, useEffect } from 'react';
import { CalendarDays, ChartCandlestick, ChartLine, GraduationCap, Lightbulb, Mail } from 'lucide-react-native';
import { supabase } from '../lib/supabase';
import { Reveal } from '../components/motion';
import { ListGroup, ListItem, RiskNote, Screen, Section, SkeletonList, Space, Text, toast, Toggle, type IconType } from '../components/ui';

export default function NotificationPreferencesScreen() {
  const [preferences, setPreferences] = useState({
    email_signals: true,
    email_analyses: true,
    email_events: true,
    email_courses: true,
    push_signals: true,
    push_analyses: true,
    push_events: true,
    push_courses: true,
    push_tips: true,
    marketing_emails: false,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchPreferences();
  }, []);

  const fetchPreferences = async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session?.user) {
      const { data, error } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', session.user.id)
        .single();

      if (!error && data) {
        setPreferences({
          email_signals: data.email_signals ?? true,
          email_analyses: data.email_analyses ?? true,
          email_events: data.email_events ?? true,
          email_courses: data.email_courses ?? true,
          push_signals: data.push_signals ?? true,
          push_analyses: data.push_analyses ?? true,
          push_events: data.push_events ?? true,
          push_courses: data.push_courses ?? true,
          push_tips: data.push_tips ?? true,
          marketing_emails: data.marketing_emails ?? false,
        });
      }
    }
    setIsLoading(false);
  };

  const updatePreference = async (key: string, value: boolean) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;

    setPreferences(prev => ({ ...prev, [key]: value }));

    const { error } = await supabase
      .from('notification_preferences')
      .upsert({
        user_id: session.user.id,
        [key]: value,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      console.error('Error updating preference:', error);
      toast('Your preference could not be saved. Try again.', 'error');
      // Revert on error
      setPreferences(prev => ({ ...prev, [key]: !value }));
    }
  };

  const preferenceGroups: { title: string; subtitle: string; channel: string; items: { icon: IconType; label: string; description: string; key: keyof typeof preferences }[] }[] = [
    {
      title: 'Email notifications',
      subtitle: 'Updates sent to your inbox.',
      channel: 'email',
      items: [
        { icon: ChartCandlestick, label: 'Trading signals', description: 'New signal alerts', key: 'email_signals' },
        { icon: ChartLine, label: 'Trade analysis', description: 'New market analysis', key: 'email_analyses' },
        { icon: CalendarDays, label: 'Events', description: 'Upcoming webinars and workshops', key: 'email_events' },
        { icon: GraduationCap, label: 'Courses', description: 'New courses and learning materials', key: 'email_courses' },
      ],
    },
    {
      title: 'Push notifications',
      subtitle: 'Updates sent to your device.',
      channel: 'push',
      items: [
        { icon: ChartCandlestick, label: 'Trading signals', description: 'Instant signal notifications', key: 'push_signals' },
        { icon: ChartLine, label: 'Trade analysis', description: 'New analysis alerts', key: 'push_analyses' },
        { icon: CalendarDays, label: 'Events', description: 'Event reminders', key: 'push_events' },
        { icon: GraduationCap, label: 'Courses', description: 'Course updates', key: 'push_courses' },
        { icon: Lightbulb, label: 'Daily tips and quotes', description: 'Tip of the day on your device', key: 'push_tips' },
      ],
    },
    {
      title: 'Marketing',
      subtitle: 'Promotional content.',
      channel: '',
      items: [{ icon: Mail, label: 'Marketing emails', description: 'Special offers and promotions', key: 'marketing_emails' }],
    },
  ];

  return (
    <Screen title="Notification preferences" back="/profile" onRefresh={() => fetchPreferences(false)}>
      <Text tone="muted">Choose which updates you receive from SavannaFX and how they reach you.</Text>

      {isLoading ? (
        <SkeletonList count={3} lines={3} />
      ) : (
        <>
          {preferenceGroups.map((group, i) => (
            <Reveal key={group.title} index={i}>
              <Section title={group.title}>
                <Text variant="bodySmall" tone="muted" style={{ marginTop: -Space.sm }}>
                  {group.subtitle}
                </Text>
                <ListGroup>
                  {group.items.map((item) => (
                    <ListItem
                      key={item.key}
                      icon={item.icon}
                      title={item.label}
                      subtitle={item.description}
                      right={
                        <Toggle
                          value={preferences[item.key]}
                          onChange={(value) => updatePreference(item.key, value)}
                          label={group.channel ? `${item.label}, ${group.channel}` : item.label}
                        />
                      }
                    />
                  ))}
                </ListGroup>
              </Section>
            </Reveal>
          ))}
          <RiskNote tone="info" variant="inline" title="Note">
            Some essential notifications about your account stay on.
          </RiskNote>
        </>
      )}
    </Screen>
  );
}
