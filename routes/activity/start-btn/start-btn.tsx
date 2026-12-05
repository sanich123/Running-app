import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon, TouchableRipple, useTheme, Text } from 'react-native-paper';
import { ACTIVITY_VISIBILITY } from '@const/activity-visibility';
import { ROUTES, STATUSES } from '@const/enums';
import { resetActivityDraft, resetFinishedActivity, setFinishedActivity } from '@R/slices/activity/activity';
import {
  resetLocationsFromBackground,
  setActivityStartContext,
  setInitialLocation,
  setLocationProvider,
  setActivityStatus,
  setEmptyLastArrayWhenPaused,
  setDurationAt,
  startDurationTimer,
  stopDurationTimer,
} from '@R/slices/location/location';
import {
  clearTrackingRecovery,
  setTrackingRecoveryStartContext,
  setTrackingRecoveryStatus,
  startTrackingRecovery,
} from '@R/slices/tracking-recovery/tracking-recovery';
import { useAppDispatch, useAppSelector, useAppShallowSelector } from '@R/typed-hooks';
import { ACTIVITY_TRACKING_ERROR_COPY } from '@Routes/activity/const';
import { errorToast } from '@S/error-toast/error-toast';
import { getCurrentActivityDuration } from '@U/activity-duration';
import { getCurrentOrLastKnownPosition } from '@U/get-initial-position';
import { getSpeedInMinsInKm } from '@U/location/activity-metrics';
import { startLocationTracking, stopLocationTracking } from '@U/location/expo-task-manager/background-location';
import { getElevationGainByKilometres } from '@U/location/location-geometry';
import {
  appendLocationToJournal,
  createLocationJournal,
  getActiveLocationJournalId,
  markLocationJournalPause,
  readLocationJournal,
  removeLocationJournal,
} from '@U/location/location-journal';
import { getLocationProvider, stripLocationProvider } from '@U/location/location-provider';
import {
  finishPedometerActivity,
  pausePedometerActivity,
  startPedometerActivity,
  resetPedometerActivity,
} from '@U/pedometer/pedometer';
import { getDeviceTimeZone } from '@U/time-zone';
import { useActivitySportParams } from '../activity-params';
import { ACTIVITY_START_BTN_TEST_ID, ACTIVITY_START_BTN, STOP_ICON } from './const';
import type { StartBtnProps } from './types';

