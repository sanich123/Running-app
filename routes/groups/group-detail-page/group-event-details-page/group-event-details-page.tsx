import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Icon, SegmentedButtons, Surface, Text, useTheme } from 'react-native-paper';
import { LANGUAGES } from '@const/enums';
import { useGetGroupEventQuery, useUpdateGroupEventAttendanceMutation } from '@R/services/groups/groups';
import { useAppSelector } from '@R/typed-hooks';
import EmptyState from '@S/empty-state/empty-state';
import ErrorComponent from '@S/error-component/error-component';
import { errorToast } from '@S/error-toast/error-toast';
import { getIconNameByTypeOfSport } from '@U/icon-utils';
import { GROUPS_COPY, GROUP_SPORT_LABELS } from '../../const';
import GroupEventAttendancePreview from './group-event-attendance-preview/group-event-attendance-preview';
import GroupEventMapPreview from './group-event-map-preview/group-event-map-preview';
import type { GroupEventAttendanceStatus } from '@R/services/groups/types';

export default function GroupEventDetailsPage() {
  const { colors } = useTheme();
  const { bottom: safeAreaBottomInset } = useSafeAreaInsets();
  const router = useRouter();
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = GROUPS_COPY[language];
  const { groupId: rawGroupId, eventId: rawEventId } = useLocalSearchParams<{
    groupId: string;
    eventId: string;
  }>();
  const groupId = Array.isArray(rawGroupId) ? rawGroupId[0] : rawGroupId;
  const eventId = Array.isArray(rawEventId) ? rawEventId[0] : rawEventId;
  const {
    data: event,
    error,
    isError,
    isFetching,
    isLoading,
    refetch,
  } = useGetGroupEventQuery(
    { groupId: groupId ?? '', eventId: eventId ?? '' },
    { skip: !groupId || !eventId, refetchOnMountOrArgChange: true },
  );
  const [updateAttendance, { isLoading: isSavingAttendance }] = useUpdateGroupEventAttendanceMutation();
  const locale = language === LANGUAGES.russian ? 'ru-RU' : 'en-US';

  if (isLoading) return <ActivityIndicator style={styles.loader} />;
  if (isError) return <ErrorComponent error={error ?? new Error(copy.loadError)} refetch={refetch} />;
  if (!event) {
    return (
      <View style={styles.emptyState}>
        <EmptyState icon="calendar-remove" title={copy.loadError} />
      </View>
    );
  }

  const eventDate = new Date(event.startsAt);
  const dateLabel = eventDate.toLocaleString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
  const sportLabel = event.sport ? GROUP_SPORT_LABELS[event.sport][language === LANGUAGES.russian ? 'ru' : 'en'] : null;
  const responseOptions: { value: GroupEventAttendanceStatus; label: string }[] = [
    { value: 'going', label: copy.eventGoing },
    { value: 'maybe', label: copy.eventMaybe },
    { value: 'not_going', label: copy.eventNotGoing },
  ];
  return (
    <ScrollView
      style={[styles.page, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingBottom: safeAreaBottomInset + 88 }]}
      refreshControl={<RefreshControl refreshing={isFetching && !isLoading} onRefresh={() => void refetch()} />}>
      <Surface style={[styles.eventCard, { backgroundColor: colors.surface }]} elevation={1}>
        <View style={styles.titleRow}>
          {event.sport ? (
            <Icon source={getIconNameByTypeOfSport(event.sport)} size={22} color={colors.primary} />
          ) : null}
          <Text variant="headlineSmall" style={styles.title}>
            {event.title}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Icon source="calendar-month-outline" size={19} color={colors.primary} />
          <Text variant="bodyLarge" style={styles.metaText}>
            {dateLabel}
          </Text>
        </View>
        {event.locationName ? (
          <View style={styles.metaRow}>
            <Icon source="map-marker-outline" size={19} color={colors.primary} />
            <Text variant="bodyLarge" style={styles.metaText}>
              {event.locationName}
            </Text>
          </View>
        ) : null}
        {typeof event.latitude === 'number' &&
        Number.isFinite(event.latitude) &&
        typeof event.longitude === 'number' &&
        Number.isFinite(event.longitude) ? (
          <GroupEventMapPreview
            coordinate={[event.longitude, event.latitude]}
            locationName={event.locationName ?? copy.eventLocation}
            onPress={() => {
              if (groupId && eventId) router.push(`/groups/${groupId}/event/${eventId}/map` as never);
            }}
          />
        ) : null}
        {sportLabel || event.distanceKm ? (
          <View style={styles.metaRow}>
            <Icon source="run" size={19} color={colors.primary} />
            <Text variant="bodyLarge" style={styles.metaText}>
              {[sportLabel, event.distanceKm ? `${event.distanceKm.toLocaleString(locale)} ${copy.distanceUnit}` : null]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        ) : null}
      </Surface>

      <Surface style={[styles.sectionCard, { backgroundColor: colors.surface }]} elevation={1}>
        <Text variant="titleLarge" style={styles.sectionTitle}>
          {copy.eventDescriptionTitle}
        </Text>
        <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>
          {event.description?.trim() || copy.eventDescriptionEmpty}
        </Text>
      </Surface>

      {event.canRespond ? (
        <Surface style={[styles.sectionCard, { backgroundColor: colors.surface }]} elevation={1}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            {copy.eventAttendancePrompt}
          </Text>
          <SegmentedButtons
            value={event.currentUserStatus ?? ''}
            onValueChange={(status) => {
              if (!responseOptions.some((option) => option.value === status) || !groupId || !eventId) return;
              void updateAttendance({ groupId, eventId, status: status as GroupEventAttendanceStatus })
                .unwrap()
                .catch((updateError: unknown) => errorToast(copy.eventResponseError, updateError));
            }}
            buttons={responseOptions.map(({ value, label }) => ({
              value,
              label,
              disabled: isSavingAttendance,
              showSelectedCheck: false,
              accessibilityLabel: label,
            }))}
          />
        </Surface>
      ) : null}

      <Surface style={[styles.sectionCard, { backgroundColor: colors.surface }]} elevation={1}>
        <Text variant="titleLarge" style={styles.sectionTitle}>
          {copy.eventAttendance}
        </Text>
        <GroupEventAttendancePreview
          event={event}
          copy={copy}
          onPress={(status) => {
            if (groupId && eventId) {
              router.push(`/groups/${groupId}/event/${eventId}/attendees?status=${status}` as never);
            }
          }}
        />
        {event.attendees.length === 0 ? (
          <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
            {copy.eventNoAttendees}
          </Text>
        ) : null}
      </Surface>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  emptyState: { flex: 1, justifyContent: 'center' },
  page: { flex: 1 },
  content: { gap: 14, padding: 12 },
  eventCard: { borderRadius: 18, gap: 12, padding: 18 },
  titleRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  title: { flex: 1, fontWeight: '700' },
  metaRow: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  metaText: { flex: 1 },
  sectionCard: { borderRadius: 18, gap: 12, padding: 18 },
  sectionTitle: { fontWeight: '700' },
});
