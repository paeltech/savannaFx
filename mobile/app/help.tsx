import React, { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { CircleHelp, Mail, Phone, Send, UserRound } from 'lucide-react-native';
import { supabase } from '../lib/supabase';
import ContactList from '../components/app/ContactList';
import NotificationBell from '../components/app/NotificationBell';
import { DrawnCheck, Reveal } from '../components/motion';
import { Button, Card, Column, goBack, Input, List, ListGroup, ListItem, Screen, Section, Select, Spacing, Text, toast } from '../components/ui';

const enquiryTypes = [
  { value: 'general', label: 'General enquiry' },
  { value: 'trading', label: 'Trading support' },
  { value: 'signals', label: 'Trading signals' },
  { value: 'course', label: 'Course information' },
  { value: 'mentorship', label: 'Mentorship programme' },
  { value: 'technical', label: 'Technical support' },
  { value: 'billing', label: 'Account and access' },
  { value: 'partnership', label: 'Partnership opportunities' },
  { value: 'other', label: 'Other' },
];

type Field = 'name' | 'email' | 'enquiryType' | 'subject' | 'message';
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? '';

export default function HelpScreen() {
  const params = useLocalSearchParams<{ subject?: string; type?: string }>();
  const prefillSubject = first(params.subject);
  const prefillType = enquiryTypes.some((t) => t.value === first(params.type)) ? first(params.type) : '';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [enquiryType, setEnquiryType] = useState(prefillType);
  const [subject, setSubject] = useState(prefillSubject);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) return;
      const meta = session.user.user_metadata ?? {};
      setName((v) => v || meta.full_name || '');
      setEmail((v) => v || session.user.email || '');
    });
  }, []);

  const edit = (field: Field, set: (value: string) => void) => (value: string) => {
    set(value);
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const handleSubmit = async () => {
    const found: Partial<Record<Field, string>> = {};
    if (!name || name.length < 2) found.name = 'Name must be at least 2 characters';
    if (!email || !email.includes('@')) found.email = 'Enter a valid email address';
    if (!enquiryType) found.enquiryType = 'Select an enquiry type';
    if (!subject || subject.length < 5) found.subject = 'Subject must be at least 5 characters';
    if (!message || message.length < 10) found.message = 'Message must be at least 10 characters';
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setAttempt((n) => n + 1);
      toast('Check the highlighted fields and try again.', 'error');
      return;
    }

    setIsSubmitting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();

      const payload = {
        user_id: session?.user?.id || null,
        name,
        email,
        phone: phone || null,
        enquiry_type: enquiryType,
        subject,
        message,
        status: 'pending',
        created_at: new Date().toISOString(),
      };

      const { error } = await supabase.from('enquiries').insert(payload);

      if (error) {
        console.error('Error submitting enquiry:', error);
        toast('Your enquiry could not be sent. Please try again.', 'error');
      } else {
        setName('');
        setEmail('');
        setPhone('');
        setEnquiryType('');
        setSubject('');
        setMessage('');
        setSent(true);
      }
    } catch (error) {
      console.error('Enquiry submission error:', error);
      toast('Something went wrong. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (sent) {
    return (
      <Screen title="Help and enquiries" key="sent" back="/profile">
        <List>
          <Reveal>
            <Card padding={Spacing.panel} gap={Spacing.field} style={{ alignItems: 'center' }}>
              <DrawnCheck />
              <Text variant="h2" align="center">
                Enquiry sent
              </Text>
              <Text tone="muted" align="center">
                Thank you. Our team will get back to you.
              </Text>
            </Card>
          </Reveal>
          <Column>
            <Button label="Done" size="lg" onPress={() => goBack('/profile')} />
            <Button label="Send another enquiry" variant="ghost" onPress={() => setSent(false)} />
          </Column>
        </List>
      </Screen>
    );
  }

  return (
    <Screen
      key="form"
      back="/profile"
      header="large"
      title={prefillSubject ? 'Send an enquiry' : 'How can we help?'}
      subtitle="Send us a message and our team will get back to you."
      headerRight={<NotificationBell />}
      keyboard
    >
      <Reveal>
        <Column gap={Spacing.field}>
          <Select label="Enquiry type" placeholder="Select a type" value={enquiryType} options={enquiryTypes} onChange={edit('enquiryType', setEnquiryType)} error={errors.enquiryType} errorKey={attempt} />
          <Input label="Subject" value={subject} onChangeText={edit('subject', setSubject)} placeholder="A brief summary" error={errors.subject} errorKey={attempt} />
          <Input label="Message" value={message} onChangeText={edit('message', setMessage)} placeholder="Tell us what you need" multiline numberOfLines={6} error={errors.message} errorKey={attempt} />
          <Input label="Name" icon={UserRound} value={name} onChangeText={edit('name', setName)} placeholder="Your full name" autoComplete="name" error={errors.name} errorKey={attempt} />
          <Input label="Email" icon={Mail} value={email} onChangeText={edit('email', setEmail)} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={errors.email} errorKey={attempt} />
          <Input label="Phone (optional)" icon={Phone} value={phone} onChangeText={setPhone} placeholder="+255 700 000 000" keyboardType="phone-pad" autoComplete="tel" />
          <Column gap={Spacing.item}>
            <Button label="Send enquiry" icon={Send} size="lg" loading={isSubmitting} onPress={handleSubmit} />
            <Text variant="caption" tone="subtle" align="center">
              We typically respond within 24 hours.
            </Text>
          </Column>
        </Column>
      </Reveal>

      <Section title="Other ways to reach us">
        <ContactList />
        <ListGroup>
          <ListItem icon={CircleHelp} title="FAQ" subtitle="Answers to common questions" onPress={() => router.push('/faq')} />
        </ListGroup>
      </Section>
    </Screen>
  );
}
