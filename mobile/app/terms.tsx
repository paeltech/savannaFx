import React from 'react';
import { StyleSheet, View } from 'react-native';
import { FileText } from 'lucide-react-native';
import { Colors, withAlpha } from '../constants/Colors';
import { Reveal } from '../components/motion';
import { Card, IconTile, Screen, Space, Text } from '../components/ui';

export default function TermsScreen() {
  return (
    <Screen title="Terms & Conditions" contentStyle={styles.content}>
      <Reveal>
        <Card style={styles.hero}>
          <IconTile icon={FileText} size={44} />
          <Text variant="bodySmall" tone="secondary" style={{ flex: 1 }}>Last updated: January 15, 2026</Text>
        </Card>
      </Reveal>

      <Reveal index={2}>
        <View style={styles.section}>
          <Text variant="h3">1. Acceptance of Terms</Text>
          <Text tone="secondary">
            By accessing and using SavannaFX ("the Service"), you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to these Terms & Conditions, please do not use the Service.
          </Text>
        </View>
      </Reveal>

      <Reveal index={3}>
        <View style={styles.section}>
          <Text variant="h3">2. Description of Service</Text>
          <Text tone="secondary">
            SavannaFX provides forex trading education, signals, analysis, and related content. We are an educational platform and do not provide financial advice. All content is for informational and educational purposes only.
          </Text>
        </View>
      </Reveal>

      <Reveal index={4}>
        <View style={styles.section}>
          <Text variant="h3">3. User Responsibilities</Text>
          <Text tone="secondary">
            You agree to:
          </Text>
          <View style={styles.list}>
            <Text tone="secondary">• Provide accurate and complete information when creating your account</Text>
            <Text tone="secondary">• Maintain the security of your account credentials</Text>
            <Text tone="secondary">• Not share your account with others</Text>
            <Text tone="secondary">• Use the Service in compliance with all applicable laws and regulations</Text>
            <Text tone="secondary">• Not use the Service for any illegal or unauthorized purpose</Text>
          </View>
        </View>
      </Reveal>

      <Reveal index={5}>
        <View style={styles.section}>
          <Text variant="h3">4. Trading Risks</Text>
          <Text tone="secondary">
            Trading forex involves substantial risk of loss and is not suitable for everyone. Past performance does not guarantee future results. You should not invest money that you cannot afford to lose.
          </Text>
          <Card style={styles.note}>
            <Text variant="bodySmall">
              ⚠️ WARNING: Trading signals and analyses provided are for educational purposes only and should not be considered as financial advice. Always conduct your own research and consult with a licensed financial advisor before making investment decisions.
            </Text>
          </Card>
        </View>
      </Reveal>

      <Reveal index={6}>
        <View style={styles.section}>
          <Text variant="h3">5. Free mobile service and preferences</Text>
          <Text tone="secondary">
            This mobile application is offered without charging you fees for signals, analyses, academy content, or event listings shown in the app. You choose what notifications and emails you receive through your in-app notification preferences. Separate websites, future products, or other channels may have different terms; those do not change that this app is provided at no charge unless we notify you otherwise.
          </Text>
        </View>
      </Reveal>

      <Reveal index={7}>
        <View style={styles.section}>
          <Text variant="h3">6. Intellectual Property</Text>
          <Text tone="secondary">
            All content, including but not limited to text, graphics, logos, images, and software, is the property of SavannaFX or its content suppliers and protected by international copyright laws.
          </Text>
        </View>
      </Reveal>

      <Reveal index={8}>
        <View style={styles.section}>
          <Text variant="h3">7. Limitation of Liability</Text>
          <Text tone="secondary">
            SavannaFX shall not be liable for any direct, indirect, incidental, special, or consequential damages resulting from the use or inability to use the Service, including but not limited to trading losses.
          </Text>
        </View>
      </Reveal>

      <Reveal index={9}>
        <View style={styles.section}>
          <Text variant="h3">8. Account Termination</Text>
          <Text tone="secondary">
            We reserve the right to terminate or suspend your account at any time, with or without cause or notice, for conduct that we believe violates these Terms or is harmful to other users, us, or third parties, or for any other reason.
          </Text>
        </View>
      </Reveal>

      <Reveal index={10}>
        <View style={styles.section}>
          <Text variant="h3">9. Changes to Terms</Text>
          <Text tone="secondary">
            We reserve the right to modify these Terms at any time. We will notify users of any material changes. Your continued use of the Service after such modifications constitutes acceptance of the updated Terms.
          </Text>
        </View>
      </Reveal>

      <Reveal index={11}>
        <View style={styles.section}>
          <Text variant="h3">10. Governing Law</Text>
          <Text tone="secondary">
            These Terms shall be governed by and construed in accordance with the laws of the jurisdiction in which SavannaFX operates, without regard to its conflict of law provisions.
          </Text>
        </View>
      </Reveal>

      <Reveal index={12}>
        <View style={styles.section}>
          <Text variant="h3">11. Contact Information</Text>
          <Text tone="secondary">
            If you have any questions about these Terms, please contact us at:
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
          By using SavannaFX, you acknowledge that you have read, understood, and agree to be bound by these Terms & Conditions.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: Space.xxl },
  hero: { flexDirection: 'row', alignItems: 'center', gap: Space.lg, padding: Space.lg },
  section: { gap: Space.md },
  list: { gap: Space.sm, paddingLeft: Space.md, borderLeftWidth: 2, borderLeftColor: Colors.border },
  note: { backgroundColor: Colors.warningMuted, borderColor: withAlpha(Colors.warning, 0.35) },
  footer: { marginTop: Space.sm },
});
