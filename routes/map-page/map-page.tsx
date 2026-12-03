import { useState } from 'react';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Button, Text, useTheme } from 'react-native-paper';
import { LANGUAGES } from '@const/enums';
import {
  useGetActivityByActivityIdQuery,
  useGetLocationsByActivityIdQuery,
  useNormalizeActivityRouteMutation,
  useRestoreOriginalActivityRouteMutation,
} from '@R/services/activity/activity';
import { useGetUserProfileByUserIdQuery } from '@R/services/profile/profile';
import { useAppSelector } from '@R/typed-hooks';
import { ACTIVITY_RECORD_CATEGORIES } from '@Routes/records/activity-records-page/const';
import ActivityRouteReplay from '@S/activity-route-replay/activity-route-replay';
import DisplayActivityMap from '@S/display-activity-map/display-activity-map';
import ErrorComponent from '@S/error-component/error-component';
import { errorToast } from '@S/error-toast/error-toast';
import { MAP_PAGE_COPY } from './const';
import { formatRecordDuration, formatRecordTime } from './utils';
import type { MapPageProps, MapPageSearchParams } from './types';

export default function MapPage({ onVideoExportStateChange }: MapPageProps) {
  const { colors } = useTheme();
  const { top: safeAreaTopInset, bottom: safeAreaBottomInset } = useSafeAreaInsets();
  const { id, replay, userId: profileId, recordCategory } = useLocalSearchParams<MapPageSearchParams>();
  const activityId = id ?? '';
  const selectedRecordCategory = ACTIVITY_RECORD_CATEGORIES.find((item) => item === recordCategory);
  const isReplay = replay === '1';
  const { userId: currentUserId } = useAppSelector(({ auth }) => auth);
  const { language } = useAppSelector(({ settings }) => settings);
  const [normalizationMessage, setNormalizationMessage] = useState<string | null>(null);
  const [normalizeRoute, { isLoading: isNormalizing }] = useNormalizeActivityRouteMutation();
  const [restoreRoute, { isLoading: isRestoring }] = useRestoreOriginalActivityRouteMutation();
  const {
    data: activityDetails,
    isLoading: isActivityDetailsLoading,
    isError: isActivityDetailsError,
    error: activityDetailsError,
    refetch: refetchActivityDetails,
  } = useGetActivityByActivityIdQuery(
    { activityId, viewerId: currentUserId ?? '' },
    {
      skip: !activityId || !currentUserId,
    },
  );
  const isOwnActivity = activityDetails?.userId === currentUserId;
  const isMapHiddenFromViewer = activityDetails?.hideMap === true && !isOwnActivity;
  const replayProfileId = profileId ?? currentUserId ?? '';
  const { data: replayProfile } = useGetUserProfileByUserIdQuery(replayProfileId, {
    skip: !isReplay || !replayProfileId,
  });
  const {
    isLoading,
    isSuccess,
    isError,
    data: activity,
    error,
    refetch,
  } = useGetLocationsByActivityIdQuery(
    { activityId, replay: isReplay, recordCategory: selectedRecordCategory },
    { skip: !activityId || !currentUserId || !activityDetails || isMapHiddenFromViewer },
  );
  const copy = MAP_PAGE_COPY[language === LANGUAGES.russian ? LANGUAGES.russian : LANGUAGES.english];
  const recordSegment = activity?.recordSegment;
  const gpsAnomalies = activity?.gpsAnomalies ?? [];

  return (
    <SafeAreaView
      edges={['left', 'right']}
      style={[
        { flex: 1, backgroundColor: colors.background },
        (isLoading || isActivityDetailsLoading || error || isActivityDetailsError) && styles.isInCenter,
      ]}>
      {isActivityDetailsLoading || isLoading ? (
        <ActivityIndicator size="large" testID="map-page-loading" />
      ) : isActivityDetailsError ? (
        <ErrorComponent error={activityDetailsError} refetch={refetchActivityDetails} />
      ) : isMapHiddenFromViewer ? (
        <Text style={[styles.hiddenMap, { color: colors.onSurfaceVariant }]}>{copy.hiddenMap}</Text>
      ) : isSuccess && activityDetails ? (
        isReplay ? (
          <ActivityRouteReplay
            locations={activity?.locations ?? []}
            profile={replayProfile ?? undefined}
            sport={activityDetails.sport}
            workoutDate={activityDetails.date}
            workoutDuration={activityDetails.duration}
            onVideoExportStateChange={onVideoExportStateChange}
          />
        ) : (
          <View style={styles.mapContainer}>
            <DisplayActivityMap
              locations={activity?.locations ?? []}
              kilometresSplit={activity?.kilometresSplit ?? []}
              gpsAnomalies={gpsAnomalies}
              recordSegment={recordSegment}
            />
            {recordSegment ? (
              <View style={[styles.routeNotice, { top: safeAreaTopInset + 12, backgroundColor: colors.surface }]}>
                <Text variant="labelLarge" style={{ color: colors.primary }}>
                  {copy.recordSegment} · {formatRecordDuration(recordSegment.durationMilliseconds)}
                </Text>
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {formatRecordTime(recordSegment.startAt, activityDetails.timeZone, language)} –{' '}
                  {formatRecordTime(recordSegment.endAt, activityDetails.timeZone, language)}
                </Text>
              </View>
            ) : null}
            {gpsAnomalies.length ? (
              <View
                style={[
                  styles.anomalyNotice,
                  { top: safeAreaTopInset + (recordSegment ? 84 : 12), backgroundColor: colors.surface },
                ]}>
                <Text variant="labelLarge" style={{ color: colors.error }}>
                  {copy.gpsAnomalies.replace('{count}', String(gpsAnomalies.length))}
                </Text>
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {copy.gpsAnomalyHint}
                </Text>
              </View>
            ) : null}
            {isOwnActivity && !isReplay ? (
              <View style={[styles.routeActions, { bottom: safeAreaBottomInset + 100 }]}>
                {activityDetails.routeIsNormalized ? (
                  <Button
                    mode="contained-tonal"
                    icon="undo"
                    loading={isRestoring}
                    disabled={isRestoring || isNormalizing}
                    onPress={async () => {
                      try {
                        await restoreRoute({ activityId }).unwrap();
                        setNormalizationMessage(copy.restored);
                      } catch (error) {
                        errorToast('', error);
                      }
                    }}
                    testID="restore-original-route-button">
                    {copy.restoreRoute}
                  </Button>
                ) : gpsAnomalies.some(({ reason }) => reason === 'speed') ? (
                  <Button
                    mode="contained-tonal"
                    icon="broom"
                    loading={isNormalizing}
                    disabled={isNormalizing || isRestoring}
                    onPress={async () => {
                      try {
                        const result = await normalizeRoute({ activityId }).unwrap();
                        setNormalizationMessage(
                          result.normalized
                            ? copy.normalized
                            : result.reason === 'too-many-points'
                              ? copy.tooManyPoints
                              : result.reason === 'route-too-short'
                                ? copy.routeTooShort
                                : copy.noJumpsToNormalize,
                        );
                      } catch (error) {
                        errorToast('', error);
                      }
                    }}
                    testID="normalize-route-button">
                    {copy.normalizeRoute}
                  </Button>
                ) : null}
                {normalizationMessage ? (
                  <Text variant="bodySmall" style={[styles.normalizationMessage, { color: colors.onSurface }]}>
                    {normalizationMessage}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        )
      ) : isError ? (
        <ErrorComponent error={error} refetch={refetch} />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  mapContainer: { flex: 1 },
  routeNotice: {
    borderRadius: 12,
    left: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    position: 'absolute',
    right: 12,
  },
  anomalyNotice: {
    borderRadius: 12,
    left: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    position: 'absolute',
    right: 12,
  },
  routeActions: { alignItems: 'flex-start', gap: 8, left: 12, position: 'absolute' },
  normalizationMessage: { borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.9)', padding: 8 },
  isInCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenMap: { paddingHorizontal: 24, textAlign: 'center' },
});
