import { Text, TextInput } from '../../components/Typography';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';

import { Screen } from '../../components/Screen';
import { AppButton } from '../../components/AppButton';
import { usePeople } from '../people/PeopleProvider';
import { theme } from '../../theme';

const expertiseAliases: Record<string, string> = {
  'code review': 'Code reviews', 'code reviews': 'Code reviews', 'reviewing code': 'Code reviews',
  'tester': 'Software testing', 'testing skills': 'Software testing', 'software testing': 'Software testing',
};
const expertiseName = (value: string) => expertiseAliases[value.trim().toLowerCase()] ?? value.trim();
const expertiseKey = (value: string) => expertiseName(value).toLowerCase();

export default function PeopleScreen() {
  const { people: guides, loadError, ready, reload } = usePeople();
  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  const [searchText, setSearchText] = useState('');
  const [selectedExpertise, setSelectedExpertise] = useState('All');

  const [showFilters, setShowFilters] = useState(false);
  const expertiseOptions = useMemo(() => [...new Map(guides.flatMap(guide =>
    guide.expertise.map(skill => [expertiseKey(skill), expertiseName(skill)] as const))).entries()]
    .sort((a, b) => a[1].localeCompare(b[1])), [guides]);

  const filteredGuides = useMemo(() => {
    const query = searchText.trim().toLowerCase();

    return guides.filter((guide) => {
      const matchesSearch =
        guide.name.toLowerCase().includes(query) ||
        guide.role.toLowerCase().includes(query) ||
        guide.expertise.some((skill) =>
          (skill.toLowerCase().includes(query) || expertiseKey(skill).includes(query)),
        );

      const matchesExpertise =
        selectedExpertise === 'All' ||
        guide.expertise.some(skill => expertiseKey(skill) === selectedExpertise);

      return matchesSearch && matchesExpertise;
    });
  }, [searchText, selectedExpertise, guides]);

  return (
    <Screen
      title="Find your people"
      subtitle="Connect with graduates who can help you navigate your first job."
    >
      <AppButton variant="secondary" label="Your Circle" onPress={() => router.push('/network/contacts')} />
      {!ready && !loadError ? <Text>Loading community profiles…</Text> : null}
      {loadError ? <Text accessibilityRole="alert">{loadError}</Text> : null}
      {loadError ? <AppButton variant="secondary" label="Retry loading profiles" onPress={reload} /> : null}
      <TextInput
        style={styles.searchInput}
        placeholder="Search name, role, or skill..."
        value={searchText}
        onChangeText={setSearchText}
        autoCapitalize="none"
        accessibilityLabel="Search graduates"
      />

      <AppButton variant="secondary"
        label={showFilters ? 'Hide expertise filters' : selectedExpertise === 'All' ? 'Filter by expertise' : `Expertise: ${expertiseOptions.find(([key]) => key === selectedExpertise)?.[1] ?? selectedExpertise}`}
        onPress={() => setShowFilters(!showFilters)} />

      {showFilters ? <View style={styles.filterContainer} accessibilityRole="radiogroup" accessibilityLabel="Filter by expertise">
        {[['All', 'All'], ...expertiseOptions].map(([key, expertise]) => {
          const isSelected = selectedExpertise === key;

          return (
            <Pressable
              key={key}
              accessibilityRole="radio"
              aria-checked={isSelected}
              accessibilityState={{ checked: isSelected }}
              onPress={() => setSelectedExpertise(key)}
              style={[
                styles.filterOption,
                isSelected && styles.selectedFilter,
              ]}
            >
              <Text style={[styles.filterText, isSelected && styles.selectedFilterText]}>{expertise}</Text>
            </Pressable>
          );
        })}
      </View> : null}

      <Text style={styles.resultCount}>
        {filteredGuides.length}{' '}
        {filteredGuides.length === 1 ? 'person' : 'people'} found
      </Text>

      {filteredGuides.map((guide) => (
        <View key={guide.id} style={styles.personCard}>
          <Text style={styles.personName}>{guide.name}</Text>

          <Text style={styles.personRole}>{guide.role}{guide.listed === undefined ? ' · Demo graduate' : ''}</Text>

          <Text style={styles.expertise}>
            {[...new Set(guide.expertise.map(expertiseName))].join(' · ')}
          </Text>

          <AppButton
            label="View profile"
            onPress={() =>
              router.push({
                pathname: '/people/[id]',
                params: { id: guide.id },
              })
            }
          />
        </View>
      ))}

      {filteredGuides.length === 0 && (
        <Text style={styles.emptyMessage}>
          No people found. Try another search or filter.
        </Text>
      )}

    </Screen>
  );
}

const styles = StyleSheet.create({
  searchInput: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
  },
  filterContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterOption: {
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden',
  },
  filterText: { color: theme.colors.ink, fontSize: 14 },
  selectedFilterText: { color: theme.colors.surface },
  selectedFilter: {
    backgroundColor: theme.colors.green,
  },
  resultCount: {
    color: theme.colors.muted,
    fontSize: 14,
  },
  personCard: {
    padding: 16,
    gap: 10,
    borderRadius: 16,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  personName: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.ink,
  },
  personRole: {
    fontSize: 16,
    color: theme.colors.muted,
  },
  expertise: {
    fontSize: 14,
    color: theme.colors.ink,
  },
  emptyMessage: {
    color: theme.colors.muted,
    fontSize: 15,
  },
});
