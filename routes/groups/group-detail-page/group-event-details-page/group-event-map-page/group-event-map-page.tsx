import { Camera, MapView, MarkerView } from '@rnmapbox/maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Icon, Text, useTheme } from 'react-native-paper';
import { LANGUAGES } from '@const/enums';
import { useGetGroupEventQuery } from '@R/services/groups/groups';
import { useAppSelector } from '@R/typed-hooks';
import { ACTIVITY_ROUTE_REPLAY_MAP_STYLES } from '@S/activity-route-replay/const';
import EmptyState from '@S/empty-state/empty-state';
import ErrorComponent from '@S/error-component/error-component';
import { GROUPS_COPY } from '../../../const';

export default function GroupEventMapPage() {
  const { colors } = useTheme();
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = GROUPS_COPY[language];
  const { groupId: rawGroupId, eventId: rawEventId } = useLocalSearchParams<{
    groupId?: string | string[];
    eventId?: string | string[];
  }>();
  const groupId = Array.isArray(rawGroupId) ? rawGroupId[0] : rawGroupId;
  const eventId = Array.isArray(rawEventId) ? rawEventId[0] : rawEventId;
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

  if (isLoading) return <ActivityIndicator size="large" testID="group-event-map-loading" style={styles.centered} />;
  if (isError) return <ErrorComponent error={error ?? new Error(copy.loadError)} refetch={refetch} />;
  if (
    !event ||
    typeof event.latitude !== 'number' ||
    !Number.isFinite(event.latitude) ||
    typeof event.longitude !== 'number' ||
    !Number.isFinite(event.longitude)
  ) {
    return (
      <View style={styles.centered}>
        <EmptyState icon="map-marker-off-outline" title={copy.eventMapUnavailable} />
      </View>
    );
  }

  const coordinate: [number, number] = [event.longitude, event.latitude];
  const locale = language === LANGUAGES.russian ? 'ru-RU' : 'en-US';

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.page} testID="group-event-map-screen">
      <MapView
        testID="group-event-map-full-map"
        style={StyleSheet.absoluteFill}
        styleURL={ACTIVITY_ROUTE_REPLAY_MAP_STYLES.map}
        scaleBarEnabled={false}>
        <Camera defaultSettings={{ centerCoordinate: coordinate, zoomLevel: 16 }} />
        <MarkerView testID="group-event-map-marker" coordinate={coordinate} anchor={{ x: 0.5, y: 1 }} allowOverlap>
          <Icon source="map-marker" size={40} color={colors.primary} />
        </MarkerView>
      </MapView>
      {event.locationName ? (
        <View style={[styles.locationLabel, { backgroundColor: colors.surface }]} pointerEvents="none">
          <Text variant="bodyMedium" numberOfLines={2} style={{ color: colors.onSurface }}>
            {event.locationName}
          </Text>
          <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
            {new Date(event.startsAt).toLocaleDateString(locale)}
          </Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  centered: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  locationLabel: {
    borderRadius: 14,
    elevation: 3,
    gap: 2,
    left: 12,
    maxWidth: '80%',
    padding: 12,
    position: 'absolute',
    top: 12,
  },
});
