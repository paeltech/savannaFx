import type { ReactNode } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { Check } from 'lucide-react-native';
import { Colors } from '../../constants/Colors';
import { Card, Fade, IconTile, Radius, Row, Space, Text, type IconType } from '../ui';

export interface ProgramFeature {
  icon: IconType;
  title: string;
  description: string;
}

/** Hero with a portrait photograph anchored to the right edge. */
export function ProgramHero({ image, eyebrow, title, compact, children }: { image: ImageSourcePropType; eyebrow: string; title: string; compact?: boolean; children: ReactNode }) {
  return (
    <View style={styles.hero}>
      <View style={[styles.art, compact && styles.artCompact]} pointerEvents="none">
        <View style={[styles.frame, compact && styles.frameCompact]}>
          <Image source={image} resizeMode="cover" style={styles.image} accessibilityIgnoresInvertColors />
          <Fade direction="left" start={0.8} />
          <Fade direction="right" start={0.8} />
        </View>
        <Fade start={0.6} />
      </View>
      <View style={styles.copy}>
        <Text variant="overline" tone="brand">
          {eyebrow}
        </Text>
        <Text variant={compact ? 'h2' : 'h1'}>
          {title}
        </Text>
        <Text tone="secondary" style={{ maxWidth: 360 }}>
          {children}
        </Text>
      </View>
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
  art: { height: 210, overflow: 'hidden', alignItems: 'center' },
  artCompact: { height: 130 },
  frame: { width: 320, height: 427, marginTop: -28 },
  frameCompact: { width: 240, height: 320, marginTop: -26 },
  image: { width: '100%', height: '100%' },
  copy: { padding: Space.xl, paddingTop: 0, marginTop: -Space.md, gap: Space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.md },
  cell: { flexGrow: 1, flexBasis: '45%' },
});
