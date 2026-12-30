import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Shield } from 'lucide-react-native';
import { Colors, withAlpha } from '../constants/Colors';
import { Reveal } from '../components/motion';
import { Card, IconTile, Screen, Space, Text } from '../components/ui';

export default function PrivacyScreen() {
  return (
    <Screen title="Privacy Policy" contentStyle={styles.content}>
      <Reveal>
        <Card style={styles.hero}>
          <IconTile icon={Shield} size={44} />
          <Text variant="bodySmall" tone="secondary" style={{ flex: 1 }}>Last updated: January 15, 2026</Text>
        </Card>
      </Reveal>

      <Reveal index={1}>
        <Text variant="bodyLarge" tone="secondary">
          At SavannaFX, we take your privacy seriously. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our mobile application and services.
        </Text>
      </Reveal>

      <Reveal index={2}>
        <View style={styles.section}>
          <Text variant="h3">1. Information We Collect</Text>
          <Text variant="h4" tone="brand" accessibilityRole="header" style={styles.subheading}>Personal Information</Text>
          <Text tone="secondary">
            We collect information that you provide directly to us, including:
          </Text>
          <View style={styles.list}>
            <Text tone="secondary">• Name and contact information (email, phone number)</Text>
            <Text tone="secondary">• Account credentials (username, password)</Text>
            <Text tone="secondary">• Profile information and notification preferences</Text>
          </View>
          <Text variant="h4" tone="brand" accessibilityRole="header" style={styles.subheading}>Usage Information</Text>
          <Text tone="secondary">
            We automatically collect certain information about your device and how you interact with our Service:
          </Text>
          <View style={styles.list}>
            <Text tone="secondary">• Device information (model, operating system, unique identifiers)</Text>
            <Text tone="secondary">• Log data (IP address, access times, pages viewed)</Text>
            <Text tone="secondary">• Usage patterns and preferences</Text>
            <Text tone="secondary">• Location data (with your permission)</Text>
          </View>
        </View>
      </Reveal>

      <Reveal index={3}>
        <View style={styles.section}>
          <Text variant="h3">2. How We Use Your Information</Text>
          <Text tone="secondary">
            We use the collected information for various purposes:
          </Text>
          <View style={styles.list}>
            <Text tone="secondary">• To provide, maintain, and improve our services</Text>
            <Text tone="secondary">• To operate your account and send service-related messages</Text>
            <Text tone="secondary">• To send you technical notices and support messages</Text>
            <Text tone="secondary">• To respond to your comments and questions</Text>
            <Text tone="secondary">• To send you trading signals, analyses, and educational content</Text>
            <Text tone="secondary">• To detect, prevent, and address technical issues</Text>
            <Text tone="secondary">• To personalize your experience</Text>
          </View>
        </View>
      </Reveal>

      <Reveal index={4}>
        <View style={styles.section}>
          <Text variant="h3">3. Information Sharing and Disclosure</Text>
          <Text tone="secondary">
            We do not sell your personal information. We may share your information in the following situations:
          </Text>
          <View style={styles.list}>
            <Text tone="secondary">• With service providers who assist in our operations</Text>
            <Text tone="secondary">• To comply with legal obligations</Text>
            <Text tone="secondary">• To protect and defend our rights and property</Text>
            <Text tone="secondary">• With your consent or at your direction</Text>
          </View>
        </View>
      </Reveal>

      <Reveal index={5}>
        <View style={styles.section}>
          <Text variant="h3">4. Data Security</Text>
          <Text tone="secondary">
            We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. However, no method of transmission over the Internet or electronic storage is 100% secure.
          </Text>
          <Card style={styles.note}>
            <Text variant="bodySmall">
              🔒 Your data is encrypted in transit using SSL/TLS and at rest using industry-standard encryption protocols.
            </Text>
          </Card>
        </View>
      </Reveal>

      <Reveal index={6}>
        <View style={styles.section}>
          <Text variant="h3">5. Data Retention</Text>
          <Text tone="secondary">
            We retain your personal information for as long as necessary to fulfill the purposes outlined in this Privacy Policy, unless a longer retention period is required or permitted by law.
          </Text>
        </View>
      </Reveal>

      <Reveal index={7}>
        <View style={styles.section}>
          <Text variant="h3">6. Your Rights</Text>
          <Text tone="secondary">
            Depending on your location, you may have certain rights regarding your personal information:
          </Text>
          <View style={styles.list}>
            <Text tone="secondary">• Access your personal information</Text>
            <Text tone="secondary">• Correct inaccurate or incomplete data</Text>
            <Text tone="secondary">• Request deletion of your data (Profile → Delete Account in the app)</Text>
            <Text tone="secondary">• Object to or restrict certain processing</Text>
            <Text tone="secondary">• Data portability</Text>
            <Text tone="secondary">• Withdraw consent at any time</Text>
          </View>
        </View>
      </Reveal>

      <Reveal index={8}>
        <View style={styles.section}>
          <Text variant="h3">7. Cookies and Tracking Technologies</Text>
          <Text tone="secondary">
            We use cookies and similar tracking technologies to collect and store information about your preferences and usage patterns. You can control cookies through your browser settings.
          </Text>
        </View>
      </Reveal>

      <Reveal index={9}>
        <View style={styles.section}>
          <Text variant="h3">8. Third-Party Services</Text>
          <Text tone="secondary">
            Our Service may contain links to third-party websites or services. We are not responsible for the privacy practices of these third parties. We encourage you to read their privacy policies.
          </Text>
        </View>
      </Reveal>

      <Reveal index={10}>
        <View style={styles.section}>
          <Text variant="h3">9. Children's Privacy</Text>
          <Text tone="secondary">
            Our Service is not intended for children under 18. We do not knowingly collect personal information from children. If you become aware that a child has provided us with personal information, please contact us.
          </Text>
        </View>
      </Reveal>

      <Reveal index={11}>
        <View style={styles.section}>
          <Text variant="h3">10. Changes to This Policy</Text>
          <Text tone="secondary">
            We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date.
          </Text>
        </View>
      </Reveal>

      <Reveal index={12}>
        <View style={styles.section}>
          <Text variant="h3">11. Contact Us</Text>
          <Text tone="secondary">
            If you have any questions about this Privacy Policy or our data practices, please contact us:
          </Text>
          <Card gap={Space.sm}>
            <Text variant="bodySmall" weight="bold" tone="brand" selectable>Email: info@savannafx.co</Text>
            <Text variant="bodySmall" weight="bold" tone="brand" selectable>Phone: +255716885996</Text>
            <Text variant="bodySmall" weight="bold" tone="brand" selectable>Location: Dar es salaam, Tanzania</Text>
            <Text variant="bodySmall" weight="bold" tone="brand" selectable>Website: www.savannafx.co</Text>
          </Card>
        </View>
      </Reveal>

      <Card variant="outline" style={styles.footer}>
        <Text variant="bodySmall" tone="muted">
          By using SavannaFX, you consent to the collection and use of your information as described in this Privacy Policy.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: Space.xxl },
  hero: { flexDirection: 'row', alignItems: 'center', gap: Space.lg, padding: Space.lg },
  section: { gap: Space.md },
  subheading: { marginTop: Space.sm },
  list: { gap: Space.sm, paddingLeft: Space.md, borderLeftWidth: 2, borderLeftColor: Colors.border },
  note: { backgroundColor: Colors.gainMuted, borderColor: withAlpha(Colors.gain, 0.35) },
  footer: { marginTop: Space.sm },
});
