import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet } from 'react-native';
import { Check, Minus, TrendingDown, TrendingUp } from 'lucide-react-native';
import { router } from 'expo-router';
import { supabase } from '../lib/supabase';
import { getUser, queryClient } from '../lib/cache';
import { plural } from '../lib/format';
import { Colors } from '../constants/Colors';
import NotificationBell from '../components/app/NotificationBell';
import { Bounce, FillBar, PressableScale, Reveal } from '../components/motion';
import { Badge, Card, Column, EmptyState, Intro, List, Radius, RiskNote, Row, Screen, SkeletonList, Space, Spacing, Text, toast, type IconType } from '../components/ui';

type SentimentType = 'bullish' | 'bearish' | 'neutral';
type CurrencyPair = 'EUR/USD' | 'GBP/USD' | 'USD/JPY' | 'AUD/USD' | 'USD/CAD' | 'EUR/GBP' | 'XAU/USD';

interface PairStats {
  pair: CurrencyPair;
  bullish: number;
  bearish: number;
  neutral: number;
  total: number;
  userVote: SentimentType | null;
}

const CURRENCY_PAIRS: CurrencyPair[] = [
  'EUR/USD',
  'GBP/USD',
  'USD/JPY',
  'AUD/USD',
  'USD/CAD',
  'EUR/GBP',
  'XAU/USD',
];

const SENTIMENTS: { key: SentimentType; label: string; icon: IconType; color: string }[] = [
  { key: 'bullish', label: 'Bullish', icon: TrendingUp, color: Colors.gain },
  { key: 'bearish', label: 'Bearish', icon: TrendingDown, color: Colors.loss },
  { key: 'neutral', label: 'Neutral', icon: Minus, color: Colors.mutedForeground },
];

const CACHE_KEY = ['sentiment'];

