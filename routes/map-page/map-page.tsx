import { useState } from 'react';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Button, IconButton, Text, useTheme } from 'react-native-paper';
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
import {
  DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_COLOR,
  DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_HIGHLIGHT_COLOR,
  DISPLAY_ACTIVITY_MAP_RECORD_SEGMENT_COLOR,
} from '@S/display-activity-map/const';
import DisplayActivityMap from '@S/display-activity-map/display-activity-map';
import ErrorComponent from '@S/error-component/error-component';
import { errorToast } from '@S/error-toast/error-toast';
import { MAP_PAGE_COPY, SHOW_ROUTE_NORMALIZATION_ACTION } from './const';
import { formatRecordDuration, formatRecordTime, getGpsAnomalyExplanation } from './utils';
import type { MapPageProps, MapPageSearchParams } from './types';

export default function MapPage({ onVideoExportStateChange }: MapPageProps) {
  const { colors } = useTheme();
  const { bottom: safeAreaBottomInset } = useSafeAreaInsets();
  const { id, replay, userId: profileId, recordCategory, raw } = useLocalSearchParams<MapPageSearchParams>();
  const activityId = id ?? '';
  const selectedRecordCategory = ACTIVITY_RECORD_CATEGORIES.find((item) => item === recordCategory);
  const isReplay = replay === '1';
  const loadRawRoute = raw === 'true';
  const { userId: currentUserId } = useAppSelector(({ auth }) => auth);
  const { language } = useAppSelector(({ settings }) => settings);
  const [normalizationMessage, setNormalizationMessage] = useState<string | null>(null);
  const [highlightRecordSegment, setHighlightRecordSegment] = useState(false);
  const [highlightGpsAnomalies, setHighlightGpsAnomalies] = useState(false);
  const [focusedGpsAnomalyIndex, setFocusedGpsAnomalyIndex] = useState(0);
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
    { activityId, replay: isReplay, raw: loadRawRoute, recordCategory: selectedRecordCategory },
    { skip: !activityId || !currentUserId || !activityDetails || isMapHiddenFromViewer },
  );
  const copy = MAP_PAGE_COPY[language === LANGUAGES.russian ? LANGUAGES.russian : LANGUAGES.english];
  const recordSegment = activity?.recordSegment;
  const gpsAnomalies = activity?.gpsAnomalies ?? [];
  const focusGpsAnomaly = (index: number) => {
    setHighlightRecordSegment(false);
    setFocusedGpsAnomalyIndex(index);
    setHighlightGpsAnomalies(true);
  };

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
              highlightRecordSegment={highlightRecordSegment}
              highlightGpsAnomalies={highlightGpsAnomalies}
              focusedGpsAnomalyIndex={focusedGpsAnomalyIndex}
            />
            {recordSegment || gpsAnomalies.length ? (
              <View style={[styles.noticeStack, { bottom: safeAreaBottomInset + 16 }]} pointerEvents="box-none">
                {recordSegment ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: highlightRecordSegment }}
                    accessibilityLabel={copy.recordSegment}
                    accessibilityHint={
                      highlightRecordSegment ? copy.recordSegmentHighlightedHint : copy.recordSegmentHint
                    }
                    testID="record-segment-highlight-toggle"
                    onPress={() => {
                      setHighlightRecordSegment((highlighted) => !highlighted);
                      if (!highlightRecordSegment) setHighlightGpsAnomalies(false);
                    }}
                    style={[
                      styles.routeNotice,
                      {
                        backgroundColor: highlightRecordSegment ? colors.secondaryContainer : colors.surface,
                        borderColor: highlightRecordSegment ? DISPLAY_ACTIVITY_MAP_RECORD_SEGMENT_COLOR : 'transparent',
                        borderWidth: highlightRecordSegment ? 2 : 0,
                      },
                    ]}>
                    <View style={styles.noticeTitle}>
                      <View
                        style={[
                          styles.legendSwatch,
                          {
                            backgroundColor: DISPLAY_ACTIVITY_MAP_RECORD_SEGMENT_COLOR,
                            height: highlightRecordSegment ? 8 : 4,
                          },
                        ]}
                      />
                      <Text variant="labelMedium" style={{ color: DISPLAY_ACTIVITY_MAP_RECORD_SEGMENT_COLOR }}>
                        {copy.recordSegment}
                      </Text>
                    </View>
                    <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                      {formatRecordDuration(recordSegment.durationMilliseconds)} ·{' '}
                      {formatRecordTime(recordSegment.startAt, activityDetails.timeZone, language)} –{' '}
                      {formatRecordTime(recordSegment.endAt, activityDetails.timeZone, language)}
                    </Text>
                  </Pressable>
                ) : null}
                {gpsAnomalies.length ? (
                  <View
                    style={[
                      styles.anomalyNotice,
                      {
                        backgroundColor: highlightGpsAnomalies ? colors.secondaryContainer : colors.surface,
                        borderColor: highlightGpsAnomalies
                          ? DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_HIGHLIGHT_COLOR
                          : 'transparent',
                        borderWidth: highlightGpsAnomalies ? 2 : 0,
                      },
                    ]}>
                    <View style={styles.anomalyNoticeRow}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected: highlightGpsAnomalies }}
                        accessibilityLabel={copy.gpsAnomalies.replace('{count}', String(gpsAnomalies.length))}
                        accessibilityHint={highlightGpsAnomalies ? copy.gpsAnomalyHighlightedHint : copy.gpsAnomalyHint}
                        testID="gps-anomalies-highlight-toggle"
                        onPress={() => {
                          if (highlightGpsAnomalies) {
                            setHighlightGpsAnomalies(false);
                          } else {
                            setHighlightRecordSegment(false);
                            setFocusedGpsAnomalyIndex(0);
                            setHighlightGpsAnomalies(true);
                          }
                        }}
                        style={styles.anomalyNoticeContent}>
                        <View style={styles.noticeTitle}>
                          <View
                            style={[
                              styles.legendSwatch,
                              { backgroundColor: DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_COLOR, height: 4 },
                            ]}
                          />
                          {highlightGpsAnomalies ? (
                            <View
                              style={[
                                styles.legendSwatch,
                                { backgroundColor: DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_HIGHLIGHT_COLOR, height: 6 },
                              ]}
                            />
                          ) : null}
                          <Text
                            variant="labelMedium"
                            style={{
                              color: highlightGpsAnomalies
                                ? DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_HIGHLIGHT_COLOR
                                : DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_COLOR,
                              flexShrink: 1,
                            }}>
                            {copy.gpsAnomalies.replace('{count}', String(gpsAnomalies.length))}
                          </Text>
                        </View>
                        <Text
                          variant="bodySmall"
                          numberOfLines={2}
                          testID="gps-anomaly-explanation"
                          style={{ color: colors.onSurfaceVariant }}>
                          {getGpsAnomalyExplanation(gpsAnomalies[focusedGpsAnomalyIndex] ?? gpsAnomalies[0]!, language)}
                        </Text>
                      </Pressable>
                      {gpsAnomalies.length > 1 ? (
                        <View style={styles.anomalyNavigation}>
                          <IconButton
                            icon="chevron-left"
                            accessibilityLabel={copy.previousGpsSegment}
                            testID="gps-anomaly-focus-previous"
                            onPress={() =>
                              focusGpsAnomaly((focusedGpsAnomalyIndex - 1 + gpsAnomalies.length) % gpsAnomalies.length)
                            }
                            size={18}
                            style={styles.anomalyNavigationButton}
                          />
                          <Text variant="labelSmall" testID="gps-anomaly-focus-count">
                            {focusedGpsAnomalyIndex + 1}/{gpsAnomalies.length}
                          </Text>
                          <IconButton
                            icon="chevron-right"
                            accessibilityLabel={copy.nextGpsSegment}
                            testID="gps-anomaly-focus-next"
                            onPress={() => focusGpsAnomaly((focusedGpsAnomalyIndex + 1) % gpsAnomalies.length)}
                            size={18}
                            style={styles.anomalyNavigationButton}
                          />
                        </View>
                      ) : null}
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}
            {isOwnActivity && !isReplay ? (
              <View style={[styles.routeActions, { bottom: safeAreaBottomInset + 216 }]}>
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
                ) : SHOW_ROUTE_NORMALIZATION_ACTION && gpsAnomalies.some(({ reason }) => reason === 'speed') ? (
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
                  <Text
                    variant="bodySmall"
                    style={[
                      styles.normalizationMessage,
                      { backgroundColor: colors.inverseSurface, color: colors.inverseOnSurface },
                    ]}>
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
  noticeStack: { gap: 6, left: 12, position: 'absolute', right: 12 },
  routeNotice: {
    borderRadius: 10,
    marginRight: 72,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  anomalyNotice: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  anomalyNoticeContent: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  anomalyNoticeRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  anomalyNavigation: { alignItems: 'center', flexDirection: 'row', gap: 0 },
  anomalyNavigationButton: { height: 32, margin: 0, width: 28 },
  noticeTitle: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  legendSwatch: { borderRadius: 2, height: 5, width: 18 },
  routeActions: { alignItems: 'flex-start', gap: 8, left: 12, position: 'absolute' },
  normalizationMessage: { borderRadius: 8, maxWidth: 420, padding: 8 },
  isInCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenMap: { paddingHorizontal: 24, textAlign: 'center' },
});
