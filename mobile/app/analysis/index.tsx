import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, withAlpha } from '../../../shared/constants/colors';
import { ChevronLeft, Bell, Calendar, TrendingUp, AlertCircle } from 'lucide-react-native';
import { router } from 'expo-router';
import { supabase } from '../../lib/supabase';
import type { TradeAnalysis } from '../../../shared/types/analysis';
import { useUnreadNotificationsCount } from '../../hooks/use-unread-notifications';
import { Fonts } from '../../constants/Typography';

export default function AnalysisScreen() {
  const [analyses, setAnalyses] = useState<TradeAnalysis[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { unreadCount } = useUnreadNotificationsCount();

  useEffect(() => {
    fetchAnalyses();

    // Subscribe to real-time updates for analyses
    const channel = supabase
      .channel('analyses-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'trade_analyses'
        },
        (payload) => {
          console.log('Analysis update received:', payload);
          fetchAnalyses(true);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchAnalyses = async (isRefreshing = false) => {
    try {
      if (!isRefreshing) {
        setIsLoading(true);
      }
      const { data, error } = await supabase
        .from('trade_analyses')
        .select('*')
        .order('analysis_date', { ascending: false })
        .limit(20);

      if (error) {
        console.error('Error fetching analyses:', error);
        return;
      }

      setAnalyses(data || []);
    } catch (error) {
      console.error('Error fetching analyses:', error);
    } finally {
      if (!isRefreshing) {
        setIsLoading(false);
      }
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAnalyses(true);
    setRefreshing(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const isToday = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isThisWeek = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const weekAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7);
    return date >= weekAgo && date <= today && !isToday(dateString);
  };

  const todayAnalyses = analyses.filter(analysis => isToday(analysis.analysis_date));
  const thisWeekAnalyses = analyses.filter(analysis => isThisWeek(analysis.analysis_date));
  const olderAnalyses = analyses.filter(analysis => !isToday(analysis.analysis_date) && !isThisWeek(analysis.analysis_date));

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
    switch (riskLevel) {
      case 'high':
        return <AlertCircle size={16} color={Colors.loss} strokeWidth={2} />;
      case 'medium':
        return <AlertCircle size={16} color={Colors.warning} strokeWidth={2} />;
      case 'low':
        return <AlertCircle size={16} color={Colors.gain} strokeWidth={2} />;
      default:
        return null;
    }
  };

  const renderAnalysisCard = (analysis: TradeAnalysis) => (
    <TouchableOpacity 
      key={analysis.id} 
      style={styles.analysisCard}
      onPress={() => router.push(`/analysis/${analysis.id}`)}
    >
      <View style={styles.cardHeader}>
        <View style={styles.pairContainer}>
          <Text style={styles.tradingPair}>{analysis.trading_pair}</Text>
          {analysis.risk_level != null && (
            <View style={[styles.riskBadge, { borderColor: getRiskColor(analysis.risk_level) }]}>
              {getRiskIcon(analysis.risk_level)}
              <Text style={[styles.riskText, { color: getRiskColor(analysis.risk_level) }]}>
                {analysis.risk_level.toUpperCase()}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.cardHeaderMeta}>
          <Calendar size={14} color={Colors.mutedForeground} strokeWidth={2} />
          <Text style={styles.cardHeaderMetaText}>{formatDate(analysis.analysis_date)}</Text>
        </View>
      </View>

      <Text style={styles.analysisTitle} numberOfLines={2}>
        {analysis.title}
      </Text>

      {analysis.summary != null && (
        <Text style={styles.analysisSummary} numberOfLines={3}>
          {analysis.summary}
        </Text>
      )}

      <View style={styles.cardFooter}>
        <View style={styles.dateContainer}>
          <Calendar size={14} color={Colors.mutedForeground} strokeWidth={2} />
          <Text style={styles.dateText}>{formatDate(analysis.analysis_date)}</Text>
        </View>
        <TouchableOpacity 
          style={styles.viewButton}
          onPress={() => router.push(`/analysis/${analysis.id}`)}
        >
          <Text style={styles.viewButtonText}>View Details</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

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
        <Text style={styles.headerTitle}>Analysis</Text>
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        {/* Page Title */}
        <Text style={styles.pageTitle}>Trade Analysis</Text>
        <Text style={styles.pageSubtitle}>
          Daily trading pair analysis with technical and fundamental insights
        </Text>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <>
            {/* Today's Analyses */}
            {todayAnalyses.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>TODAY'S ANALYSIS</Text>
                {todayAnalyses.map(renderAnalysisCard)}
              </View>
            )}

            {/* This Week's Analyses */}
            {thisWeekAnalyses.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>THIS WEEK</Text>
                {thisWeekAnalyses.map(renderAnalysisCard)}
              </View>
            )}

            {/* Older Analyses */}
            {olderAnalyses.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>PREVIOUS ANALYSES</Text>
                {olderAnalyses.map(renderAnalysisCard)}
              </View>
            )}

            {analyses.length === 0 && (
              <View style={styles.emptyContainer}>
                <TrendingUp size={48} color={Colors.borderStrong} strokeWidth={2} />
                <Text style={styles.emptyText}>No analyses available yet</Text>
                <Text style={styles.emptySubtext}>Check back soon for daily trading insights</Text>
              </View>
            )}
          </>
        )}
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
  pageTitle: {
    color: Colors.foreground,
    fontSize: 28,
    fontFamily: Fonts.bold,
    marginBottom: 8,
  },
  pageSubtitle: {
    color: Colors.mutedForeground,
    fontSize: 14,
    fontFamily: Fonts.regular,
    marginBottom: 24,
    lineHeight: 20,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    color: Colors.primary,
    fontSize: 13,
    fontFamily: Fonts.regular,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 16,
  },
  analysisCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  pairContainer: {
    flex: 1,
    marginRight: 12,
  },
  tradingPair: {
    color: Colors.foreground,
    fontSize: 20,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  riskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: withAlpha(Colors.background, 0.3),
  },
  riskText: {
    fontSize: 11,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
    marginLeft: 4,
  },
  cardHeaderMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 4,
    maxWidth: '42%',
  },
  cardHeaderMetaText: {
    color: Colors.mutedForeground,
    fontSize: 12,
    fontFamily: Fonts.regular,
    marginLeft: 6,
    flexShrink: 1,
    textAlign: 'right',
  },
  analysisTitle: {
    color: Colors.foreground,
    fontSize: 16,
    fontFamily: Fonts.bold,
    lineHeight: 22,
    marginBottom: 12,
  },
  analysisSummary: {
    color: Colors.mutedForeground,
    fontSize: 14,
    fontFamily: Fonts.regular,
    lineHeight: 20,
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    color: Colors.mutedForeground,
    fontSize: 13,
    fontFamily: Fonts.regular,
    marginLeft: 6,
  },
  viewButton: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: Colors.primary,
  },
  viewButtonText: {
    color: Colors.primaryForeground,
    fontSize: 13,
    fontFamily: Fonts.bold,
    letterSpacing: 0.5,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyContainer: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyText: {
    color: Colors.foreground,
    fontSize: 18,
    fontFamily: Fonts.bold,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    color: Colors.mutedForeground,
    fontSize: 14,
    fontFamily: Fonts.regular,
    textAlign: 'center',
  },
});
