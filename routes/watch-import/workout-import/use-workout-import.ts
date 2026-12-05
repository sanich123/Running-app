import { useCallback, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Linking, Platform } from 'react-native';
import { LANGUAGES } from '@const/enums';
import {
  useCheckWatchWorkoutSyncCandidatesMutation,
  useImportWatchWorkoutsMutation,
} from '@R/services/activity/activity';
import { clearHealthSyncStatus, setHealthSyncStatus } from '@R/slices/health-sync/health-sync';
import { useAppDispatch, useAppSelector } from '@R/typed-hooks';
import { errorToast } from '@S/error-toast/error-toast';
import {
  beginHealthSyncOperation,
  finishHealthSyncOperation,
  type HealthSyncOperation,
} from '@U/watch-import/health-sync-cancellation';
import { getWatchImportDateRange } from '@U/watch-import/helpers';
import {
  HealthConnectReadError,
  RunichHealth,
  type HealthConnectReadProgress,
  type WatchWorkout,
} from '../../../modules/runich-health/src/RunichHealth';
import { HEALTH_CONNECT_PLAY_STORE_URL } from '../const';
import { WATCH_WORKOUT_SYNC_CANDIDATE_BATCH_SIZE } from './const';
import {
  getDiagnosticErrorCode,
  getHealthConnectConsentKey,
  getHeartRateSampleCount,
  getWorkoutId,
  getRoutePointCount,
  isHealthKitAuthorizationNotDetermined,
  getHealthKitAuthorizationRequestKey,
} from './helpers';
import { uploadWorkoutBatches } from './upload-workout-batches';
import { useAutoSyncPreference } from './use-auto-sync-preference';
import { useHiddenWorkouts } from './use-hidden-workouts';
import { useWorkoutImportConnection } from './use-workout-import-connection';
import type { ReadDiagnostics, UploadDiagnostics, UploadSkipReason } from './types';
import type { WorkoutUploadOptions } from './upload-workout-batches';

interface UseWorkoutImportOptions {
  autoSync?: boolean;
  enabled?: boolean;
}