export default function SentimentScreen() {
  const [cached] = useState(() => queryClient.getQueryData<PairStats[]>(CACHE_KEY));
  const [pairStats, setPairStats] = useState<PairStats[]>(cached ?? []);
  const [isLoading, setIsLoading] = useState(!cached);
  const [userId, setUserId] = useState<string | null>(cached ? getUser()?.id ?? null : null);

  const fetchSentimentData = useCallback(async (currentUserId: string, showLoading = true) => {
    if (showLoading) setIsLoading(true);

    const { data: votes, error } = await supabase
      .from('sentiment_votes')
      .select('currency_pair, sentiment, user_id');

    if (error) {
      console.error('Error fetching sentiment data:', error);
      setPairStats([]);
    } else {
      const stats: PairStats[] = CURRENCY_PAIRS.map((pair) => {
        const pairVotes = votes?.filter((v) => v.currency_pair === pair) || [];
        const bullishCount = pairVotes.filter((v) => v.sentiment === 'bullish').length;
        const bearishCount = pairVotes.filter((v) => v.sentiment === 'bearish').length;
        const neutralCount = pairVotes.filter((v) => v.sentiment === 'neutral').length;
        const total = bullishCount + bearishCount + neutralCount;

        const userVoteData = pairVotes.find((v) => v.user_id === currentUserId)?.sentiment || null;

        return {
          pair,
          bullish: bullishCount,
          bearish: bearishCount,
          neutral: neutralCount,
          total,
          userVote: userVoteData,
        };
      });

      queryClient.setQueryData(CACHE_KEY, stats);
      setPairStats(stats);
    }

    if (showLoading) setIsLoading(false);
  }, []);

  const fetchUserAndSentiment = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.replace('/auth/login');
      return;
    }
    setUserId(session.user.id);
    await fetchSentimentData(session.user.id, !cached);
  }, [fetchSentimentData, cached]);

  useEffect(() => {
    fetchUserAndSentiment();
  }, [fetchUserAndSentiment]);

  const onRefresh = async () => {
    if (!userId) return;
    await fetchSentimentData(userId, false);
  };

  const handleVote = async (pair: CurrencyPair, sentiment: SentimentType) => {
    if (!userId) return;

    // Check if user already voted for this pair
    const { data: existingVote } = await supabase
      .from('sentiment_votes')
      .select('*')
      .eq('user_id', userId)
      .eq('currency_pair', pair)
      .single();

    if (existingVote) {
      // Update existing vote
      const { error } = await supabase
        .from('sentiment_votes')
        .update({ sentiment })
        .eq('id', existingVote.id);

      if (error) {
        console.error('Error updating vote:', error);
        toast('Your vote could not be updated. Try again.', 'error');
      } else {
        toast(`Vote updated for ${pair}`, 'success');
        await fetchSentimentData(userId, false);
      }
    } else {
      // Insert new vote
      const { error } = await supabase
        .from('sentiment_votes')
        .insert({
          user_id: userId,
          currency_pair: pair,
          sentiment,
        });

      if (error) {
        console.error('Error submitting vote:', error);
        toast('Your vote could not be saved. Try again.', 'error');
      } else {
        toast(`Vote saved for ${pair}`, 'success');
        await fetchSentimentData(userId, false);
      }
    }
  };

  const getPercentage = (count: number, total: number) => {
    return total > 0 ? Math.round((count / total) * 100) : 0;
  };

  return (
    <Screen
      header="large"
      title="Sentiment"
      subtitle="Share your outlook on each pair and see how other members read the market."
      headerRight={<NotificationBell />}
      onRefresh={onRefresh}
    >
      {isLoading ? (
        <SkeletonList count={3} lines={3} />
      ) : pairStats.length === 0 ? (
        <EmptyState
          tone="error"
          title="Sentiment could not be loaded"
          description="Check your connection and try again."
          action={{ label: 'Try again', onPress: () => (userId ? fetchSentimentData(userId) : fetchUserAndSentiment()) }}
        />
      ) : (
        <>
          <Intro>
            <RiskNote variant="inline" title="Member opinion">
              These results reflect the views of SavannaFX members. They are not market data or trading advice.
            </RiskNote>
          </Intro>
          <List>
            {pairStats.map((stat, i) => (
              <Reveal key={stat.pair} index={i}>
                <Card gap={Spacing.item}>
                  <Row justify="space-between">
                    <Column gap={Space.xxs}>
                      <Text variant="h3">{stat.pair}</Text>
                      <Text variant="caption" tone="subtle" tabular>
                        {stat.total > 0 ? plural(stat.total, 'vote') : 'No votes yet'}
                      </Text>
                    </Column>
                    {stat.userVote ? (
                      <Badge label="Voted" tone="brand" icon={Check} style={{ alignSelf: 'center' }} />
                    ) : (
                      <Text variant="caption" tone="muted">
                        Tap to vote
                      </Text>
                    )}
                  </Row>
                  <Column accessibilityRole="radiogroup">
                    {SENTIMENTS.map(({ key, label, icon: Icon, color }, j) => {
                      const chosen = stat.userVote === key;
                      const percent = getPercentage(stat[key], stat.total);
                      return (
                        <Bounce key={key} trigger={chosen}>
                          <PressableScale
                            onPress={() => handleVote(stat.pair, key)}
                            feedback="select"
                            scaleTo={0.98}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: chosen }}
                            aria-checked={chosen}
                            accessibilityLabel={`${label} on ${stat.pair}, ${percent}%`}
                            style={[styles.option, chosen && styles.chosen]}
                          >
                            <Row gap={Spacing.related} style={styles.label}>
                              <Icon size={16} color={color} strokeWidth={2.2} />
                              <Text variant="label" tone={chosen ? 'brand' : 'secondary'} numberOfLines={1}>
                                {label}
                              </Text>
                            </Row>
                            <FillBar value={percent / 100} color={color} delay={j * 40} style={styles.bar} />
                            <Text variant="label" tabular align="right" style={styles.percent}>
                              {percent}%
                            </Text>
                          </PressableScale>
                        </Bounce>
                      );
                    })}
                  </Column>
                </Card>
              </Reveal>
            ))}
          </List>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.item,
    minHeight: 44,
    paddingHorizontal: Space.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chosen: { borderColor: Colors.primary, backgroundColor: Colors.primaryMuted },
  label: { width: 80 },
  bar: { flex: 1, width: 'auto' },
  percent: { width: 42 },
});
