import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { ArrowRight, BookOpen, Clock } from 'lucide-react-native';
import { Colors, type ThemeName } from '../../constants/Colors';
import type { Course, Lesson } from '../../content/learning';
import { Images } from '../../images';
import ShieldContour from '../brand/ShieldContour';
import { Badge, BottomSheet, BrandPanel, Button, Card, Meta, Row, Space, Spacing, Text, useTheme } from '../ui';

const lessonThemes: ThemeName[] = ['copper', 'light', 'dark', 'dark'];

function LessonLink() {
  const c = useTheme();
  return (
    <Row gap={Spacing.tight}>
      <Text variant="label" tone="brand">
        Read lesson
      </Text>
      <ArrowRight size={16} color={c.primary} />
    </Row>
  );
}

export function LessonCard({ lesson, index, onPress }: { lesson: Lesson; index: number; onPress: () => void }) {
  return (
    <BrandPanel theme={lessonThemes[index % lessonThemes.length]} onPress={onPress} accessibilityLabel={`${lesson.principle}: ${lesson.title}`} style={styles.lesson}>
      <Text variant="overline" tone="brand">
        {`Lesson ${index + 1} · ${lesson.principle}`}
      </Text>
      <View style={{ gap: Spacing.related }}>
        <Text variant="h3" numberOfLines={2}>
          {lesson.title}
        </Text>
        <Text variant="bodySmall" tone="secondary" numberOfLines={2}>
          {lesson.summary}
        </Text>
        <LessonLink />
      </View>
    </BrandPanel>
  );
}

const nextStep: Record<string, { label: string; href: Href }> = {
  awareness: { label: 'Open the calculator', href: '/calculator' },
  adaptability: { label: 'Open the calendar', href: '/calendar' },
};

/** Bottom sheet that shows one short lesson. */
export function LessonSheet({ lesson, onClose }: { lesson: Lesson | null; onClose: () => void }) {
  const [shown, setShown] = useState(lesson);
  if (lesson && lesson !== shown) setShown(lesson);
  const step = shown ? nextStep[shown.id] : undefined;
  return (
    <BottomSheet
      visible={Boolean(lesson)}
      onClose={onClose}
      title={shown?.principle}
      footer={
        step ? (
          <Button
            label={step.label}
            iconRight={ArrowRight}
            onPress={() => {
              onClose();
              router.push(step.href);
            }}
          />
        ) : (
          <Button label="Done" variant="secondary" onPress={onClose} />
        )
      }
    >
      {shown && (
        <>
          <Text variant="h2">{shown.title}</Text>
          {shown.body.map((p) => (
            <Text key={p} tone="secondary">
              {p}
            </Text>
          ))}
          <Card variant="raised" gap={Spacing.tight}>
            <Text variant="overline" tone="brand">
              Try this
            </Text>
            <Text>{shown.practice}</Text>
          </Card>
        </>
      )}
    </BottomSheet>
  );
}

export function CourseCover({ course, height = 140 }: { course: Course; height?: number }) {
  return (
    <View style={[styles.cover, { height }]}>
      {course.level === 'Beginner' ? (
        <Image source={Images.landscape} resizeMode="cover" style={styles.image} />
      ) : (
        <ShieldContour centerX={0.78} centerY={0.55} innerSize={50} spacing={30} strokeWidth={1.2} opacityRange={[0.9, 0.25]} maxRings={16} />
      )}
      <Badge label={course.level} tone="brand" style={styles.coverBadge} />
    </View>
  );
}

export function CourseMeta({ course }: { course: Course }) {
  return (
    <Row gap={Spacing.item} wrap style={{ rowGap: Spacing.tight }}>
      <Meta icon={BookOpen} label={`${course.lessonsCount} lessons`} />
      <Meta icon={Clock} label={`${course.durationHours} hours`} />
    </Row>
  );
}

const styles = StyleSheet.create({
  lesson: { minHeight: 176, justifyContent: 'space-between', flex: 1 },
  cover: { backgroundColor: Colors.background, overflow: 'hidden' },
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  coverBadge: { position: 'absolute', left: Space.md, top: Space.md },
});

