import React, { useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { ChartCandlestick, ChartLine, GraduationCap, Users } from 'lucide-react-native';
import { getLogoLayout } from '../../shared/brand/logo';
import { Colors } from '../constants/Colors';
import { LESSONS, type Lesson } from '../content/learning';
import { Images } from '../images';
import { appVersionLabel } from '../lib/app-version';
import BrandLogo from '../components/brand/BrandLogo';
import ContactList from '../components/app/ContactList';
import { LessonSheet } from '../components/app/Learning';
import { Reveal } from '../components/motion';
import { Card, Column, Divider, Fade, Layout, ListGroup, ListItem, Radius, RiskNote, Row, Screen, Section, Space, Text } from '../components/ui';

const LOGO_WIDTH = 160;
const logoClear = getLogoLayout('horizontal', 'dark', LOGO_WIDTH).clearSpace;

const PRINCIPLES = ['discipline', 'adaptability', 'patience', 'awareness'].map((id) => LESSONS.find((l) => l.id === id)!);

const TRAITS = [
  { trait: 'Vigilance', lesson: 'Read the environment', nature: 'Large ears help detect predators.' },
  { trait: 'Restraint', lesson: 'Stay patient under pressure', nature: 'When alarmed, kudus may freeze and rely on camouflage.' },
  { trait: 'Adaptability', lesson: 'Adapt to changing conditions', nature: 'In dry seasons, kudus eat moisture-rich fruit.' },
];

export default function AboutScreen() {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const wide = useWindowDimensions().width > Layout.maxWidth;

  return (
    <Screen
      title="About SavannaFX"
      contentStyle={{ paddingTop: 0 }}
      hero={
        <View>
          <View style={styles.heroArt} pointerEvents="none">
            <Image source={Images.landscape} resizeMode="cover" style={styles.fill} accessibilityIgnoresInvertColors />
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
            <Text variant="h1" style={{ marginTop: Space.sm }}>
              {'Rooted in the savanna.\nBuilt for the markets.'}
            </Text>
          </Reveal>
        </View>
      }
    >
      <Reveal index={1}>
        <Column gap={Space.md}>
          <Text variant="overline" tone="brand">
            Our purpose
          </Text>
          <Text variant="h2">Empower traders to survive and thrive.</Text>
          <Text variant="bodyLarge" tone="secondary">
            Trading education for people who want to understand the market and make informed, disciplined decisions.
          </Text>
          <Text tone="muted">SavannaFX teaches traders to navigate market uncertainties with knowledge, preparation and self-control.</Text>
          <Text tone="muted">SavannaFX is dedicated to empowering traders across Africa and beyond with world-class forex education, trading signals, and comprehensive market analysis.</Text>
          <Card variant="copper" style={{ marginTop: Space.sm }}>
            <Row gap={Space.lg}>
              <Text variant="h1" tone="brand" tabular>
                5+
              </Text>
              <Text variant="h4" style={{ flex: 1 }}>
                Years of experience
              </Text>
            </Row>
          </Card>
        </Column>
      </Reveal>

      <Reveal index={2}>
        <Section title="Four principles">
          <View style={styles.grid}>
            {PRINCIPLES.map((p, i) => (
              <Card key={p.id} variant={i === 0 ? 'copper' : 'default'} onPress={() => setLesson(p)} accessibilityLabel={`${p.principle}. ${p.summary} Read the lesson`} gap={Space.sm} style={styles.cell}>
                <Text variant="overline" tone="brand" tabular>{`0${i + 1}`}</Text>
                <View style={{ gap: Space.xs }}>
                  <Text variant="h4">{p.principle}</Text>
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
      </Reveal>

      <Section title="Why the kudu?">
        <View style={styles.kudu}>
          <View style={styles.kuduArt}>
            <View style={styles.kuduImage}>
              <Image source={Images.kuduFront} resizeMode="cover" style={styles.fill} accessibilityLabel="A greater kudu facing forward" accessibilityIgnoresInvertColors />
              <Fade direction="left" start={0.85} />
              <Fade direction="right" start={0.85} />
            </View>
            <Fade color={Colors.card} start={0.72} />
          </View>
          <Column gap={Space.lg} style={styles.kuduBody}>
            <Text tone="secondary">Our symbol draws on the greater kudu (Tragelaphus strepsiceros).</Text>
            {TRAITS.map((t) => (
              <Column key={t.trait} gap={Space.lg}>
                <Divider />
                <Column gap={Space.xs}>
                  <Text variant="overline" tone="brand">
                    {t.trait}
                  </Text>
                  <Text variant="h4">{t.lesson}</Text>
                  <Text variant="bodySmall" tone="muted">
                    {t.nature}
                  </Text>
                </Column>
              </Column>
            ))}
            <Text variant="caption" tone="subtle">
              Sources: African Wildlife Foundation; San Diego Zoo Safari Park.
            </Text>
          </Column>
        </View>
      </Section>

      <Section title="What we offer">
        <ListGroup>
          <ListItem icon={ChartCandlestick} tone="brand" title="Trading signals" subtitle="Real-time forex signals, complete with entry points, stop loss, and take profit levels." onPress={() => router.navigate('/signals')} />
          <ListItem icon={ChartLine} tone="brand" title="Market analysis" subtitle="In-depth technical and fundamental analysis to help you understand market movements and make informed decisions." onPress={() => router.navigate('/analysis')} />
          <ListItem icon={GraduationCap} tone="brand" title="Education and mentorship" subtitle="Comprehensive courses, webinars, and one-on-one mentorship to accelerate your trading journey." onPress={() => router.navigate('/academy')} />
          <ListItem icon={Users} tone="brand" title="Community support" subtitle="Join a vibrant community of traders sharing insights and strategies." onPress={() => router.push('/events')} />
        </ListGroup>
      </Section>

      <Section title="Get in touch">
        <ContactList />
      </Section>

      <Card variant="light" padding={Space.xxl} style={{ marginTop: Space.md, borderRadius: Radius.xl }}>
        <Text variant="h2">Knowledge changes everything.</Text>
      </Card>

      <RiskNote variant="inline" />

      <Column gap={2} align="center" style={{ marginTop: Space.md }}>
        <Text variant="caption" tone="subtle">
          © 2026 SavannaFX. All rights reserved.
        </Text>
        {appVersionLabel && (
          <Text variant="caption" tone="subtle">
            {appVersionLabel}
          </Text>
        )}
      </Column>

      <LessonSheet lesson={lesson} onClose={() => setLesson(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { marginTop: -Space.xxxl, paddingBottom: Space.md },
  heroArt: { height: 230, marginHorizontal: -Layout.gutter },
  fill: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.md },
  cell: { flexGrow: 1, flexBasis: '45%', minHeight: 140, justifyContent: 'space-between' },
  kudu: { borderRadius: Radius.xl, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.card, overflow: 'hidden' },
  kuduArt: { height: 280, overflow: 'hidden', alignItems: 'center', backgroundColor: Colors.background },
  kuduImage: { width: 300, height: 400, marginTop: -30 },
  kuduBody: { padding: Space.xl, paddingTop: Space.sm },
});
