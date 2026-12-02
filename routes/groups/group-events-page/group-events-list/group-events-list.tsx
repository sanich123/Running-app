import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Icon, Surface, Text, useTheme } from 'react-native-paper';
import { useGetGroupEventsQuery } from '@R/services/groups/groups';
import EmptyState from '@S/empty-state/empty-state';
import { getIconNameByTypeOfSport } from '@U/icon-utils';
import { GROUP_SPORT_LABELS } from '../../const';
import type { GroupEventsListProps } from './types';

export default function GroupEventsList({
  groupId,
  period,
  canSeeEvents,
  copy,
  locale,
  events,
  isLoading: isLoadingProvidedEvents,
}: GroupEventsListProps) {
  const router = useRouter();
  const { eventsPrivate, eventSport, distanceUnit, noUpcomingEvents, noPastEvents } = copy;
  const { colors } = useTheme();
  const { data: queriedEvents = [], isLoading: isLoadingQuery } = useGetGroupEventsQuery(
    { groupId, period },
    { skip: !canSeeEvents || events !== undefined },
  );
  const visibleEvents = events ?? queriedEvents;
  const isLoading = events === undefined ? isLoadingQuery : Boolean(isLoadingProvidedEvents);

  return isLoading ? (
    <ActivityIndicator />
  ) : !canSeeEvents ? (
    <View style={styles.empty}>
      <EmptyState icon="lock-outline" title={eventsPrivate} />
    </View>
  ) : visibleEvents.length ? (
    visibleEvents.map(({ id, title, startsAt, sport, distanceKm, locationName }) => {
      const eventDate = new Date(startsAt);
      const month = eventDate.toLocaleDateString(locale, { month: 'short' }).replaceAll('.', '').toUpperCase();
      const day = eventDate.toLocaleDateString(locale, { day: 'numeric' });
      const weekday = eventDate.toLocaleDateString(locale, { weekday: 'short' });
      const sportLabel = sport ? GROUP_SPORT_LABELS[sport][locale === 'ru-RU' ? 'ru' : 'en'] : eventSport;
      const distanceLabel =
        typeof distanceKm === 'number' ? `${distanceKm.toLocaleString(locale)} ${distanceUnit}` : null;

      return (
        <Pressable
          key={id}
          accessibilityRole="button"
          testID={`group-event-card-${id}`}
          onPress={() => router.push(`/groups/${groupId}/event/${id}` as never)}
          style={({ pressed }) => ({ opacity: pressed ? 0.78 : 1 })}>
          <Surface style={[styles.event, { backgroundColor: colors.surface }]} elevation={1}>
            <View style={[styles.dateTile, { backgroundColor: colors.primaryContainer }]}>
              <Text variant="labelSmall" style={[styles.month, { color: colors.primary }]}>
                {month}
              </Text>
              <Text variant="titleMedium" style={[styles.day, { color: colors.primary }]}>
                {day}
              </Text>
            </View>
            <View style={styles.details}>
              <View style={styles.titleRow}>
                <Icon
                  source={sport ? getIconNameByTypeOfSport(sport) : 'calendar-month-outline'}
                  size={18}
                  color={colors.primary}
                />
                <Text variant="titleMedium" numberOfLines={1} style={styles.eventTitle}>
                  {title}
                </Text>
              </View>
              <Text variant="bodySmall" numberOfLines={1} style={{ color: colors.onSurfaceVariant }}>
                {weekday}
                {locationName ? ` · ${locationName}` : ''}
              </Text>
              {distanceLabel ? (
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {sportLabel} · {distanceLabel}
                </Text>
              ) : sport ? null : (
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {sportLabel}
                </Text>
              )}
            </View>
          </Surface>
        </Pressable>
      );
    })
  ) : (
    <View style={styles.empty}>
      <EmptyState icon="calendar-star" title={period === 'upcoming' ? noUpcomingEvents : noPastEvents} />
    </View>
  );
}

const styles = StyleSheet.create({
  event: { alignItems: 'center', borderRadius: 18, flexDirection: 'row', gap: 12, padding: 12 },
  dateTile: { alignItems: 'center', borderRadius: 14, justifyContent: 'center', minHeight: 64, width: 64 },
  month: { fontWeight: '700', textTransform: 'uppercase' },
  day: { fontWeight: '800', lineHeight: 24 },
  details: { flex: 1, gap: 3, minWidth: 0 },
  titleRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  eventTitle: { flex: 1, fontWeight: '700', minWidth: 0 },
  empty: { flex: 1, justifyContent: 'center', minHeight: 240 },
});
