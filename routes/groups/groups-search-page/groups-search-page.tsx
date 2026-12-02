import { useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { ActivityIndicator, useTheme } from 'react-native-paper';
import { MAX_MOBILE_WIDTH } from '@const/const';
import { useAppSelector } from '@R/typed-hooks';
import EmptyState from '@S/empty-state/empty-state';
import useDebounce from '@U/hooks/use-debounce';
import { GROUPS_COPY } from '../const';
import GroupsFilterControls from '../groups-page/groups-filter-controls/groups-filter-controls';
import GroupsList from '../groups-page/groups-list/groups-list';
import type { GroupsFilterState } from '../groups-page/types';

export default function GroupsSearchPage() {
  const { colors } = useTheme();
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = GROUPS_COPY[language];
  const [filters, setFilters] = useState<GroupsFilterState>({ scope: 'all', search: '', sport: null });
  const search = filters.search.trim();
  const debouncedSearch = useDebounce(search, 500);
  const query = useMemo(
    () => ({ scope: 'all' as const, search: debouncedSearch || undefined, sport: filters.sport ?? undefined }),
    [debouncedSearch, filters.sport],
  );
  const isSearchPending = search !== debouncedSearch;
  const hasFilters = Boolean(debouncedSearch || filters.sport);

  return (
    <View
      style={[styles.container, Platform.OS === 'web' && styles.webContainer, { backgroundColor: colors.background }]}>
      <GroupsFilterControls filters={filters} onChange={setFilters} />
      {isSearchPending ? (
        <ActivityIndicator style={styles.loader} testID="groups-search-loading" />
      ) : hasFilters ? (
        <GroupsList filters={query} />
      ) : (
        <View style={styles.prompt} testID="groups-search-prompt">
          <EmptyState icon="account-search-outline" title={copy.searchPromptTitle} message={copy.searchPromptMessage} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  webContainer: { alignSelf: 'center', maxWidth: MAX_MOBILE_WIDTH, width: '100%' },
  loader: { flex: 1 },
  prompt: { alignSelf: 'center', flex: 1, justifyContent: 'center', maxWidth: MAX_MOBILE_WIDTH, width: '100%' },
});
