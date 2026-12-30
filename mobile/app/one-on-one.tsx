import React, { useState } from 'react';
import { ArrowRight, Brain, ChartColumn, ClipboardList, ShieldCheck, Target, Wrench } from 'lucide-react-native';
import { Images } from '../images';
import NotificationBell from '../components/app/NotificationBell';
import { CheckList, FeatureGrid, ProgramHero, type ProgramFeature } from '../components/app/Program';
import { PassPicker } from '../components/paywall/PaywallParts';
import { Reveal, Swap } from '../components/motion';
import { Button, Card, openEnquiry, RiskNote, Screen, Section, Space, Text } from '../components/ui';

const FEATURES: ProgramFeature[] = [
  { icon: Target, title: 'Personalized goals', description: 'Set and achieve your trading objectives' },
  { icon: Wrench, title: 'Custom strategy', description: 'Tailored to your risk profile' },
  { icon: ChartColumn, title: 'Performance review', description: 'Regular analysis of your progress' },
  { icon: Brain, title: 'Mindset coaching', description: 'Master trading psychology' },
  { icon: ClipboardList, title: 'Trade journal review', description: 'Learn from every trade' },
  { icon: ShieldCheck, title: 'Risk management', description: 'Protect your capital effectively' },
];

const PACKAGES = [
  {
    name: 'Starter',
    sessions: 4,
    duration: '1 month',
    features: ['4 one-hour sessions', 'Strategy development', 'Basic trade review', 'Email support'],
  },
  {
    name: 'Professional',
    sessions: 12,
    duration: '3 months',
    features: ['12 one-hour sessions', 'Advanced strategy development', 'Comprehensive trade review', 'Priority support', 'Custom trading plan', 'Weekly check-ins'],
    popular: true,
  },
  {
    name: 'Elite',
    sessions: 24,
    duration: '6 months',
    features: ['24 one-hour sessions', 'Full strategy optimization', 'Daily trade review', '24/7 priority support', 'Custom indicators & tools', 'Bi-weekly check-ins', 'Lifetime access to materials'],
  },
];

const OPTIONS = PACKAGES.map((p) => ({
  id: p.name,
  label: p.name,
  detail: p.duration,
  price: `${p.sessions} sessions`,
  badge: p.popular ? 'Most popular' : undefined,
  accessibilityLabel: `${p.name}, ${p.sessions} sessions over ${p.duration}${p.popular ? ', most popular' : ''}`,
}));

export default function OneOnOneScreen() {
  const [selectedName, setSelectedName] = useState('Professional');
  const selected = PACKAGES.find((p) => p.name === selectedName) ?? PACKAGES[0];

  return (
    <Screen
      title="One-on-one"
      headerRight={<NotificationBell />}
      footer={<Button label={`Ask about ${selected.name}`} iconRight={ArrowRight} size="lg" onPress={() => openEnquiry(`One-on-one coaching: ${selected.name}`, 'mentorship')} />}
    >
      <Reveal>
        <ProgramHero image={Images.kuduFront} eyebrow="Personal coaching" title="Guidance built around you.">
          Get personalized guidance from experienced traders to accelerate your growth.
        </ProgramHero>
      </Reveal>

      <Reveal index={1}>
        <Section title="Program options">
          <PassPicker options={OPTIONS} value={selected.name} onChange={setSelectedName} />
          <Card variant="outline" padding={Space.xl}>
            <Swap swapKey={selected.name} style={{ gap: Space.lg }}>
              <Text variant="overline" tone="brand">{`Included in ${selected.name}`}</Text>
              <CheckList items={selected.features} />
            </Swap>
          </Card>
        </Section>
      </Reveal>

      <Text variant="bodySmall" tone="muted">
        Send an enquiry and our team will follow up. The app does not collect payment for coaching.
      </Text>

      <Section title="What coaching covers">
        <FeatureGrid features={FEATURES} />
      </Section>

      <RiskNote variant="inline" />
    </Screen>
  );
}
