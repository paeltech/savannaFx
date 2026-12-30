import React from 'react';
import { router } from 'expo-router';
import { ArrowRight, CalendarDays, ChartLine, CircleCheck, MessageSquare, UserRound, Users, Video } from 'lucide-react-native';
import { Images } from '../images';
import NotificationBell from '../components/app/NotificationBell';
import { CheckList, FeatureGrid, ProgramHero, type ProgramFeature } from '../components/app/Program';
import { Reveal } from '../components/motion';
import { Button, Card, ListGroup, ListItem, openEnquiry, RiskNote, Screen, Section, Space, Text } from '../components/ui';

const FEATURES: ProgramFeature[] = [
  { icon: Users, title: 'Group sessions', description: 'Interactive mentorship in a group.' },
  { icon: Video, title: 'Live trading', description: 'Watch experienced traders at work.' },
  { icon: MessageSquare, title: 'Community support', description: 'Access to a trading community.' },
  { icon: ChartLine, title: 'Strategy breakdown', description: 'A detailed look at how strategies work.' },
  { icon: CalendarDays, title: 'Weekly webinars', description: 'Regular educational sessions.' },
  { icon: CircleCheck, title: 'Progress tracking', description: 'Follow how your trading develops.' },
];

const BENEFITS = [
  'Access to experienced trading mentors',
  'Personal feedback on your trades',
  'Market insights and analysis',
  'A community of like-minded traders',
  'Ongoing support and accountability',
  'Trade alerts and signals',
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
          Build your process with experienced traders and a group that learns alongside you.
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
