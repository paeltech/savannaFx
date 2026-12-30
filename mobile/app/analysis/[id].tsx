import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, withAlpha } from '../../../shared/constants/colors';
import {
  ChevronLeft,
  Bell,
  Calendar,
  TrendingUp,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  Target,
  FileText,
} from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';
import type { TradeAnalysis } from '../../../shared/types/analysis';
import { useUnreadNotificationsCount } from '../../hooks/use-unread-notifications';
import { Fonts, tabularNums } from '../../constants/Typography';

export default function AnalysisDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [analysis, setAnalysis] = useState<TradeAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { unreadCount } = useUnreadNotificationsCount();

  useEffect(() => {
    if (id) {
      fetchAnalysis();
    }
  }, [id]);

  const fetchAnalysis = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('trade_analyses')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        console.error('Error fetching analysis:', error);
        Alert.alert('Error', 'Failed to load analysis details');
        return;
      }

      setAnalysis(data);
    } catch (error) {
      console.error('Error fetching analysis:', error);
      Alert.alert('Error', 'An error occurred while loading the analysis');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getRiskColor = (riskLevel: string | null) => {
    switch (riskLevel) {
      case 'high':
        return Colors.loss;
      case 'medium':
        return Colors.warning;
      case 'low':
        return Colors.gain;
      default:
        return Colors.mutedForeground;
    }
  };

  const getRiskIcon = (riskLevel: string | null) => {
    const color = getRiskColor(riskLevel);
    return <AlertCircle size={18} color={color} strokeWidth={2} />;
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!analysis) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Analysis not found</Text>
          <TouchableOpacity style={styles.backToListButton} onPress={() => router.back()}>
            <Text style={styles.backToListText}>Back to Analysis</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ChevronLeft size={28} color={Colors.primary} strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Analysis Details</Text>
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

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false as boolean}
      >
        {/* Trading Pair Header */}
        <View style={styles.pairHeader}>
          <Text style={styles.tradingPair}>{analysis.trading_pair}</Text>
          {analysis.risk_level != null && (
            <View style={[styles.riskBadge, { borderColor: getRiskColor(analysis.risk_level) }]}>
              {getRiskIcon(analysis.risk_level)}
              <Text style={[styles.riskText, { color: getRiskColor(analysis.risk_level) }]}>
                {analysis.risk_level.toUpperCase()} RISK
              </Text>
            </View>
          )}
        </View>

        {/* Date */}
        <View style={styles.dateContainer}>
          <Calendar size={16} color={Colors.mutedForeground} strokeWidth={2} />
          <Text style={styles.dateText}>
            Analysis posted on: {formatDate(analysis.analysis_date)}
          </Text>
        </View>

        {/* Title */}
        <Text style={styles.title}>{analysis.title}</Text>

        {/* Summary */}
        {analysis.summary != null && (
          <View style={styles.summaryCard}>
            <View style={styles.sectionHeader}>
              <FileText size={20} color={Colors.primary} strokeWidth={2} />
              <Text style={styles.sectionTitle}>Summary</Text>
            </View>
            <Text style={styles.summaryText}>{analysis.summary}</Text>
          </View>
        )}

        {/* Entry Levels */}
        {analysis.entry_levels != null && Object.keys(analysis.entry_levels).length > 0 && (
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <ArrowDown size={20} color={Colors.gain} strokeWidth={2} />
              <Text style={styles.sectionTitle}>Entry Levels</Text>
            </View>
            <View style={styles.levelsContainer}>
              {Object.entries(analysis.entry_levels).map(([key, value]) => (
                <View key={key} style={styles.levelRow}>
                  <Text style={styles.levelLabel}>{key.replace(/_/g, ' ').toUpperCase()}:</Text>
                  <Text style={styles.levelValue}>{String(value)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Exit Levels */}
        {analysis.exit_levels != null && Object.keys(analysis.exit_levels).length > 0 && (
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <ArrowUp size={20} color={Colors.loss} strokeWidth={2} />
              <Text style={styles.sectionTitle}>Exit Levels</Text>
            </View>
            <View style={styles.levelsContainer}>
              {Object.entries(analysis.exit_levels).map(([key, value]) => (
                <View key={key} style={styles.levelRow}>
                  <Text style={styles.levelLabel}>{key.replace(/_/g, ' ').toUpperCase()}:</Text>
                  <Text style={styles.levelValue}>{String(value)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Technical Analysis */}
        {analysis.technical_analysis != null && Object.keys(analysis.technical_analysis).length > 0 && (
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <TrendingUp size={20} color={Colors.primary} strokeWidth={2} />
              <Text style={styles.sectionTitle}>Technical Analysis</Text>
            </View>
            <View style={styles.contentContainer}>
              {Object.entries(analysis.technical_analysis).map(([key, value]) => (
                <View key={key} style={styles.analysisItem}>
                  <Text style={styles.analysisKey}>{key.replace(/_/g, ' ').toUpperCase()}</Text>
                  <Text style={styles.analysisValue}>
                    {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Fundamental Analysis */}
        {analysis.fundamental_analysis != null && Object.keys(analysis.fundamental_analysis).length > 0 && (
          <View style={styles.card}>
            <View style={styles.sectionHeader}>
              <Target size={20} color={Colors.primary} strokeWidth={2} />
              <Text style={styles.sectionTitle}>Fundamental Analysis</Text>
            </View>
            <View style={styles.contentContainer}>
              {Object.entries(analysis.fundamental_analysis).map(([key, value]) => (
                <View key={key} style={styles.analysisItem}>
                  <Text style={styles.analysisKey}>{key.replace(/_/g, ' ').toUpperCase()}</Text>
                  <Text style={styles.analysisValue}>
                    {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Detailed Analysis */}
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <FileText size={20} color={Colors.primary} strokeWidth={2} />
            <Text style={styles.sectionTitle}>Detailed Analysis</Text>
          </View>
          <Text style={styles.contentText}>{analysis.content}</Text>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: Colors.foreground,
    fontSize: 20,
    fontFamily: Fonts.bold,
  },
  notificationIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surfaceRaised,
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    color: Colors.foreground,
    fontSize: 18,
    fontFamily: Fonts.bold,
    marginBottom: 16,
  },
  backToListButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: Colors.primary,
    borderRadius: 12,
  },
  backToListText: {
    color: Colors.primaryForeground,
    fontSize: 14,
    fontFamily: Fonts.bold,
  },
  pairHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tradingPair: {
    color: Colors.foreground,
    fontSize: 32,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
  riskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: withAlpha(Colors.background, 0.3),
  },
  riskText: {
    fontSize: 12,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
    marginLeft: 6,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dateText: {
    color: Colors.mutedForeground,
    fontSize: 14,
    fontFamily: Fonts.regular,
    marginLeft: 8,
  },
  title: {
    color: Colors.foreground,
    fontSize: 24,
    fontFamily: Fonts.bold,
    lineHeight: 32,
    marginBottom: 24,
  },
  summaryCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    color: Colors.foreground,
    fontSize: 18,
    fontFamily: Fonts.bold,
    marginLeft: 10,
  },
  summaryText: {
    color: Colors.foregroundSecondary,
    fontSize: 15,
    fontFamily: Fonts.regular,
    lineHeight: 24,
  },
  levelsContainer: {
    gap: 12,
  },
  levelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: Colors.background,
    borderRadius: 8,
  },
  levelLabel: {
    color: Colors.mutedForeground,
    fontSize: 13,
    fontFamily: Fonts.regular,
  },
  levelValue: {
    ...tabularNums,
    color: Colors.foreground,
    fontSize: 15,
    fontFamily: Fonts.bold,
  },
  contentContainer: {
    gap: 16,
  },
  analysisItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  analysisKey: {
    color: Colors.mutedForeground,
    fontSize: 12,
    fontFamily: Fonts.regular,
    marginBottom: 6,
  },
  analysisValue: {
    color: Colors.foreground,
    fontSize: 14,
    fontFamily: Fonts.regular,
    lineHeight: 20,
  },
  contentText: {
    color: Colors.foregroundSecondary,
    fontSize: 15,
    fontFamily: Fonts.regular,
    lineHeight: 24,
  },
});
