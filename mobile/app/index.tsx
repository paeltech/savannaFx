import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { supabase, isInvalidRefreshTokenError } from '../lib/supabase';
import { getUser } from '../lib/cache';
import { Colors } from '../constants/Colors';
import BrandLogo from '../components/brand/BrandLogo';
import Welcome from '../components/app/Welcome';

/** Matches `imageWidth` of the native splash in app.json so the handoff is seamless. */
const SPLASH_LOGO_WIDTH = 144;

/** The root layout has already validated the session, so this screen routes on at once. */
export default function IndexScreen() {
  const [showWelcome, setShowWelcome] = useState(() => !getUser());

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();

      if (error && isInvalidRefreshTokenError(error)) {
        await supabase.auth.signOut({ scope: 'local' });
        setShowWelcome(true);
        return;
      }

      if (session) {
        router.replace('/home');
      } else {
        setShowWelcome(true);
      }
    } catch (error) {
      if (isInvalidRefreshTokenError(error)) {
        await supabase.auth.signOut({ scope: 'local' });
      }
      setShowWelcome(true);
    }
  };

  if (showWelcome) return <Welcome />;

  return (
    <View style={styles.container} testID="splash">
      <BrandLogo variant="stacked" width={SPLASH_LOGO_WIDTH} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
