import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../components/Typography';
import { theme } from '../../theme';
import type { PresetTopic } from '../../types';
import { questionRules } from './AdviceProvider';
import { Chip } from './ui';

const PRESETS: readonly PresetTopic[] = ['First job', 'Interviews', 'Work life'];

export type TopicSelection = PresetTopic | { custom: string } | null;

export function selectTopic(label: string): TopicSelection {
  return PRESETS.find(preset => preset === label) ?? { custom: label };
}

export function getTopicLabel(selection: TopicSelection): string {
  return typeof selection === 'string' ? selection : selection?.custom.trim() ?? '';
}

export function TopicPicker({ value, onChange, disabled = false }: {
  value: TopicSelection;
  onChange: (value: TopicSelection) => void;
  disabled?: boolean;
}) {
  const custom = value !== null && typeof value !== 'string' ? value.custom : null;

  return <View style={styles.group}>
    <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Topic">
      {PRESETS.map(preset => <Chip key={preset} label={preset} selected={value === preset}
        onPress={() => onChange(preset)} disabled={disabled} />)}
      <Chip label="Custom topic" selected={custom !== null} disabled={disabled}
        onPress={() => { if (custom === null) onChange({ custom: '' }); }} />
    </View>
    {custom !== null ? <View style={styles.group}>
      <Text style={styles.label}>Enter your topic</Text>
      <TextInput style={styles.input} accessibilityLabel="Enter your topic" value={custom}
        onChangeText={text => onChange({ custom: text })} editable={!disabled}
        maxLength={questionRules.topicMax} placeholder="e.g. Salary negotiation"
        placeholderTextColor={theme.colors.muted} />
    </View> : null}
  </View>;
}

const { colors, spacing } = theme;
const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  label: { fontSize: 14, fontWeight: '600', color: colors.green },
  input: { minHeight: 52, paddingHorizontal: spacing.md, paddingVertical: 12, borderRadius: 12,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, fontSize: 16, color: colors.ink },
});
