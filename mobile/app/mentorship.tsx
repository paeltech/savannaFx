import React from 'react';
import { router } from 'expo-router';
import { ArrowRight, CalendarDays, ChartLine, CircleCheck, MessageSquare, UserRound, Users, Video } from 'lucide-react-native';
import { Images } from '../images';
import NotificationBell from '../components/app/NotificationBell';
import { CheckList, FeatureGrid, ProgramHero, type ProgramFeature } from '../components/app/Program';
import { Reveal } from '../components/motion';
import { Button, Card, ListGroup, ListItem, openEnquiry, RiskNote, Screen, Section, Space, Text } from '../components/ui';

const FEATURES: ProgramFeature[] = [
  { icon: Users, title: 'Group sessions', description: 'Interactive group mentorship sessions' },
  { icon: Video, title: 'Live trading', description: 'Watch pro traders in action' },
  { icon: MessageSquare, title: 'Community support', description: '24/7 access to trading community' },
  { icon: ChartLine, title: 'Strategy breakdown', description: 'Detailed analysis of strategies' },
  { icon: CalendarDays, title: 'Weekly webinars', description: 'Regular educational webinars' },
  { icon: CircleCheck, title: 'Progress tracking', description: 'Monitor your trading journey' },
];

const BENEFITS = [
  'Access to experienced trading mentors',
  'Personalized feedback on your trades',
  'Exclusive market insights and analysis',
  'Community of like-minded traders',
  'Ongoing support and accountability',
  'Real-time trade alerts and signals',
];

export default function MentorshipScreen() {
  return (
    <Screen
      title="Mentorship"
      headerRight={<NotificationBell />}
      footer={<Button label="Ask about mentorship" iconRight={ArrowRight} size="lg" onPress={() => openEnquiry('Mentorship enquiry', 'mentorship')} />}
    >
      <Reveal>
        <ProgramHero image={Images.kudu} eyebrow="Mentorship program" title="Learn with guidance.">
          Accelerate your trading journey with guidance from experienced professionals.
        </ProgramHero>
      </Reveal>

      <Reveal index={1}>
        <Section title="What the program includes">
          <FeatureGrid features={FEATURES} />
        </Section>
      </Reveal>

      <Reveal index={2}>
        <Section title="What you can expect">
          <Card padding={Space.xl}>
            <CheckList items={BENEFITS} />
          </Card>
        </Section>
      </Reveal>

      <Section title="How to join">
        <Text tone="secondary">Send us an enquiry to join the waitlist. Our team will follow up by email or phone when a cohort opens. The app does not collect payment for mentorship.</Text>
      </Section>

      <ListGroup>
        <ListItem icon={UserRound} title="Prefer one-on-one?" subtitle="See personal coaching" onPress={() => router.push('/one-on-one')} />
      </ListGroup>

      <RiskNote variant="inline" />
    </Screen>
  );
}
