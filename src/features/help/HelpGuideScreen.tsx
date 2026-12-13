import { Link, router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { AppButton } from '../../components/AppButton';
import { Screen } from '../../components/Screen';
import { Text } from '../../components/Typography';
import { theme } from '../../theme';
import { helpGuides } from './helpGuides';

export default function HelpGuideScreen() {
  const { topic } = useLocalSearchParams<{ topic: string }>();
  const guide = helpGuides.find(item => item.id === topic);

  return <Screen title={guide?.title ?? 'Guide unavailable'}>
    {guide?.steps.map((step, index) => (
      <Text key={step} style={styles.step}>{index + 1}. {step}</Text>
    ))}
    {guide ? (
      <Link href={guide.destination.href} dismissTo asChild>
        <Pressable accessibilityRole="link" style={styles.destination}>
          <Text style={styles.destinationLabel}>{guide.destination.label}</Text>
        </Pressable>
      </Link>
    ) : null}
    <AppButton label="Back to help" variant="secondary" onPress={() => {
      if (router.canGoBack()) router.back();
      else router.replace('/help');
    }} />
  </Screen>;
}

const styles = StyleSheet.create({
  step: { color: theme.colors.ink, fontSize: 16, lineHeight: 24 },
  destination: {
    minHeight: 48, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.md,
    backgroundColor: theme.colors.green, borderWidth: 1.5, borderColor: theme.colors.green, borderRadius: 12,
  },
  destinationLabel: { color: theme.colors.surface, fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
