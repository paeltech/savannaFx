import React, { useState } from 'react';
import { ArrowRight, Brain, ChartColumn, ClipboardList, SlidersHorizontal } from 'lucide-react-native';
import { OFFERINGS, ONE_ON_ONE } from '../content/brand';
import { Images } from '../images';
import NotificationBell from '../components/app/NotificationBell';
import { CheckList, FeatureGrid, ProgramHero, type ProgramFeature } from '../components/app/Program';
import { PassPicker } from '../components/paywall/PaywallParts';
import { Reveal, Swap } from '../components/motion';
import { Button, Card, openEnquiry, RiskNote, Screen, Section, Spacing, Text } from '../components/ui';

const FEATURES: ProgramFeature[] = [
  { icon: SlidersHorizontal, title: 'Strategy refinement', description: 'Make the rules of your approach clearer' },
  { icon: ChartColumn, title: 'Chart and journal reviews', description: 'See what to keep and what to change' },
  { icon: Brain, title: 'Trading psychology', description: 'Build routines to manage emotions' },
  { icon: ClipboardList, title: 'A personal trading plan', description: 'Write down your rules and risk limits' },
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
      footer={<Button label={OFFERINGS.mentorship.cta} iconRight={ArrowRight} size="lg" onPress={() => openEnquiry(`${ONE_ON_ONE.name}: ${selected.name}`, 'mentorship')} />}
    >
      <Reveal>
        <ProgramHero image={Images.kuduFront} eyebrow="Private sessions" title={OFFERINGS.mentorship.title}>
          {ONE_ON_ONE.text}
        </ProgramHero>
      </Reveal>

      <Reveal index={1}>
        <Section title="Programme options">
          <PassPicker options={OPTIONS} value={selected.name} onChange={setSelectedName} />
          <Card variant="outline">
            <Swap swapKey={selected.name} style={{ gap: Spacing.item }}>
              <Text variant="overline" tone="brand">{`Included in ${selected.name}`}</Text>
              <CheckList items={selected.features} />
            </Swap>
          </Card>
          <Text variant="bodySmall" tone="muted">
            Sending an enquiry lets you ask questions before you commit. The app does not collect payment for mentorship.
          </Text>
        </Section>
      </Reveal>

      <Section title="What the sessions cover">
        <FeatureGrid features={FEATURES} />
      </Section>

      <RiskNote variant="inline" />
    </Screen>
  );
}