export function useWorkoutImport({ autoSync = false, enabled = true }: UseWorkoutImportOptions = {}) {
  const dispatch = useAppDispatch();
  const { language } = useAppSelector(({ settings }) => settings);
  const { userId } = useAppSelector(({ auth }) => auth);
  const isRussian = language === LANGUAGES.russian;
  const { autoSyncEnabled, autoSyncEnabledRef, restoreAutoSyncEnabled, setAutoSyncEnabled } = useAutoSyncPreference({
    isRussian,
    userId,
  });
  const [workouts, setWorkouts] = useState<WatchWorkout[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const { hiddenWorkoutIds, hiddenWorkoutIdsRef, hideWorkout, restoreWorkout, restoreHiddenWorkoutIds } =
    useHiddenWorkouts({ isRussian, setSelectedIds });
  const [isReading, setIsReading] = useState(false);
  const [isAutoSyncing, setIsAutoSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<string | null>(null);
  const [healthStatusErrorCode, setHealthStatusErrorCode] = useState<string | null>(null);
  const [readDiagnostics, setReadDiagnostics] = useState<ReadDiagnostics | null>(null);
  const [uploadDiagnostics, setUploadDiagnostics] = useState<UploadDiagnostics | null>(null);
  const [importWorkouts, { isLoading: isImporting }] = useImportWatchWorkoutsMutation();
  const [checkWatchWorkoutSyncCandidates] = useCheckWatchWorkoutSyncCandidatesMutation();
  const selectedWorkouts = useMemo(
    () => workouts.filter((workout) => selectedIds.has(getWorkoutId(workout))),
    [selectedIds, workouts],
  );
  const visibleWorkouts = useMemo(
    () => workouts.filter((workout) => !hiddenWorkoutIds.has(getWorkoutId(workout))),
    [hiddenWorkoutIds, workouts],
  );
  const hiddenWorkouts = useMemo(
    () => workouts.filter((workout) => hiddenWorkoutIds.has(getWorkoutId(workout))),
    [hiddenWorkoutIds, workouts],
  );

  const markUploadSkipped = useCallback((reason: UploadSkipReason, sourceWorkouts: WatchWorkout[] = []) => {
    setUploadDiagnostics({
      at: new Date().toISOString(),
      outcome: 'skipped',
      skipReason: reason,
      workoutCount: sourceWorkouts.length,
      sourceRoutePointCount: getRoutePointCount(sourceWorkouts),
      payloadRoutePointCount: 0,
      sourceHeartRateSampleCount: getHeartRateSampleCount(sourceWorkouts),
      payloadHeartRateSampleCount: 0,
      workouts: sourceWorkouts.map((workout) => ({
        source: workout.source,
        sourceActivityId: workout.sourceActivityId,
        sourceHeartRateSampleCount: workout.heartRateSamples?.length ?? 0,
        payloadHeartRateSampleCount: 0,
        outcome: 'not-sent',
      })),
    });
  }, []);

  const readWorkouts = useCallback(
    async (healthSyncOperation?: HealthSyncOperation): Promise<WatchWorkout[] | null> => {
      setIsReading(true);
      setError(null);
      const { startDate, endDate } = getWatchImportDateRange();
      const readAt = new Date().toISOString();
      setReadDiagnostics({
        at: readAt,
        startDate,
        endDate,
        outcome: 'reading',
        workoutCount: 0,
        stage: 'availability',
      });
      const markReadCancelled = () =>
        setReadDiagnostics((current) => (current?.at === readAt ? { ...current, outcome: 'cancelled' } : current));
      try {
        if (Platform.OS === 'android') {
          const consentKey = getHealthConnectConsentKey(userId);
          const hasConsent = consentKey && (await SecureStore.getItemAsync(consentKey)) === 'true';
          if (!hasConsent) {
            setReadDiagnostics((current) => (current?.at === readAt ? { ...current, outcome: 'cancelled' } : current));
            setError(
              isRussian
                ? 'Перед чтением данных подтвердите согласие на странице подключения часов.'
                : 'Confirm consent on the watch connection page before reading health data.',
            );
            return null;
          }
        }
        const result = await RunichHealth.readWorkouts(startDate, endDate, (progress: HealthConnectReadProgress) => {
          if (healthSyncOperation?.signal.aborted) return;
          setReadDiagnostics((current) =>
            current?.at === readAt
              ? {
                  ...current,
                  outcome: 'reading',
                  stage: progress.stage,
                  sessionCount: progress.sessionCount ?? current.sessionCount,
                  processedSessionCount: progress.processedSessionCount ?? current.processedSessionCount,
                  workoutCount: progress.processedSessionCount ?? current.workoutCount,
                }
              : current,
          );
        });
        if (healthSyncOperation?.signal.aborted) {
          markReadCancelled();
          return null;
        }
        setWorkouts(result);
        const availableWorkouts = result.filter((workout) => !hiddenWorkoutIdsRef.current.has(getWorkoutId(workout)));
        setSelectedIds(new Set(availableWorkouts.map(getWorkoutId)));
        setReadDiagnostics({
          at: readAt,
          startDate,
          endDate,
          outcome: 'success',
          workoutCount: result.length,
          stage: 'complete',
          sessionCount: result.length,
          processedSessionCount: result.length,
        });
        return availableWorkouts;
      } catch (readError) {
        if (healthSyncOperation?.signal.aborted) {
          markReadCancelled();
          return null;
        }
        setWorkouts([]);
        setSelectedIds(new Set());
        setReadDiagnostics({
          at: readAt,
          startDate,
          endDate,
          outcome: 'error',
          workoutCount: 0,
          ...(readError instanceof HealthConnectReadError
            ? { stage: readError.stage, errorCode: readError.errorCode }
            : { errorCode: getDiagnosticErrorCode(readError) }),
        });
        const healthKitAuthorizationNotDetermined =
          Platform.OS === 'ios' && isHealthKitAuthorizationNotDetermined(readError);
        if (healthKitAuthorizationNotDetermined) {
          const authorizationRequestKey = getHealthKitAuthorizationRequestKey(userId);
          if (authorizationRequestKey) {
            try {
              await SecureStore.deleteItemAsync(authorizationRequestKey);
            } catch {
              // A stale connection must not keep blocking sign-in if keychain cleanup fails.
            }
          }
        }
        setError(
          healthKitAuthorizationNotDetermined
            ? isRussian
              ? 'Доступ к тренировкам в Apple Health не подключён. Подключите его в настройках импорта.'
              : 'Apple Health workout access is not connected. Connect it in import settings.'
            : Platform.OS === 'ios'
              ? isRussian
                ? 'Не удалось прочитать тренировки. Проверьте доступ Runich к тренировкам в Apple Health.'
                : 'Could not read workouts. Check Runich workout access in Apple Health.'
              : isRussian
                ? 'Не удалось получить тренировки из хранилища здоровья.'
                : 'Could not read workouts.',
        );
        if (healthKitAuthorizationNotDetermined) {
          if (!autoSync) {
            errorToast(
              isRussian
                ? 'Подключите доступ к тренировкам в Apple Health в настройках импорта.'
                : 'Connect Apple Health workout access in import settings.',
            );
          }
        } else {
          errorToast('', readError);
        }
        return null;
      } finally {
        setIsReading(false);
      }
    },
    [autoSync, hiddenWorkoutIdsRef, isRussian, userId],
  );

  const sendWorkoutsToRunich = useCallback(
    (id: string, sourceWorkouts: WatchWorkout[], options?: WorkoutUploadOptions) =>
      uploadWorkoutBatches(id, sourceWorkouts, importWorkouts, setUploadDiagnostics, options),
    [importWorkouts],
  );

  const syncLatestWorkouts = useCallback(
    async (autoImport: boolean, autoImportAllowed = autoSyncEnabledRef.current) => {
      const shouldShowHealthSync = autoImport && autoImportAllowed && Boolean(userId);
      const healthSyncOperation = shouldShowHealthSync ? beginHealthSyncOperation() : null;
      if (shouldShowHealthSync && !healthSyncOperation) return;
      if (healthSyncOperation) {
        setIsAutoSyncing(true);
      }
      try {
        const result = await readWorkouts(healthSyncOperation ?? undefined);
        if (healthSyncOperation?.signal.aborted) return;
        if (result === null) {
          markUploadSkipped('read-failed');
          return;
        }
        if (!autoImport || !autoImportAllowed) {
          markUploadSkipped('manual-selection', result);
          return;
        }
        if (!userId) {
          markUploadSkipped('no-user', result);
          return;
        }
        if (result.length === 0) {
          markUploadSkipped('no-workouts');
          return;
        }

        let workoutsToSync = result;
        let canShowSyncIndicator = false;
        if (healthSyncOperation) {
          const uniqueWorkoutsById = new Map<string, WatchWorkout>();
          result.forEach((workout) => {
            const workoutId = getWorkoutId(workout);
            if (!uniqueWorkoutsById.has(workoutId)) uniqueWorkoutsById.set(workoutId, workout);
          });
          const uniqueWorkouts = [...uniqueWorkoutsById.values()];
          try {
            const candidateIds = new Set<string>();
            for (let offset = 0; offset < uniqueWorkouts.length; offset += WATCH_WORKOUT_SYNC_CANDIDATE_BATCH_SIZE) {
              if (healthSyncOperation.signal.aborted) return;
              const batch = uniqueWorkouts.slice(offset, offset + WATCH_WORKOUT_SYNC_CANDIDATE_BATCH_SIZE);
              const checkRequest = checkWatchWorkoutSyncCandidates({
                id: userId,
                workouts: batch.map(
                  ({ source, sourceActivityId, sourceAppName, recordingDeviceManufacturer, recordingDeviceModel }) => ({
                    source,
                    sourceActivityId,
                    ...(sourceAppName ? { sourceAppName } : {}),
                    ...(recordingDeviceManufacturer ? { recordingDeviceManufacturer } : {}),
                    ...(recordingDeviceModel ? { recordingDeviceModel } : {}),
                  }),
                ),
              });
              const abortCandidateCheck = () => checkRequest.abort();
              healthSyncOperation.signal.addEventListener('abort', abortCandidateCheck, { once: true });
              try {
                const response = await checkRequest.unwrap();
                response.workoutsToSync.forEach(({ source, sourceActivityId }) => {
                  candidateIds.add(`${source}:${sourceActivityId}`);
                });
              } finally {
                healthSyncOperation.signal.removeEventListener('abort', abortCandidateCheck);
              }
            }
            if (healthSyncOperation.signal.aborted) return;
            workoutsToSync = uniqueWorkouts.filter((workout) => candidateIds.has(getWorkoutId(workout)));
            canShowSyncIndicator = true;
          } catch {
            if (healthSyncOperation.signal.aborted) return;
          }
        }

        if (workoutsToSync.length === 0) {
          markUploadSkipped('already-synced', result);
          return;
        }

        const uploadOptions: WorkoutUploadOptions | undefined = healthSyncOperation
          ? {
              signal: healthSyncOperation.signal,
              ...(canShowSyncIndicator
                ? {
                    onProgress: (processedCount: number) =>
                      dispatch(
                        setHealthSyncStatus({
                          id: healthSyncOperation.id,
                          source: Platform.OS === 'ios' ? 'healthkit' : 'health-connect',
                          phase: 'sending',
                          foundCount: workoutsToSync.length,
                          processedCount,
                        }),
                      ),
                  }
                : {}),
            }
          : undefined;
        if (healthSyncOperation && canShowSyncIndicator) {
          dispatch(
            setHealthSyncStatus({
              id: healthSyncOperation.id,
              source: Platform.OS === 'ios' ? 'healthkit' : 'health-connect',
              phase: 'sending',
              foundCount: workoutsToSync.length,
              processedCount: 0,
            }),
          );
        }
        const resultOfImport = await sendWorkoutsToRunich(userId, workoutsToSync, uploadOptions);
        setImportResult(
          isRussian
            ? `Автосинхронизация: новых тренировок ${resultOfImport.imported}, уже были в Runich: ${resultOfImport.skipped}.`
            : `Auto-sync: ${resultOfImport.imported} new workouts, ${resultOfImport.skipped} already in Runich.`,
        );
        setSelectedIds(new Set());
      } catch (importError) {
        if (healthSyncOperation?.signal.aborted) return;
        setError(
          isRussian ? 'Не удалось автоматически сохранить тренировки в Runich.' : 'Auto-sync could not save workouts.',
        );
        errorToast('', importError);
      } finally {
        if (healthSyncOperation) {
          dispatch(clearHealthSyncStatus(healthSyncOperation.id));
          finishHealthSyncOperation(healthSyncOperation.id);
          setIsAutoSyncing(false);
        }
      }
    },
    [
      autoSyncEnabledRef,
      checkWatchWorkoutSyncCandidates,
      dispatch,
      isRussian,
      markUploadSkipped,
      readWorkouts,
      sendWorkoutsToRunich,
      userId,
    ],
  );

  const { availability, connect, healthPermissions, isConnected, isLoading, refreshHealthConnection } =
    useWorkoutImportConnection({
      autoSync,
      enabled,
      isRussian,
      userId,
      readWorkouts,
      restoreAutoSyncEnabled,
      restoreHiddenWorkoutIds,
      setAutoSyncEnabled,
      setError,
      setHealthStatusErrorCode,
      setImportResult,
      syncLatestWorkouts,
    });

  const openExternalLink = useCallback(
    async (url: string, errorMessage = isRussian ? 'Не удалось открыть ссылку.' : 'Could not open the link.') => {
      try {
        await Linking.openURL(url);
      } catch (openError) {
        setError(errorMessage);
        errorToast('', openError);
      }
    },
    [isRussian],
  );

  const openHealthConnectInstallPage = useCallback(
    () =>
      openExternalLink(
        HEALTH_CONNECT_PLAY_STORE_URL,
        isRussian ? 'Не удалось открыть страницу Health Connect.' : 'Could not open the Health Connect page.',
      ),
    [isRussian, openExternalLink],
  );

  const importSelected = useCallback(async () => {
    if (!userId || selectedWorkouts.length === 0) return;
    setError(null);
    setImportResult(null);
    try {
      const result = await sendWorkoutsToRunich(userId, selectedWorkouts);
      setImportResult(
        isRussian
          ? `Импортировано: ${result.imported}. Пропущено как уже загруженные: ${result.skipped}.`
          : `Imported: ${result.imported}. Already imported: ${result.skipped}.`,
      );
      setSelectedIds(new Set());
    } catch (importError) {
      setError(isRussian ? 'Не удалось сохранить тренировки в Runich.' : 'Could not save workouts to Runich.');
      errorToast('', importError);
    }
  }, [isRussian, selectedWorkouts, sendWorkoutsToRunich, userId]);

  const toggleWorkout = useCallback((workout: WatchWorkout) => {
    const id = getWorkoutId(workout);
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  return {
    availability,
    autoSyncEnabled,
    connect,
    error,
    healthPermissions,
    healthStatusErrorCode,
    hiddenWorkouts,
    hideWorkout,
    importResult,
    importSelected,
    isAutoSyncing,
    isConnected,
    isImporting,
    isLoading,
    isReading,
    isRussian,
    needsHealthConnectApp: Platform.OS === 'android' && Number(Platform.Version) < 34,
    openExternalLink,
    openHealthConnectInstallPage,
    readDiagnostics,
    refreshHealthConnection,
    selectedIds,
    selectedWorkouts,
    restoreWorkout,
    setAutoSyncEnabled,
    syncLatestWorkouts,
    toggleWorkout,
    uploadDiagnostics,
    userId,
    workouts: visibleWorkouts,
  };
}
