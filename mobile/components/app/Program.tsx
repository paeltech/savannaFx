import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { Check } from 'lucide-react-native';
import { Colors } from '../../constants/Colors';
import { Card, Fade, gutterFor, IconTile, Photo, Radius, Row, Space, Spacing, Text, type IconType } from '../ui';

export interface ProgramFeature {
  icon: IconType;
  title: string;
  description: string;
}

/** Hero with a portrait photograph beside the headline. */
export function ProgramHero({ image, eyebrow, title, children }: { image: ImageSourcePropType; eyebrow: string; title: string; children: ReactNode }) {
  const { width } = useWindowDimensions();
  const narrow = width - 2 * gutterFor(width) < 328;
  return (
    <View style={styles.hero}>
      <View style={styles.top}>
        <View style={styles.art} pointerEvents="none">
          <Photo source={image} style={styles.image} />
          <Fade direction="left" start={0.7} />
          <Fade start={0.7} />
        </View>
        <View style={[styles.heading, narrow && styles.headingNarrow]}>
          <Text variant="overline" tone="brand">
            {eyebrow}
          </Text>
          <Text variant="h1" style={[styles.title, narrow && styles.titleNarrow]}>
            {title}
          </Text>
        </View>
      </View>
      <Text tone="secondary" style={styles.copy}>
        {children}
      </Text>
    </View>
  );
}

/** Two-column grid of what a programme covers. */
export function FeatureGrid({ features }: { features: ProgramFeature[] }) {
  return (
    <View style={styles.grid}>
      {features.map((f) => (
        <Card key={f.title} gap={Spacing.related} style={styles.cell}>
          <IconTile icon={f.icon} size={36} />
          <Text variant="h4" style={{ marginTop: Space.xs }}>
            {f.title}
          </Text>
          <Text variant="bodySmall" tone="muted">
            {f.description}
          </Text>
        </Card>
      ))}
    </View>
  );
}

export function CheckList({ items }: { items: string[] }) {
  return (
    <View style={{ gap: Spacing.item }}>
      {items.map((item) => (
        <Row key={item} gap={Spacing.item} align="flex-start">
          <Check size={18} color={Colors.primary} strokeWidth={2.2} style={{ marginTop: 3 }} />
          <Text tone="secondary" style={{ flex: 1 }}>
            {item}
          </Text>
        </Row>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border },
  top: { minHeight: 190, justifyContent: 'center' },
  art: { position: 'absolute', top: 0, bottom: 0, right: 0, width: 180, overflow: 'hidden' },
  image: { position: 'absolute', width: 240, height: 320, top: -22, right: -30 },
  heading: { padding: Spacing.card, paddingRight: 150, gap: Spacing.related },
  title: { fontSize: 28, lineHeight: 33 },
  headingNarrow: { paddingRight: 120 },
  titleNarrow: { fontSize: 24, lineHeight: 29 },
  copy: { paddingHorizontal: Spacing.card, paddingBottom: Spacing.card },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.grid },
  cell: { flexGrow: 1, flexBasis: '45%' },
});
