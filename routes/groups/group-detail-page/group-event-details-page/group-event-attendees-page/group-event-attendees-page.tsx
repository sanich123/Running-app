import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Text, useTheme } from 'react-native-paper';
import { useGetGroupEventQuery } from '@R/services/groups/groups';
import { useAppSelector } from '@R/typed-hooks';
import EmptyState from '@S/empty-state/empty-state';
import ErrorComponent from '@S/error-component/error-component';
import { GROUPS_COPY } from '../../../const';
import GroupEventAttendeesList from '../group-event-attendees-list/group-event-attendees-list';
import type { GroupEventAttendanceStatus } from '@R/services/groups/types';

export default function GroupEventAttendeesPage() {
  const { colors } = useTheme();
  const { bottom: safeAreaBottomInset } = useSafeAreaInsets();
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = GROUPS_COPY[language];
  const {
    groupId: rawGroupId,
    eventId: rawEventId,
    status: rawStatusParam,
  } = useLocalSearchParams<{
    groupId?: string | string[];
    eventId?: string | string[];
    status?: string | string[];
  }>();
  const groupId = Array.isArray(rawGroupId) ? rawGroupId[0] : rawGroupId;
  const eventId = Array.isArray(rawEventId) ? rawEventId[0] : rawEventId;
  const rawStatus = Array.isArray(rawStatusParam) ? rawStatusParam[0] : rawStatusParam;
  const status: GroupEventAttendanceStatus | undefined =
    rawStatus === 'going' || rawStatus === 'maybe' || rawStatus === 'not_going' ? rawStatus : undefined;
  const {
    data: event,
    error,
    isError,
    isLoading,
    refetch,
  } = useGetGroupEventQuery(
    { groupId: groupId ?? '', eventId: eventId ?? '' },
    { skip: !groupId || !eventId, refetchOnMountOrArgChange: true },
  );

  if (isLoading)
    return <ActivityIndicator size="large" testID="group-event-attendees-loading" style={styles.centered} />;
  if (isError) return <ErrorComponent error={error ?? new Error(copy.loadError)} refetch={refetch} />;
  if (!event) {
    return (
      <View style={styles.centered}>
        <EmptyState icon="account-group-outline" title={copy.loadError} />
      </View>
    );
  }
  const visibleAttendeeCount = status
    ? event.attendees.filter(({ status: attendeeStatus }) => attendeeStatus === status).length
    : event.attendees.length;

  return (
    <ScrollView
      style={[styles.page, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: safeAreaBottomInset + 88 }]}
      testID="group-event-attendees-page">
      <GroupEventAttendeesList event={event} copy={copy} status={status} />
      {visibleAttendeeCount === 0 ? (
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {copy.eventNoAttendees}
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  centered: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  content: { gap: 12, paddingHorizontal: 12, paddingTop: 4 },
});
