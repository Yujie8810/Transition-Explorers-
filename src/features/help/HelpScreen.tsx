import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppButton } from '../../components/AppButton';
import { Screen } from '../../components/Screen';
import { Text } from '../../components/Typography';
import { theme } from '../../theme';
import { helpGuides } from './helpGuides';

const sections = [
  {
    id: 'index', title: 'Explore',
    detail: 'Search questions and answers or filter by topic. Open a discussion and choose “Save this tip” on an answer you want to keep.',
  },
  {
    id: 'ask', title: 'Ask',
    detail: 'Choose a topic, write your question, and select how your name will appear. Use “Review question” to see how it will look before you publish.',
  },
  {
    id: 'people', title: 'People',
    detail: 'Search by name, role, or skill. Open a graduate’s profile to ask for guidance or add them to Your Circle.',
  },
  {
    id: 'inbox', title: 'Inbox & Your Circle',
    detail: 'Open Inbox to view received requests, track requests you sent, and respond to check-in invitations. Find Your Circle under People or Profile to manage contacts and schedule a check-in.',
  },
  {
    id: 'profile', title: 'Profile',
    detail: 'Update your profile, edit or delete your posted questions, and find the tips you kept under Saved advice.',
  },
] as const;

export default function HelpScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const [expanded, setExpanded] = useState<string | null>(section ?? 'index');

  return <Screen title="Help & getting started">
    <View style={styles.shortcuts}>
      {helpGuides.map(({ id, title }) => (
        <AppButton key={id} label={title} variant="secondary"
          onPress={() => router.push({ pathname: '/help/[topic]', params: { topic: id } })} />
      ))}
    </View>
    <View style={styles.sections}>
      <Text accessibilityRole="header" aria-level={2} style={styles.sectionsHeading}>Functions of the app</Text>
      {sections.map(({ id, title, detail }) => {
        const isExpanded = expanded === id;
        return <View key={id} style={styles.section}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: isExpanded }}
            accessibilityLabel={title}
            onPress={() => setExpanded(isExpanded ? null : id)}
            style={({ pressed }) => [styles.sectionButton, pressed && styles.pressed]}>
            <Text style={styles.sectionTitle}>{title}</Text>
            <Text aria-hidden style={styles.indicator}>{isExpanded ? '−' : '+'}</Text>
          </Pressable>
          {isExpanded ? <Text style={styles.detail}>{detail}</Text> : null}
        </View>;
      })}
    </View>
  </Screen>;
}

const styles = StyleSheet.create({
  shortcuts: { gap: theme.spacing.sm },
  sections: { gap: theme.spacing.sm },
  sectionsHeading: { color: theme.colors.ink, fontSize: 22, fontWeight: '700' },
  section: {
    backgroundColor: theme.colors.surface, borderWidth: 1,
    borderColor: theme.colors.border, borderRadius: 14,
  },
  sectionButton: {
    minHeight: 48, padding: theme.spacing.md, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm,
  },
  sectionTitle: { flex: 1, color: theme.colors.ink, fontSize: 17, fontWeight: '700' },
  indicator: { color: theme.colors.green, fontSize: 20 },
  detail: { color: theme.colors.ink, fontSize: 16, paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.md },
  pressed: { opacity: 0.6 },
});
