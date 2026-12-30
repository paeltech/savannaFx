import React from 'react';
import { Linking, Platform, StyleSheet } from 'react-native';
import { CalendarDays, Clock, ExternalLink, CircleAlert, Info, TriangleAlert } from 'lucide-react-native';
import { WebView } from 'react-native-webview';
import { Colors } from '../constants/Colors';
import NotificationBell from '../components/app/NotificationBell';
import { Reveal } from '../components/motion';
import { Button, Card, Column, IconTile, ListGroup, ListItem, Screen, Section, Spacing, Text, toast, useGutter } from '../components/ui';

const CALENDAR_URL = 'https://www.forexfactory.com/calendar';
const isWeb = Platform.OS === 'web';

const openCalendar = () => {
  Linking.openURL(CALENDAR_URL).catch(() => toast('Forex Factory could not be opened. Try again.', 'error'));
};

export default function CalendarScreen() {
  const gutter = useGutter();
  const [showWebView, setShowWebView] = React.useState(!isWeb);
  const frame = { title: 'Economic calendar', headerRight: <NotificationBell /> };

  if (showWebView) {
    return (
      <Screen {...frame} scroll={false}>
        <Text variant="bodySmall" tone="muted" style={[styles.intro, { paddingHorizontal: gutter }]}>
          Upcoming economic releases that can move the markets.
        </Text>
        <WebView
          source={{ uri: CALENDAR_URL }}
          style={styles.webView}
          onError={() => setShowWebView(false)}
          scalesPageToFit={true}
          javaScriptEnabled={true}
          domStorageEnabled={true}
        />
      </Screen>
    );
  }

  return (
    <Screen {...frame} header="large" subtitle="Upcoming economic releases that can move the markets.">
      <Reveal>
        <Card gap={Spacing.field}>
          <IconTile icon={CalendarDays} size={48} />
          <Column gap={Spacing.tight}>
            <Text variant="h3">{isWeb ? 'View the calendar on Forex Factory' : 'The calendar could not be loaded'}</Text>
            <Text tone="muted">
              {isWeb
                ? 'The economic calendar is provided by Forex Factory and opens in your browser.'
                : 'Check your connection and try again, or open the calendar on Forex Factory.'}
            </Text>
          </Column>
          <Column>
            <Button label="Visit Forex Factory" iconRight={ExternalLink} onPress={openCalendar} />
            {!isWeb && <Button label="Try again" variant="secondary" onPress={() => setShowWebView(true)} />}
          </Column>
        </Card>
      </Reveal>

      <Reveal index={1}>
        <Section title="How to read the calendar">
          <ListGroup>
            <ListItem icon={TriangleAlert} tone="loss" title="High impact" subtitle="Marked in red. These releases tend to move markets the most." />
            <ListItem icon={CircleAlert} tone="warning" title="Medium impact" subtitle="Marked in orange. These can cause moderate moves." />
            <ListItem icon={Info} title="Low impact" subtitle="Marked in yellow. These usually have a smaller effect." />
            <ListItem icon={Clock} title="Allow time around releases" subtitle="Consider standing aside for 15 to 30 minutes before and after high-impact events." />
          </ListGroup>
        </Section>
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { paddingVertical: Spacing.item },
  webView: { flex: 1, backgroundColor: Colors.background },
});
