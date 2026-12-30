import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { supabase, isInvalidRefreshTokenError } from '../lib/supabase';
import { Colors } from '../constants/Colors';
import BrandLogo from '../components/brand/BrandLogo';
import Welcome from '../components/app/Welcome';
import { RippleContours } from '../components/motion/ContourField';

/** Matches `imageWidth` of the native splash in app.json so the handoff is seamless. */
const SPLASH_LOGO_WIDTH = 144;
/** Keeps the wordmark's lower corners well clear of the tapering shield on small screens. */
const MIN_INNER_CONTOUR = SPLASH_LOGO_WIDTH * 1.9;

export default function IndexScreen() {
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();

      if (error && isInvalidRefreshTokenError(error)) {
        await supabase.auth.signOut({ scope: 'local' });
        await new Promise((resolve) => setTimeout(resolve, 1500));
        setShowWelcome(true);
        return;
      }

      // Small delay for splash effect
      await new Promise(resolve => setTimeout(resolve, 1500));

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
      <RippleContours inner={0.7} minInner={MIN_INNER_CONTOUR} gap={0.22} opacityRange={[0.4, 0.85]} />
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
