import { useCallback, useEffect, useRef, useState } from 'react';
import { useIsFocused, useNavigation } from 'expo-router';
import {
  acceptMigrationJob,
  resetMigration,
  setIsDeletingCacheFolder,
  setIsDisabled,
  setIsRemovingMedia,
  setIsSendingArchive,
  setIsUnzipping,
  setIsWaitingForServer,
  setIsZipping,
  setMigrationError,
  setUploadProgress,
} from '@R/slices/migration/migration';
import { useAppDispatch, useAppSelector } from '@R/typed-hooks';
import { errorToast } from '@S/error-toast/error-toast';
import { MIGRATION_ERROR_COPY } from '@U/migration-strava/const';
import { startStravaMigration } from '@U/migration-strava/migration-archive';
import { cancelActiveMigrationUpload } from '@U/migration-strava/send-tools';
import { getMigrationSource, MIGRATION_SOURCES } from '@U/migration-strava/sources';
import useMigrationState from './hooks';
import type { MigrationSource } from '@U/migration-strava/sources';
import type { MigrationCancelHandler } from '@U/migration-strava/types';

export default function useMigrationController() {
  const dispatch = useAppDispatch();
  const { userId, accessToken } = useAppSelector(({ auth }) => auth);
  const state = useMigrationState();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const isFocusedRef = useRef(isFocused);
  const cancelMigrationRef = useRef<MigrationCancelHandler>(null);
  const [isCancelAvailable, setIsCancelAvailable] = useState(false);
  const [isForegroundUploadSession, setIsForegroundUploadSession] = useState(false);

  useEffect(() => {
    const unsubscribeFocus = navigation.addListener('focus', () => {
      isFocusedRef.current = true;
    });
    const unsubscribeBlur = navigation.addListener('blur', () => {
      isFocusedRef.current = false;
      setIsForegroundUploadSession(false);
    });

    return () => {
      unsubscribeFocus();
      unsubscribeBlur();
    };
  }, [navigation]);

  const handleCancelReady = useCallback((cancel: MigrationCancelHandler) => {
    cancelMigrationRef.current = cancel;
    setIsCancelAvailable(Boolean(cancel));
  }, []);

  const handleCancel = useCallback(() => {
    if (cancelMigrationRef.current) {
      cancelMigrationRef.current();
      dispatch(resetMigration());
      return;
    }
    if (state.jobId) {
      void cancelActiveMigrationUpload(state.jobId, accessToken);
      dispatch(resetMigration());
    }
  }, [accessToken, dispatch, state.jobId]);

  const handleChooseArchive = useCallback(
    async (source: MigrationSource = MIGRATION_SOURCES.strava) => {
      dispatch(resetMigration());
      try {
        await startStravaMigration({
          setIsDisabled: (value) => dispatch(setIsDisabled(value)),
          setIsUnzipping: (value) => dispatch(setIsUnzipping(value)),
          setIsRemovingMedia: (value) => dispatch(setIsRemovingMedia(value)),
          setIsZipping: (value) => dispatch(setIsZipping(value)),
          setIsSendingArchive: (value) => {
            if (value) setIsForegroundUploadSession(isFocusedRef.current);
            dispatch(setIsSendingArchive(value));
          },
          setIsWaitingForServer: (value) => dispatch(setIsWaitingForServer(value)),
          setIsDeletingCacheFolder: (value) => dispatch(setIsDeletingCacheFolder(value)),
          setUploadProgress: (value) => dispatch(setUploadProgress(value)),
          setIsError: (value) => dispatch(setMigrationError(value)),
          onCancelReady: handleCancelReady,
          onArchiveUploadAccepted: (job) => dispatch(acceptMigrationJob(job)),
          userId,
          accessToken,
          source,
        });
      } catch (error) {
        errorToast(`${MIGRATION_ERROR_COPY.page} из ${getMigrationSource(source).label}`, error);
      }
    },
    [accessToken, dispatch, handleCancelReady, userId],
  );

  return {
    handleCancel,
    handleChooseArchive,
    isCancelAvailable,
    isForegroundUploadSession,
    state,
  };
}
