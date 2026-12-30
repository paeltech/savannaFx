import React, { useState } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { Reveal } from '../components/motion';
import { Accordion, Button, Card, ChipGroup, ListGroup, Screen, Section, Space, Text } from '../components/ui';

const PAYMENT =
  Platform.OS === 'android'
    ? 'You pay once through Google Play, and access does not renew automatically.'
    : 'You pay with mobile money for the pass you choose.';

const FAQS: { category: string; items: { question: string; answer: string }[] }[] = [
  {
    category: 'Getting started',
    items: [
      {
        question: 'What is SavannaFX?',
        answer: 'SavannaFX is a forex trading platform that provides trading signals, market analysis, educational resources, and mentorship information to help traders learn and stay informed. Content is for education only and is not financial advice.',
      },
      {
        question: 'How do I sign up?',
        answer: 'Tap "Start learning" on the welcome screen and fill in your full name, email and password. A phone number for WhatsApp updates is optional. We will send you an email to confirm your account.',
      },
      {
        question: 'Is the app free to use?',
        answer: 'Creating an account is free, and you can use market analysis, short lessons and the tools in the app at no charge. Trading signals require a paid pass.',
      },
    ],
  },
  {
    category: 'Trading signals',
    items: [
      {
        question: 'Do I need to pay for signals or analysis in the app?',
        answer: `Signals require a paid daily, weekly or monthly pass. Open the Signals tab to see current prices. ${PAYMENT} The app does not charge for analysis, academy content or event listings.`,
      },
      {
        question: 'How reliable are your trading signals?',
        answer: 'No signal is certain, and some trades will lose money. Each signal includes an entry, a stop loss and take profit levels so you can judge the risk before you act. Past performance does not guarantee future results.',
      },
      {
        question: 'How often do you send signals?',
        answer: 'It depends on market conditions. Quality over quantity is our priority. All signals include entry, stop loss, and take profit levels. Turn on notifications to hear when one is published.',
      },
      {
        question: 'What currency pairs do you cover?',
        answer: 'We cover major pairs (EUR/USD, GBP/USD, USD/JPY), minor pairs, and some exotic pairs. Our focus is on the most liquid and tradeable pairs.',
      },
    ],
  },
  {
    category: 'Education',
    items: [
      {
        question: 'Do you offer educational resources?',
        answer: 'Yes. We offer a comprehensive academy with courses on forex basics, technical analysis, risk management, and advanced trading strategies. We also host regular webinars and workshops. To join a course, open it in the Academy and send an enquiry.',
      },
      {
        question: 'Can I get one-on-one mentorship?',
        answer: 'You can send an enquiry from the Mentorship and One-on-one screens. Our team will follow up when coaching places are available. There is no payment step for coaching in the app.',
      },
    ],
  },
  {
    category: 'Account',
    items: [
      {
        question: 'How do I choose what updates I get?',
        answer: 'Open Profile, then Notification preferences. There you can turn email and push notifications on or off for signals, analysis, events, courses, tips and marketing messages.',
      },
      {
        question: 'How do I get help with my account?',
        answer: 'Use Help and enquiries in the app, or email info@savannafx.co. We typically respond within 24 hours.',
      },
      {
        question: 'How do I contact support?',
        answer: 'Use Help and enquiries in the app, email info@savannafx.co or call +255 716 885 996. We are based in Dar es Salaam, Tanzania. Website: www.savannafx.co. We typically respond within 24 hours.',
      },
      {
        question: 'Is my data secure?',
        answer: 'Yes, we use bank-level encryption (SSL/TLS) to protect your data in transit and at rest. We do not sell your personal information. The privacy policy explains how we protect your data and when we may share it.',
      },
      {
        question: 'Can I use SavannaFX on multiple devices?',
        answer: 'Yes, you can access your account from multiple devices. Your data syncs automatically across all devices.',
      },
      {
        question: 'What if I forget my password?',
        answer: 'Tap "Forgot password?" on the login screen. We will email you instructions to reset it.',
      },
    ],
  },
];

const FILTERS = [{ value: 'all', label: 'All' }, ...FAQS.map((g) => ({ value: g.category, label: g.category }))];

export default function FAQScreen() {
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState<string | null>(null);
  const groups = filter === 'all' ? FAQS : FAQS.filter((g) => g.category === filter);

  return (
    <Screen header="large" title="Questions" subtitle="Answers to common questions about SavannaFX." back="/profile">
      <ChipGroup options={FILTERS} value={filter} onChange={setFilter} />
      {groups.map((group, i) => (
        <Reveal key={group.category} index={i}>
          <Section title={group.category}>
            <ListGroup>
              {group.items.map((item) => (
                <Accordion key={item.question} plain title={item.question} open={open === item.question} onToggle={() => setOpen(open === item.question ? null : item.question)}>
                  {item.answer}
                </Accordion>
              ))}
            </ListGroup>
          </Section>
        </Reveal>
      ))}
      <Card variant="light" padding={Space.xl} gap={Space.md} style={{ marginTop: Space.md }}>
        <Text variant="h3">Still have a question?</Text>
        <Text tone="secondary">Our support team is here to help you 24/7.</Text>
        <Button label="Contact support" onPress={() => router.push('/help')} style={{ alignSelf: 'flex-start' }} />
      </Card>
    </Screen>
  );
}
