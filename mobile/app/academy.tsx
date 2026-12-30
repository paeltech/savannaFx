import React, { useState } from 'react';
import { router } from 'expo-router';
import { ArrowRight, GraduationCap, Lightbulb, Search, UserRound, Users } from 'lucide-react-native';
import { Colors } from '../constants/Colors';
import { COURSES, LESSONS, type Course, type CourseLevel, type Lesson } from '../content/learning';
import NotificationBell from '../components/app/NotificationBell';
import { CourseCover, CourseMeta, LessonCard, LessonSheet } from '../components/app/Learning';
import { Reveal } from '../components/motion';
import { BottomSheet, Button, Card, Carousel, Column, EmptyState, Input, List, ListGroup, ListItem, openEnquiry, Row, Screen, Section, SegmentedControl, Spacing, Text } from '../components/ui';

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
  const [lesson, setLesson] = useState<Lesson | null>(null);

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
    <Screen tab title="Academy" subtitle="Trading education, made clear." headerRight={<NotificationBell />}>
      <List>
        <Input icon={Search} placeholder="Search courses" value={searchQuery} onChangeText={setSearchQuery} returnKeyType="search" clearButtonMode="while-editing" />
        <SegmentedControl options={LEVELS} value={selectedLevel} onChange={setSelectedLevel} />
      </List>

      {filteredCourses.length > 0 && (
        <List>
        {filteredCourses.map((c, i) => (
            <Reveal key={c.id} index={i}>
              <Card padding={0} onPress={() => open(c)} accessibilityLabel={`${c.title}, ${c.level} course`}>
                <CourseCover course={c} height={112} />
                <Column style={{ padding: Spacing.card }}>
                  <Text variant="h3">{c.title}</Text>
                  <Text variant="bodySmall" tone="muted" numberOfLines={3}>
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
          title="No courses found"
          description="Try another search or level."
          action={{
            label: 'Clear search',
            onPress: () => {
              setSearchQuery('');
              setSelectedLevel('all');
            },
          }}
        />
      )}

      <Section title="Short lessons">
        <Carousel label="Short lessons" data={LESSONS} keyExtractor={(l) => l.id} renderItem={(l, i) => <LessonCard lesson={l} index={i} onPress={() => setLesson(l)} />} />
      </Section>

      <Section title="Keep learning">
        <ListGroup>
          <ListItem icon={Users} tone="brand" title="Mentorship" subtitle="Learn alongside a group and a mentor" onPress={() => router.push('/mentorship')} />
          <ListItem icon={UserRound} tone="brand" title="One-on-one coaching" subtitle="Personal guidance on your process" onPress={() => router.push('/one-on-one')} />
          <ListItem icon={Lightbulb} tone="brand" title="Tips and quotes" subtitle="Daily trading wisdom and inspiration" onPress={() => router.push('/tips')} />
        </ListGroup>
      </Section>

      <BottomSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title={course?.title} footer={course && <Button label="Ask about this course" iconRight={ArrowRight} size="lg" onPress={() => enquire(course)} />}>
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
      <LessonSheet lesson={lesson} onClose={() => setLesson(null)} />
    </Screen>
  );
}
