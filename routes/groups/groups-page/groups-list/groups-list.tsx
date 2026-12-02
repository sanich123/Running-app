import { useState } from 'react';
import { FlatList, Platform, StyleSheet, View } from 'react-native';
import { ActivityIndicator } from 'react-native-paper';
import { MAX_MOBILE_WIDTH } from '@const/const';
import EmptyState from '@S/empty-state/empty-state';
import ErrorComponent from '@S/error-component/error-component';
import GroupCard from '../group-card/group-card';
import useGroupsList from './use-groups-list';
import type { GroupsQuery } from '@R/services/groups/types';

export default function GroupsList({ filters }: { filters: GroupsQuery }) {
  const { copy, error, hasFilter, isError, isLoading, refetch, visibleGroups } = useGroupsList(filters);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { loadError, noResults, emptyTitle, emptyMessage } = copy;

  const refresh = () => {
    setIsRefreshing(true);
    const finishRefresh = () => setIsRefreshing(false);
    void refetch().then(finishRefresh, finishRefresh);
  };

  return isLoading ? (
    <ActivityIndicator style={styles.loader} />
  ) : isError ? (
    <ErrorComponent error={error ?? new Error(loadError)} refetch={refetch} />
  ) : !visibleGroups.length ? (
    <View style={styles.feedback}>
      <EmptyState
        icon="account-group-outline"
        title={hasFilter ? noResults : emptyTitle}
        message={hasFilter ? undefined : emptyMessage}
      />
    </View>
  ) : (
    <FlatList
      data={visibleGroups}
      keyExtractor={({ id }) => id}
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      refreshing={isRefreshing}
      onRefresh={refresh}
      renderItem={({ item: group }) => <GroupCard group={group} />}
    />
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  feedback: { alignSelf: 'center', flex: 1, justifyContent: 'center', maxWidth: MAX_MOBILE_WIDTH, width: '100%' },
  list: {
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 20,
    alignSelf: Platform.OS === 'web' ? 'center' : 'stretch',
    maxWidth: Platform.OS === 'web' ? MAX_MOBILE_WIDTH : undefined,
    width: '100%',
  },
});
