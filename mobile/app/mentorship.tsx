import React from 'react';
import { router } from 'expo-router';
import { ArrowRight, CalendarDays, ChartLine, CircleCheck, MessageSquare, UserRound, Users, Video } from 'lucide-react-native';
import { OFFERINGS, ONE_ON_ONE } from '../content/brand';
import { Images } from '../images';
import NotificationBell from '../components/app/NotificationBell';
import { CheckList, FeatureGrid, ProgramHero, type ProgramFeature } from '../components/app/Program';
import { Reveal } from '../components/motion';
import { Button, Card, ListGroup, ListItem, openEnquiry, RiskNote, Screen, Section, Text } from '../components/ui';

const FEATURES: ProgramFeature[] = [
  { icon: Users, title: 'Group sessions', description: 'Learn alongside other traders' },
  { icon: Video, title: 'Live trading', description: 'See how experienced traders approach the market' },
  { icon: MessageSquare, title: 'Community', description: 'Discuss ideas with other traders' },
  { icon: ChartLine, title: 'Strategy reviews', description: 'Understand how a strategy works' },
  { icon: CalendarDays, title: 'Weekly webinars', description: 'Regular educational sessions' },
  { icon: CircleCheck, title: 'Progress reviews', description: 'See how your process develops' },
];

const BENEFITS = [
  'Guidance from experienced mentors',
  'Feedback on your trades',
  'A fresh perspective on the market',
  'Support from other traders',
  'Accountability as you build your process',
];

export default function MentorshipScreen() {
  return (
    <Screen
      title={OFFERINGS.mentorship.name}
      headerRight={<NotificationBell />}
      footer={<Button label={OFFERINGS.mentorship.cta} iconRight={ArrowRight} size="lg" onPress={() => openEnquiry('Mentorship enquiry', 'mentorship')} />}
    >
      <Reveal>
        <ProgramHero image={Images.kudu} eyebrow="Group mentorship" title={OFFERINGS.mentorship.headline}>
          {OFFERINGS.mentorship.text}
        </ProgramHero>
      </Reveal>

      <Reveal index={1}>
        <Section title="What's included">
          <FeatureGrid features={FEATURES} />
        </Section>
      </Reveal>

      <Reveal index={2}>
        <Section title="What you can expect">
          <Card>
            <CheckList items={BENEFITS} />
          </Card>
        </Section>
      </Reveal>

      <Section title="How to join">
        <Text tone="secondary">Send us an enquiry to join the waitlist. Our team will follow up by email or phone when a cohort opens. The app does not collect payment for mentorship.</Text>
        <ListGroup>
          <ListItem icon={UserRound} title={ONE_ON_ONE.name} subtitle={ONE_ON_ONE.headline} onPress={() => router.push('/one-on-one')} />
        </ListGroup>
      </Section>

      <RiskNote variant="inline" />
    </Screen>
  );
}
