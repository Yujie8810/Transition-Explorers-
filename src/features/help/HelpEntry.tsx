import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';
import { Text } from '../../components/Typography';
import { theme } from '../../theme';

const hintKey = 'career-commons:help-hint-seen';

function openHelp(section: string) {
  router.push({ pathname: '/help', params: { section } });
}

export function HelpButton({ section }: { section: string }) {
  return <Pressable accessibilityRole="button" accessibilityHint="Opens the app guide"
    onPress={() => openHelp(section)}
    style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
    <Text style={[styles.label, styles.helpLabel]}>Need Help?</Text>
  </Pressable>;
}

export function CloseHelpButton() {
  return <Pressable accessibilityRole="button" accessibilityLabel="Close help"
    onPress={() => router.canGoBack() ? router.back() : router.replace('/')}
    style={({ pressed }) => [styles.button, Platform.OS === 'web' && styles.closePill, pressed && styles.pressed]}>
    <Text style={styles.label}>Close</Text>
  </Pressable>;
}

export function HelpHint() {
  const [visible, setVisible] = useState(false);

  useFocusEffect(useCallback(() => {
    let focused = true;
    void AsyncStorage.getItem(hintKey).then(seen => {
      if (!focused || seen) return;
      setVisible(true);
      return AsyncStorage.setItem(hintKey, 'true');
    }).catch(() => {
      // The guide stays available in the header if storage is unavailable.
    });

    return () => {
      focused = false;
      setVisible(false);
    };
  }, []));

  if (!visible) return null;
  return <Pressable accessibilityRole="button" onPress={() => openHelp('index')}
    style={({ pressed }) => [styles.hint, pressed && styles.pressed]}>
    <Text style={styles.label}>New here? Open the quick guide.</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 8,
  },
  closePill: {
    minHeight: 44, paddingHorizontal: 12, marginEnd: theme.spacing.sm,
    backgroundColor: theme.colors.surface, borderColor: theme.colors.border,
    borderWidth: 1, borderRadius: 22,
  },
  label: { color: theme.colors.green, fontSize: 14, fontWeight: '700' },
  helpLabel: { fontSize: 16 },
  hint: {
    minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: theme.colors.lime, borderRadius: 12,
  },
  pressed: { opacity: 0.6 },
});
