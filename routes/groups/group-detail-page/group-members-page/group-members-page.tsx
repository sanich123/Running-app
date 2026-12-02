import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, useTheme } from 'react-native-paper';
import EmptyState from '@S/empty-state/empty-state';
import ErrorComponent from '@S/error-component/error-component';
import GroupMembersList from '../group-detail-tab-content/group-members-list/group-members-list';
import useGroupDetailPage from '../use-group-detail-page';

export default function GroupMembersPage() {
  const { colors } = useTheme();
  const { copy, error, group, isActiveMember, isError, isLoading, refetch } = useGroupDetailPage();
  const canSeeMembers = Boolean(group && (group.privacy === 'open' || isActiveMember));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {isLoading ? (
        <ActivityIndicator style={styles.loader} />
      ) : isError ? (
        <ErrorComponent error={error ?? new Error(copy.loadError)} refetch={refetch} />
      ) : group && canSeeMembers ? (
        <GroupMembersList group={group} />
      ) : (
        <EmptyState icon="lock-outline" title={copy.groupContentMembersOnly} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 12, paddingVertical: 12 },
  loader: { flex: 1 },
});
