import type { ReactNode } from 'react';
import { Image, StyleSheet, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { Check } from 'lucide-react-native';
import { Colors } from '../../constants/Colors';
import { Card, Fade, IconTile, Radius, Row, Space, Text, type IconType } from '../ui';

export interface ProgramFeature {
  icon: IconType;
  title: string;
  description: string;
}

/** Hero with a portrait photograph beside the headline. */
export function ProgramHero({ image, eyebrow, title, children }: { image: ImageSourcePropType; eyebrow: string; title: string; children: ReactNode }) {
  const narrow = useWindowDimensions().width < 360;
  return (
    <View style={styles.hero}>
      <View style={styles.top}>
        <View style={styles.art} pointerEvents="none">
          <Image source={image} resizeMode="cover" style={styles.image} accessibilityIgnoresInvertColors />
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
        <Card key={f.title} gap={Space.sm} style={styles.cell}>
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
    <View style={{ gap: Space.md }}>
      {items.map((item) => (
        <Row key={item} gap={Space.md} align="flex-start">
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
  hero: { borderRadius: Radius.xl, overflow: 'hidden', backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border },
  top: { minHeight: 190, justifyContent: 'center' },
  art: { position: 'absolute', top: 0, bottom: 0, right: 0, width: 180, overflow: 'hidden' },
  image: { position: 'absolute', width: 240, height: 320, top: -22, right: -30 },
  heading: { padding: Space.xl, paddingRight: 150, gap: Space.sm },
  title: { fontSize: 28, lineHeight: 33 },
  headingNarrow: { paddingRight: 120 },
  titleNarrow: { fontSize: 24, lineHeight: 29 },
  copy: { paddingHorizontal: Space.xl, paddingBottom: Space.xl },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.md },
  cell: { flexGrow: 1, flexBasis: '45%' },
});
