import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from './Typography';
import { theme } from '../theme';

export function InboxButton() {
  return <Pressable accessibilityRole="button" accessibilityLabel="Open Inbox"
    onPress={() => router.navigate('/inbox')}
    style={({ pressed }) => [styles.button, pressed && { opacity: 0.5 }]}>
    <Text style={styles.label}>Inbox</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  button: { marginRight: 8, minWidth: 48, minHeight: 48, paddingHorizontal: 12,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderRadius: 12, borderColor: theme.colors.green, backgroundColor: theme.colors.green },
  label: { color: theme.colors.surface, fontSize: 16, fontWeight: '700' },
});
