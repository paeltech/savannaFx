import React, { useState, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Calculator as CalculatorIcon } from 'lucide-react-native';
import { Colors } from '../constants/Colors';
import { Fonts, Typography } from '../constants/Typography';
import NotificationBell from '../components/app/NotificationBell';
import { AnimatedNumber, Reveal } from '../components/motion';
import { Card, Chip, Column, Divider, EmptyState, Input, KeyValue, RiskNote, Row, Screen, Section, Select, Space, Text } from '../components/ui';

const currencyPairs = [
  { value: 'EUR/USD', label: 'EUR/USD' },
  { value: 'GBP/USD', label: 'GBP/USD' },
  { value: 'USD/JPY', label: 'USD/JPY' },
  { value: 'AUD/USD', label: 'AUD/USD' },
  { value: 'USD/CAD', label: 'USD/CAD' },
  { value: 'XAU/USD', label: 'XAU/USD (Gold)' },
];

const RISK_PRESETS = ['0.5', '1', '2', '3'];

const formatNumber = (num: number, decimals: number = 2) =>
  num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

const formatMoney = (num: number) => `$${formatNumber(num)}`;
const formatStandard = (num: number) => formatNumber(num, 3);
const formatMini = (num: number) => formatNumber(num, 2);
const formatMicro = (num: number) => formatNumber(num, 1);
const formatUnits = (num: number) => formatNumber(num, 0);

/** Flags a typed value the calculation cannot use. Empty fields are left to the empty state. */
const fieldError = (value: string) => (value.trim() !== '' && !((parseFloat(value) || 0) > 0) ? 'Must be above 0.' : null);

function ResultRow({ label, value, format }: { label: string; value: number; format: (num: number) => string }) {
  return <KeyValue label={label} value={<AnimatedNumber value={value} format={format} style={styles.rowValue} />} />;
}

export default function CalculatorScreen() {
  const [accountBalance, setAccountBalance] = useState('10000');
  const [riskPercentage, setRiskPercentage] = useState('2');
  const [stopLossPips, setStopLossPips] = useState('50');
  const [currencyPair, setCurrencyPair] = useState('EUR/USD');

  const calculation = useMemo(() => {
    const balance = parseFloat(accountBalance) || 0;
    const risk = parseFloat(riskPercentage) || 0;
    const stopLoss = parseFloat(stopLossPips) || 0;

    if (balance <= 0 || risk <= 0 || stopLoss <= 0) {
      return null;
    }

    const riskAmount = (balance * risk) / 100;
    const pipValuePerStandardLot = 10;
    const standardLots = riskAmount / (stopLoss * pipValuePerStandardLot);
    const miniLots = standardLots * 10;
    const microLots = standardLots * 100;
    const positionValue = standardLots * 100000;

    return {
      riskAmount,
      standardLots,
      miniLots,
      microLots,
      positionValue,
    };
  }, [accountBalance, riskPercentage, stopLossPips]);

  return (
    <Screen title="Position size calculator" headerRight={<NotificationBell />} keyboard>
      <Text tone="muted">Estimate a lot size from your balance, the share you are willing to risk and your stop loss.</Text>

      <Reveal style={styles.form}>
        <Select label="Currency pair" value={currencyPair} options={currencyPairs} onChange={setCurrencyPair} />

        <Row gap={Space.md} align="flex-start">
          <Input
            label="Account balance"
            value={accountBalance}
            onChangeText={setAccountBalance}
            keyboardType="decimal-pad"
            placeholder="10000"
            right="USD"
            tabular
            error={fieldError(accountBalance)}
            style={styles.half}
          />
          <Input
            label="Stop loss"
            value={stopLossPips}
            onChangeText={setStopLossPips}
            keyboardType="decimal-pad"
            placeholder="50"
            right="pips"
            tabular
            error={fieldError(stopLossPips)}
            style={styles.half}
          />
        </Row>

        <Column gap={Space.md}>
          <Input
            label="Risk per trade"
            value={riskPercentage}
            onChangeText={setRiskPercentage}
            keyboardType="decimal-pad"
            placeholder="2"
            right="%"
            tabular
            error={fieldError(riskPercentage)}
          />
          <Row>
            {RISK_PRESETS.map((preset) => (
              <Chip
                key={preset}
                label={`${preset}%`}
                selected={parseFloat(riskPercentage) === parseFloat(preset)}
                onPress={() => setRiskPercentage(preset)}
                style={styles.half}
              />
            ))}
          </Row>
        </Column>
      </Reveal>

      <Reveal index={1}>
        <Section title="Estimate" style={{ marginTop: Space.xs }}>
          {calculation != null ? (
            <Card padding={Space.xl} gap={Space.md}>
              <Row justify="space-between" align="flex-end" wrap gap={Space.md}>
                <View>
                  <Text variant="bodySmall" tone="muted">
                    Standard lots
                  </Text>
                  <AnimatedNumber value={calculation.standardLots} format={formatStandard} style={styles.headline} />
                </View>
                <View>
                  <Text variant="bodySmall" tone="muted">
                    Amount at risk
                  </Text>
                  <AnimatedNumber value={calculation.riskAmount} format={formatMoney} style={styles.amount} />
                </View>
              </Row>
              <Divider />
              <View>
                <ResultRow label="Mini lots" value={calculation.miniLots} format={formatMini} />
                <ResultRow label="Micro lots" value={calculation.microLots} format={formatMicro} />
                <ResultRow label="Units" value={calculation.positionValue} format={formatUnits} />
              </View>
            </Card>
          ) : (
            <EmptyState compact icon={CalculatorIcon} title="Enter your trade details" description="Add a balance, risk and stop loss above zero to see an estimate." />
          )}
        </Section>
      </Reveal>

      <Reveal index={2}>
        <RiskNote title="About this estimate">
          This estimate assumes $10 per pip per standard lot for every pair, and 100,000 units per standard lot. Actual values differ by pair and broker, especially for gold. Check them before you trade, and only risk what you can afford to lose.
        </RiskNote>
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: Space.lg },
  half: { flex: 1 },
  headline: { ...Typography.numericLarge, color: Colors.foreground },
  amount: { ...Typography.h3, color: Colors.foreground },
  rowValue: { ...Typography.bodySmall, fontFamily: Fonts.bold, color: Colors.foreground, flex: 1, textAlign: 'right' },
});
