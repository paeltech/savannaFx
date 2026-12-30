import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, withAlpha } from '../../shared/constants/colors';
import { ChevronLeft, Bell, Users, CheckCircle2, Calendar, Video, MessageSquare, TrendingUp } from 'lucide-react-native';
import { router } from 'expo-router';
import { useUnreadNotificationsCount } from '../hooks/use-unread-notifications';
import { Fonts } from '../constants/Typography';

interface MentorshipFeature {
  icon: typeof Users;
  title: string;
  description: string;
}

const features: MentorshipFeature[] = [
  {
    icon: Users,
    title: 'Group Sessions',
    description: 'Interactive group mentorship sessions',
  },
  {
    icon: Video,
    title: 'Live Trading',
    description: 'Watch pro traders in action',
  },
  {
    icon: MessageSquare,
    title: 'Community Support',
    description: '24/7 access to trading community',
  },
  {
    icon: TrendingUp,
    title: 'Strategy Breakdown',
    description: 'Detailed analysis of winning strategies',
  },
  {
    icon: Calendar,
    title: 'Weekly Webinars',
    description: 'Regular educational webinars',
  },
  {
    icon: CheckCircle2,
    title: 'Progress Tracking',
    description: 'Monitor your trading journey',
  },
];

const benefits = [
  'Access to experienced trading mentors',
  'Personalized feedback on your trades',
  'Exclusive market insights and analysis',
  'Community of like-minded traders',
  'Ongoing support and accountability',
  'Real-time trade alerts and signals',
];

export default function MentorshipScreen() {
  const { unreadCount } = useUnreadNotificationsCount();
  
  const handleJoin = () => {
    alert('Thanks for your interest. We will contact you when mentorship spots open. There is no payment step in the app.');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ChevronLeft size={24} color={Colors.primary} strokeWidth={2.5} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Mentorship</Text>
          <TouchableOpacity 
            style={styles.notificationIcon}
            onPress={() => router.push('/notifications')}
          >
            <Bell size={20} color={Colors.primary} strokeWidth={2} />
            {unreadCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Hero Section */}
        <View style={styles.heroCard}>
          <View style={styles.heroIcon}>
            <Users size={32} color={Colors.primary} strokeWidth={2} />
          </View>
          <Text style={styles.heroTitle}>Join Our Mentorship Program</Text>
          <Text style={styles.heroDescription}>
            Accelerate your trading journey with guidance from experienced professionals
          </Text>
        </View>

        {/* Features Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>What You'll Get</Text>
          <View style={styles.featuresGrid}>
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <View key={index} style={styles.featureCard}>
                  <View style={styles.featureIconContainer}>
                    <Icon size={24} color={Colors.primary} strokeWidth={2} />
                  </View>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureDescription}>{feature.description}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Benefits Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Program Benefits</Text>
          <View style={styles.benefitsCard}>
            {benefits.map((benefit, index) => (
              <View key={index} style={styles.benefitRow}>
                <CheckCircle2 size={18} color={Colors.primary} strokeWidth={2.5} />
                <Text style={styles.benefitText}>{benefit}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* CTA Section */}
        <View style={styles.ctaCard}>
          <Text style={styles.ctaTitle}>Interested in mentorship?</Text>
          <Text style={styles.ctaDescription}>
            Request a spot on the waitlist. Our team will reach out when cohorts open. The app does not collect payment for this.
          </Text>
          <TouchableOpacity style={styles.ctaButton} onPress={handleJoin}>
            <Users size={20} color={Colors.primaryForeground} strokeWidth={2} />
            <Text style={styles.ctaButtonText}>Join waitlist</Text>
          </TouchableOpacity>
          <Text style={styles.ctaNote}>We'll follow up by email or phone</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.card,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: Fonts.bold,
    color: Colors.foreground,
  },
  notificationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.card,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.loss,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    color: Colors.statusForeground,
    fontSize: 10,
    fontFamily: Fonts.bold,
    lineHeight: 12,
  },
  heroCard: {
    backgroundColor: Colors.primary,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 32,
  },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 24,
    fontFamily: Fonts.bold,
    color: Colors.primaryForeground,
    textAlign: 'center',
    marginBottom: 8,
  },
  heroDescription: {
    fontSize: 16,
    fontFamily: Fonts.regular,
    color: Colors.primaryForeground,
    textAlign: 'center',
    lineHeight: 22,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: Fonts.bold,
    color: Colors.foreground,
    marginBottom: 16,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureCard: {
    width: '48%',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  featureIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: withAlpha(Colors.primary, 0.1),
    borderWidth: 2,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureTitle: {
    fontSize: 16,
    fontFamily: Fonts.bold,
    color: Colors.foreground,
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 13,
    fontFamily: Fonts.regular,
    color: Colors.mutedForeground,
    lineHeight: 18,
  },
  benefitsCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  benefitText: {
    flex: 1,
    fontSize: 15,
    fontFamily: Fonts.regular,
    color: Colors.foregroundSecondary,
    marginLeft: 12,
  },
  ctaCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  ctaTitle: {
    fontSize: 24,
    fontFamily: Fonts.bold,
    color: Colors.foreground,
    textAlign: 'center',
    marginBottom: 8,
  },
  ctaDescription: {
    fontSize: 15,
    fontFamily: Fonts.regular,
    color: Colors.mutedForeground,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    width: '100%',
  },
  ctaButtonText: {
    fontSize: 16,
    fontFamily: Fonts.bold,
    color: Colors.primaryForeground,
    marginLeft: 8,
  },
  ctaNote: {
    fontSize: 13,
    fontFamily: Fonts.regular,
    color: Colors.primary,
    marginTop: 12,
    textAlign: 'center',
  },
});
