import React, { useState } from 'react';
import { ArrowRight, GraduationCap, Search } from 'lucide-react-native';
import { Colors } from '../constants/Colors';
import { BRAND, OFFERINGS } from '../content/brand';
import { COURSES, type Course, type CourseLevel } from '../content/learning';
import NotificationBell from '../components/app/NotificationBell';
import { CourseCover, CourseMeta, GuidanceList, LessonCarousel } from '../components/app/Learning';
import { Reveal } from '../components/motion';
import { BottomSheet, Button, Card, Column, EmptyState, Input, Intro, List, openEnquiry, Row, Screen, Section, SegmentedControl, Spacing, Text } from '../components/ui';

const LEVELS = [
  { value: 'all', label: 'All' },
  { value: 'Beginner', label: 'Beginner' },
  { value: 'Advanced', label: 'Advanced' },
] as const;

export default function AcademyScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<'all' | CourseLevel>('all');
  const [course, setCourse] = useState<Course | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const query = searchQuery.trim().toLowerCase();
  const filteredCourses = COURSES.filter(
    (c) => (c.title.toLowerCase().includes(query) || c.description.toLowerCase().includes(query)) && (selectedLevel === 'all' || c.level === selectedLevel),
  );

  const open = (c: Course) => {
    setCourse(c);
    setSheetOpen(true);
  };

  const enquire = (c: Course) => {
    setSheetOpen(false);
    openEnquiry(`Course enquiry: ${c.title}`, 'course');
  };

  return (
    <Screen tab title={OFFERINGS.courses.name} subtitle={OFFERINGS.courses.text} headerRight={<NotificationBell />}>
      <Intro>
        <Input icon={Search} placeholder="Search courses" value={searchQuery} onChangeText={setSearchQuery} returnKeyType="search" clearButtonMode="while-editing" />
        <SegmentedControl options={LEVELS} value={selectedLevel} onChange={setSelectedLevel} />
      </Intro>

      {filteredCourses.length > 0 && (
        <List>
        {filteredCourses.map((c, i) => (
            <Reveal key={c.id} index={i}>
              <Card padding={0} onPress={() => open(c)} accessibilityLabel={`${c.title}, ${c.level} course`}>
                <CourseCover course={c} height={112} />
                <Column style={{ padding: Spacing.card }}>
                  <Text variant="h3">{c.title}</Text>
                  <Text variant="bodySmall" tone="muted" numberOfLines={4}>
                    {c.description}
                  </Text>
                  <Row justify="space-between">
                    <CourseMeta course={c} />
                    <ArrowRight size={18} color={Colors.primary} />
                  </Row>
                </Column>
              </Card>
            </Reveal>
          ))}
        </List>
      )}

      {filteredCourses.length === 0 && (
        <EmptyState
          compact
          icon={GraduationCap}
          title="No courses match"
          description="Try another search or level."
          action={{
            label: 'Clear filters',
            onPress: () => {
              setSearchQuery('');
              setSelectedLevel('all');
            },
          }}
        />
      )}

      <Section title={BRAND.principlesTitle}>
        <LessonCarousel />
      </Section>

      <Section title="Keep improving">
        <GuidanceList />
      </Section>

      <BottomSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title={course?.title} footer={course && <Button label="Ask our team" iconRight={ArrowRight} size="lg" onPress={() => enquire(course)} />}>
        {course && (
          <>
            <Text variant="overline" tone="brand">
              {`${course.level} · by ${course.author}`}
            </Text>
            <Text tone="secondary">{course.description}</Text>
            <CourseMeta course={course} />
            <Card variant="raised">
              <Text variant="bodySmall" tone="secondary">
                Send us an enquiry and our team will reply with the next steps.
              </Text>
            </Card>
          </>
        )}
      </BottomSheet>
    </Screen>
  );
}