export default function StartBtn({
  isReadyToRecordLocation,
  isGettingLocation: isGettingLocationProp,
  isCompact = false,
  onTrackingActionInProgressChange,
}: StartBtnProps) {
  const dispatch = useAppDispatch();
  const { colors } = useTheme();
  const {
    activityStatus,
    duration,
    durationTimerBase,
    durationTimerStartedAt,
    recordingStartedAt,
    recordingTimeZone,
    distance,
    locationsFromBackground: locations,
    kilometresSplit,
  } = useAppShallowSelector(({ location }) => ({
    activityStatus: location.activityStatus,
    duration: location.duration,
    durationTimerBase: location.durationTimerBase,
    durationTimerStartedAt: location.durationTimerStartedAt,
    recordingStartedAt: location.recordingStartedAt,
    recordingTimeZone: location.recordingTimeZone,
    distance: location.distance,
    locationsFromBackground: location.locationsFromBackground,
    kilometresSplit: location.kilometresSplit,
  }));
  const { language } = useAppSelector(({ settings }) => settings);
  const { push } = useRouter();
  const { sport } = useActivitySportParams();
  const [pressScale] = useState(() => new Animated.Value(1));
  const [pulse] = useState(() => new Animated.Value(0));
  const [isTrackingActionInProgress, setIsTrackingActionInProgress] = useState(false);
  const isGettingLocation = isGettingLocationProp ?? false;
  const isRecording = activityStatus === STATUSES.started || activityStatus === STATUSES.continued;
  const isFinishing = activityStatus === STATUSES.paused;
  const actionLabel =
    activityStatus === STATUSES.initial
      ? ACTIVITY_START_BTN[language].start
      : activityStatus === STATUSES.paused
        ? ACTIVITY_START_BTN[language].finish
        : ACTIVITY_START_BTN[language].pause;

  useEffect(() => {
    if (!isRecording) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    animation.start();

    return () => animation.stop();
  }, [isRecording, pulse]);

  const isInitialLocationLoading =
    activityStatus === STATUSES.initial && (isGettingLocation || isTrackingActionInProgress);
  const isDisabled = isTrackingActionInProgress || (activityStatus === STATUSES.initial && !isReadyToRecordLocation);

  const saveCurrentActivity = (
    durationForSave: number,
    pedometerData: Awaited<ReturnType<typeof finishPedometerActivity>>,
  ) => {
    const currentJournalId = getActiveLocationJournalId();
    const journalLocations = currentJournalId ? readLocationJournal(currentJournalId)?.locations : null;
    const trackedLocations = journalLocations?.length ? journalLocations : locations;
    if (currentJournalId && !journalLocations?.length) {
      trackedLocations.forEach((location) => appendLocationToJournal(currentJournalId, location));
    }
    const elevationGainByKilometre = getElevationGainByKilometres(trackedLocations, kilometresSplit.length);
    const hasPedometerData = pedometerData.samples.length > 0;
    dispatch(
      setFinishedActivity({
        duration: durationForSave,
        date: recordingStartedAt ? new Date(recordingStartedAt).toISOString() : undefined,
        timeZone: recordingTimeZone ?? getDeviceTimeZone(),
        distance,
        ...(hasPedometerData ? { steps: pedometerData.steps } : {}),
        routeJournalId: currentJournalId,
        kilometresSplit: kilometresSplit.map((split, index) => ({
          ...split,
          lastKilometerAltitude: elevationGainByKilometre[index] ?? split.lastKilometerAltitude,
        })),
        speed: getSpeedInMinsInKm(distance, durationForSave).paceAsNumber,
      }),
    );
  };

  return (
    <TouchableRipple
      borderless
      style={[styles.touchable, styles.fullWidth]}
      testID={ACTIVITY_START_BTN_TEST_ID}
      onPressIn={() =>
        Animated.spring(pressScale, { toValue: 0.94, useNativeDriver: true, speed: 30, bounciness: 4 }).start()
      }
      onPressOut={() =>
        Animated.spring(pressScale, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 8 }).start()
      }
      onPress={async () => {
        if (isDisabled) {
          return;
        }

        setIsTrackingActionInProgress(true);
        onTrackingActionInProgressChange?.(true);
        let createdJournalId: string | null = null;
        try {
          if (activityStatus === STATUSES.initial) {
            const initialLocation = await getCurrentOrLastKnownPosition();
            if (!initialLocation) {
              throw new Error('Position is unavailable');
            }

            dispatch(setInitialLocation(stripLocationProvider(initialLocation)));
            // A new recording must never inherit a persisted recording or a
            // location task left alive after an app restart.
            await stopLocationTracking();
            const oldJournalId = getActiveLocationJournalId();
            if (oldJournalId) removeLocationJournal(oldJournalId);
            dispatch(clearTrackingRecovery());
            dispatch(resetLocationsFromBackground());
            dispatch(setLocationProvider(getLocationProvider(initialLocation)));
            dispatch(resetFinishedActivity());
            createdJournalId = createLocationJournal();
            dispatch(startTrackingRecovery(createdJournalId));
            await startPedometerActivity();
            await startLocationTracking();
            const startedAt = Date.now();
            const timeZone = getDeviceTimeZone();
            dispatch(setActivityStartContext({ startedAt, timeZone }));
            dispatch(setTrackingRecoveryStartContext({ startedAt, timeZone }));
            dispatch(startDurationTimer(startedAt));
            dispatch(setActivityStatus(STATUSES.started));
            return;
          }

          await stopLocationTracking();
          const pedometerData = isRecording ? await pausePedometerActivity() : await finishPedometerActivity();
          const durationForSave = getCurrentActivityDuration({ duration, durationTimerBase, durationTimerStartedAt });
          dispatch(setDurationAt(durationForSave));
          dispatch(stopDurationTimer());
          saveCurrentActivity(durationForSave, pedometerData);

          if (isRecording) {
            const currentJournalId = getActiveLocationJournalId();
            if (currentJournalId) markLocationJournalPause(currentJournalId);
            dispatch(setTrackingRecoveryStatus(STATUSES.paused));
            dispatch(setActivityStatus(STATUSES.paused));
            dispatch(setEmptyLastArrayWhenPaused());
            return;
          }

          dispatch(setTrackingRecoveryStatus(STATUSES.paused));
          dispatch(setActivityStatus(STATUSES.initial));
          dispatch(resetLocationsFromBackground());
          dispatch(resetActivityDraft());
          push({
            pathname: `/${ROUTES.manualActivity}`,
            params: {
              cameraVisible: 'false',
              description: '',
              emotion: 'normal',
              visibility: ACTIVITY_VISIBILITY.followers,
              mode: 'tracked',
              sport,
              title: '',
            },
          });
        } catch (error) {
          if (createdJournalId) {
            removeLocationJournal(createdJournalId);
            dispatch(clearTrackingRecovery());
          }
          resetPedometerActivity();
          errorToast(
            activityStatus === STATUSES.initial
              ? ACTIVITY_TRACKING_ERROR_COPY.start
              : ACTIVITY_TRACKING_ERROR_COPY.stop,
            error,
          );
        } finally {
          setIsTrackingActionInProgress(false);
          onTrackingActionInProgressChange?.(false);
        }
      }}
      disabled={isDisabled}>
      <Animated.View style={[styles.buttonScale, styles.fullWidth, { transform: [{ scale: pressScale }] }]}>
        {isRecording ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pulseRing,
              isCompact && styles.compactPulseRing,
              {
                borderColor: colors.primary,
                opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
                transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }],
              },
            ]}
          />
        ) : null}
        <View
          style={[
            styles.startBtn,
            isCompact ? styles.compactStartBtn : styles.fullWidth,
            {
              backgroundColor: isDisabled ? colors.surfaceVariant : isFinishing ? colors.error : colors.primary,
              borderColor: isDisabled ? colors.outline : 'transparent',
              borderWidth: isDisabled ? 1 : 0,
              elevation: isDisabled ? 0 : 5,
            },
          ]}>
          {isTrackingActionInProgress || isInitialLocationLoading ? (
            <ActivityIndicator
              testID={isInitialLocationLoading ? 'location-loading' : 'tracking-action-loading'}
              color={isDisabled ? colors.onSurfaceDisabled : colors.onPrimary}
              size="small"
            />
          ) : (
            <Icon
              testID={activityStatus === STATUSES.initial ? undefined : STOP_ICON}
              source={
                activityStatus === STATUSES.initial
                  ? isDisabled
                    ? 'lock-outline'
                    : 'play'
                  : isFinishing
                    ? 'stop'
                    : 'pause'
              }
              size={24}
              color={isDisabled ? colors.onSurfaceDisabled : isFinishing ? colors.onError : colors.onPrimary}
            />
          )}
          <Text style={[styles.startBtnText, { color: isDisabled ? colors.onSurfaceDisabled : colors.onPrimary }]}>
            {actionLabel}
          </Text>
        </View>
      </Animated.View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  touchable: { borderRadius: 32 },
  fullWidth: { width: '100%' },
  buttonScale: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    height: 54,
    left: 0,
    right: 0,
    borderRadius: 30,
    borderWidth: 3,
  },
  compactPulseRing: { height: 56, borderRadius: 28 },
  startBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    height: 54,
    borderRadius: 30,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  compactStartBtn: { height: 52, width: '100%' },
  startBtnText: {
    fontSize: 17,
    fontWeight: '600',
  },
});
