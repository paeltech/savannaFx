import React, { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Calculator, CalendarDays, ChartCandlestick, ChartLine, GraduationCap, Users } from 'lucide-react-native';
import { getLogoLayout } from '../../shared/brand/logo';
import { Colors } from '../constants/Colors';
import { BRAND, BROKERS, OFFERINGS } from '../content/brand';
import { LESSONS, type Lesson } from '../content/learning';
import { Images } from '../images';
import { appVersionLabel } from '../lib/app-version';
import BrandLogo from '../components/brand/BrandLogo';
import ContactList from '../components/app/ContactList';
import { LessonSheet } from '../components/app/Learning';
import { Reveal } from '../components/motion';
import { BrandPanel, Button, Card, Column, Fade, gutterFor, Layout, List, ListGroup, ListItem, openEnquiry, Photo, Radius, RiskNote, Screen, Section, Space, Spacing, Text, type IconType } from '../components/ui';

const LOGO_WIDTH = 160;
const logoClear = getLogoLayout('horizontal', 'dark', LOGO_WIDTH).clearSpace;

const LINKS: { id: keyof typeof OFFERINGS; icon: IconType; href: Href }[] = [
  { id: 'courses', icon: GraduationCap, href: '/academy' },
  { id: 'analysis', icon: ChartLine, href: '/analysis' },
  { id: 'signals', icon: ChartCandlestick, href: '/signals' },
  { id: 'tools', icon: Calculator, href: '/calculator' },
  { id: 'mentorship', icon: Users, href: '/mentorship' },
  { id: 'events', icon: CalendarDays, href: '/events' },
];

export default function AboutScreen() {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const { width } = useWindowDimensions();
  const wide = width > Layout.maxWidth;

  return (
    <Screen
      title="About SavannaFX"
      back="/profile"
      contentStyle={{ paddingTop: 0 }}
      hero={
        <View>
          <View style={[styles.heroArt, { marginHorizontal: -gutterFor(width) }]} pointerEvents="none">
            <Photo source={Images.landscape} style={styles.fill} />
            <Fade direction="up" start={0.75} />
            <Fade start={0.5} />
            {wide && (
              <>
                <Fade direction="left" start={0.8} />
                <Fade direction="right" start={0.8} />
              </>
            )}
          </View>
          <Reveal style={styles.hero}>
            <BrandLogo width={LOGO_WIDTH} style={{ alignSelf: 'flex-start', marginLeft: -logoClear }} />
            <Text variant="h1">{BRAND.signature}</Text>
          </Reveal>
        </View>
      }
    >
      <Reveal index={1}>
        <Text variant="bodyLarge" tone="secondary">
          Inspired by the African savanna, SavannaFX was created to give traders the knowledge, practical tools and guidance they need to navigate financial markets with greater understanding and discipline.
        </Text>
      </Reveal>

      <Reveal index={2}>
        <Section title="Not just signals. Not just courses.">
          <Text tone="muted">From learning the fundamentals to evaluating your next trade, SavannaFX brings knowledge, market insights, practical tools and human guidance together.</Text>
          <ListGroup>
            {LINKS.map(({ id, icon, href }) => (
              <ListItem key={id} icon={icon} tone="brand" title={OFFERINGS[id].name} subtitle={OFFERINGS[id].headline} onPress={() => router.navigate(href)} />
            ))}
          </ListGroup>
        </Section>
      </Reveal>

      <Section title="The market is a savanna." gap={Spacing.heading}>
        <Text variant="h4" tone="brand">
          Opportunity and risk exist side by side.
        </Text>
        <Text tone="secondary">The African savanna is vast, competitive and constantly changing. Financial markets are much the same. Awareness, patience and adaptability matter more than impulse.</Text>
        <Text tone="muted">That's why SavannaFX focuses on equipping traders with knowledge, tools and guidance — not promises of easy money.</Text>
      </Section>

      <Section title={BRAND.principlesTitle}>
        <View style={styles.grid}>
          {LESSONS.map((p, i) => (
            <Card key={p.id} variant={i === 0 ? 'copper' : 'default'} onPress={() => setLesson(p)} accessibilityLabel={`${p.principle}. ${p.summary} Read the lesson`} gap={Spacing.related} style={styles.cell}>
              <Text variant="overline" tone="brand" tabular>{`0${i + 1}`}</Text>
              <View style={{ gap: Spacing.tight }}>
                <Text variant="h4" numberOfLines={1} adjustsFontSizeToFit>
                  {p.principle}
                </Text>
                <Text variant="bodySmall" tone="secondary">
                  {p.summary}
                </Text>
              </View>
            </Card>
          ))}
        </View>
        <Text variant="caption" tone="subtle">
          Tap a principle to read a short lesson.
        </Text>
      </Section>

      <Section title="Why the kudu?">
        <View style={styles.kudu}>
          <View style={styles.kuduArt}>
            <View style={styles.kuduImage}>
              <Photo source={Images.kuduFront} style={styles.fill} accessibilityLabel="A greater kudu facing forward" />
              <Fade direction="left" start={0.85} />
              <Fade direction="right" start={0.85} />
            </View>
            <Fade color={Colors.card} start={0.72} />
          </View>
          <Column gap={Spacing.related} style={styles.kuduBody}>
            <Text variant="h4" tone="brand">
              Quiet strength. Sharp awareness.
            </Text>
            <Text tone="secondary">The kudu represents the qualities SavannaFX values: awareness, patience and the ability to adapt. Its strength is a reminder that informed, deliberate action matters more than impulse.</Text>
          </Column>
        </View>
      </Section>

      <BrandPanel>
        <Text variant="overline" tone="brand">
          For brokers
        </Text>
        <Text variant="h3">{BROKERS.title}</Text>
        <Text variant="bodySmall" tone="secondary">
          {BROKERS.text}
        </Text>
        <Button label={BROKERS.cta} variant="secondary" onPress={() => openEnquiry(BROKERS.subject, 'partnership')} style={styles.action} />
      </BrandPanel>

      <Section title="Contact">
        <ContactList />
      </Section>

      <Card variant="light" padding={Spacing.panel} gap={Spacing.item}>
        <Text variant="h2">Knowledge changes everything.</Text>
        <Text tone="secondary">New to forex or already trading? Your next step starts with the right knowledge, tools and support.</Text>
        <Button label="Find your starting point" onPress={() => router.navigate('/home')} style={styles.action} />
      </Card>

      <List>
        <RiskNote variant="inline" />

        <Column gap={Space.xxs} align="center">
          <Text variant="caption" tone="subtle">
            © 2026 SavannaFX. All rights reserved.
          </Text>
          {appVersionLabel && (
            <Text variant="caption" tone="subtle">
              {appVersionLabel}
            </Text>
          )}
        </Column>
      </List>

      <LessonSheet lesson={lesson} onClose={() => setLesson(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { marginTop: -Space.xxxl, gap: Spacing.related },
  heroArt: { height: 230 },
  fill: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.grid },
  cell: { flexGrow: 1, flexBasis: '45%', minHeight: 140, justifyContent: 'space-between' },
  kudu: { borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card, overflow: 'hidden' },
  kuduArt: { height: 280, overflow: 'hidden', alignItems: 'center', backgroundColor: Colors.background },
  kuduImage: { width: 300, height: 400, marginTop: -30 },
  kuduBody: { padding: Spacing.card, paddingTop: Space.sm },
  action: { alignSelf: 'flex-start' },
});
