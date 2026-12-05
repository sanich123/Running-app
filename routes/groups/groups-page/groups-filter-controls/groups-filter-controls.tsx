import { StyleSheet, View } from 'react-native';
import { IconButton, Searchbar, useTheme } from 'react-native-paper';
import { useAppSelector } from '@R/typed-hooks';
import { GROUPS_COPY, getGroupSportLabels } from '../../const';
import GroupsSportFilter from './groups-sport-filter/groups-sport-filter';
import type { GroupsFilterControlsProps } from './types';

export default function GroupsFilterControls({ filters, onChange }: GroupsFilterControlsProps) {
  const { colors } = useTheme();
  const { language } = useAppSelector(({ settings }) => settings);
  const { allActivities, search: searchCopy, closeSearch } = GROUPS_COPY[language];
  const { search, sport } = filters;

  return (
    <View style={styles.controls}>
      <View style={styles.filterRow} testID="groups-filter-row">
        <GroupsSportFilter
          allActivities={allActivities}
          sport={sport}
          sportLabels={getGroupSportLabels(language)}
          onChange={(sport) => onChange({ ...filters, sport })}
        />
        <Searchbar
          iconColor={colors.primary}
          mode="bar"
          placeholder={searchCopy}
          searchAccessibilityLabel={searchCopy}
          accessibilityLabel={searchCopy}
          value={search}
          onChangeText={(search) => onChange({ ...filters, search })}
          right={() => (
            <IconButton
              icon="close"
              accessibilityLabel={closeSearch}
              onPress={() => onChange({ ...filters, search: '' })}
              style={styles.searchClear}
              testID="clear-groups-search"
            />
          )}
          style={[styles.filterSearch, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}
          inputStyle={styles.filterSearchInput}
          testID="search-groups"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  filterRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  filterSearch: {
    borderRadius: 24,
    borderWidth: 1,
    elevation: 0,
    flex: 1,
    height: 48,
    margin: 0,
    minHeight: 48,
    overflow: 'hidden',
    width: '100%',
  },
  filterSearchInput: { fontSize: 14, lineHeight: 18, minHeight: 40, paddingVertical: 0 },
  searchClear: { height: 40, margin: 0, width: 40 },
});
