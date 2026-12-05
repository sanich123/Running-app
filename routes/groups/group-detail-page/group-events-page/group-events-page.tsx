import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, useTheme } from 'react-native-paper';
import EmptyState from '@S/empty-state/empty-state';
import ErrorComponent from '@S/error-component/error-component';
import GroupEventsTab from '../group-detail-tab-content/group-events-tab/group-events-tab';
import useGroupDetailPage from '../use-group-detail-page';

export default function GroupEventsPage() {
  const { colors } = useTheme();
  const { copy, error, group, isError, isLoading, refetch } = useGroupDetailPage();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {isLoading ? (
        <ActivityIndicator style={styles.loader} />
      ) : isError ? (
        <ErrorComponent error={error ?? new Error(copy.loadError)} refetch={refetch} />
      ) : group ? (
        <GroupEventsTab group={group} />
      ) : (
        <EmptyState icon="calendar-star" title={copy.loadError} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 12, paddingVertical: 12 },
  loader: { flex: 1 },
});
