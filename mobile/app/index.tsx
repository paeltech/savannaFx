import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { supabase, isInvalidRefreshTokenError } from '../lib/supabase';
import { Colors } from '../constants/Colors';
import BrandLogo from '../components/brand/BrandLogo';
import Welcome from '../components/app/Welcome';
import { RippleContours } from '../components/motion/ContourField';

/** Matches the logo width of the native splash image so the handoff is seamless. */
const SPLASH_LOGO_WIDTH = 180;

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
      <RippleContours inner={0.62} gap={0.24} opacityRange={[0.35, 0.85]} />
      <View style={styles.logo}>
        <BrandLogo width={SPLASH_LOGO_WIDTH} />
      </View>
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
  logo: {
    backgroundColor: Colors.background,
    borderRadius: 16,
    paddingHorizontal: 4,
  },
});
