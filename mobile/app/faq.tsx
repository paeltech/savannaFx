import React, { useState } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { BRAND } from '../content/brand';
import { Reveal } from '../components/motion';
import { Accordion, Button, Card, ChipGroup, Intro, ListGroup, Screen, Section, Spacing, Text } from '../components/ui';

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
        answer: 'SavannaFX is a trader development platform that brings together forex education, market analysis, signals, risk tools, mentorship and learning experiences. It helps you build skills and make more informed trading decisions. Content is for education only and is not financial advice.',
      },
      {
        question: "Is SavannaFX suitable if I've never traded?",
        answer: "Yes. You can start by learning what forex is, how it works and what the risks are. You don't have to start by placing a trade.",
      },
      {
        question: 'What does SavannaFX offer experienced traders?',
        answer: 'Market analysis, potential trade ideas, tools for understanding risk, mentorship and community learning. These offerings are designed to support your own trading approach rather than replace your judgement.',
      },
      {
        question: 'How do I get started?',
        answer: 'Choose the offering that matches your needs and level of experience. You can explore courses, analysis, signals, tools, mentorship or events.',
      },
      {
        question: 'How do I sign up?',
        answer: `Tap "${BRAND.cta}" on the welcome screen and fill in your full name, email and password. A phone number for WhatsApp updates is optional. We will send you an email to confirm your account.`,
      },
      {
        question: 'Is the app free to use?',
        answer: 'Creating an account is free, and you can use market analysis, short lessons and the tools in the app at no charge. Trading signals require a paid pass.',
      },
      {
        question: 'Can SavannaFX guarantee trading profits?',
        answer: 'No. Trading involves risk, including loss of capital. No course, signal, strategy, mentor or automated tool can guarantee a profitable outcome.',
      },
      {
        question: 'Can my brokerage work with SavannaFX?',
        answer: 'We welcome conversations with brokers interested in reaching and supporting traders in Tanzania and East Africa. Open About SavannaFX in Profile and tap "Discuss a partnership" to explore a collaboration.',
      },
    ],
  },
  {
    category: 'Signals',
    items: [
      {
        question: 'What is a trading signal?',
        answer: 'A signal highlights a potential trading setup based on a particular analysis or strategy. It is not a guarantee that the market will move in the expected direction.',
      },
      {
        question: 'Do I need to pay for signals or analysis in the app?',
        answer: `Signals require a paid daily, weekly or monthly pass. Open the Signals tab to see current prices. ${PAYMENT} The app does not charge for analysis, course content or event listings.`,
      },
      {
        question: 'How reliable are your trading signals?',
        answer: 'No signal is certain, and some trades will lose money. Each signal includes an entry, a stop-loss and take-profit levels so you can judge the risk before you act. Past performance does not guarantee future results.',
      },
      {
        question: 'How often do you send signals?',
        answer: 'It depends on market conditions. Turn on notifications to hear when one is published.',
      },
      {
        question: 'What currency pairs do you cover?',
        answer: 'We cover major pairs (EUR/USD, GBP/USD, USD/JPY), minor pairs, and some exotic pairs. Our focus is on the most liquid and tradeable pairs.',
      },
    ],
  },
  {
    category: 'Learning',
    items: [
      {
        question: 'What can I learn with SavannaFX?',
        answer: 'Explore forex fundamentals, market behaviour, trading strategies and risk management, from the basics onwards. To join a course, open it in Courses and send an enquiry. Workshops and webinars are listed in Events.',
      },
      {
        question: 'Can I get one-on-one mentorship?',
        answer: 'You can send an enquiry from the Mentorship and One-on-one mentorship screens. Our team will follow up when places are available. There is no payment step for mentorship in the app.',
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
    <Screen header="large" title="Before you begin." subtitle="Answers to common questions about SavannaFX." back="/profile">
      <Intro>
        <ChipGroup options={FILTERS} value={filter} onChange={setFilter} />
      </Intro>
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
      <Card variant="light" gap={Spacing.item}>
        <Text variant="h3">Another question?</Text>
        <Text tone="secondary">Send us an enquiry from your account, or email info@savannafx.co.</Text>
        <Button label="Send us an enquiry" onPress={() => router.push('/help')} style={{ alignSelf: 'flex-start' }} />
      </Card>
    </Screen>
  );
}
