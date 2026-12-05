import { requireOptionalNativeModule } from 'expo';
import type { HealthAvailability, HealthConnectReadProgress, HealthPermissionsResult, WatchWorkout } from './types';

export * from './types';

interface RunichHealthNativeModule {
  getAvailability(): Promise<HealthAvailability>;
  getPermissions(): Promise<HealthPermissionsResult>;
  requestPermissions(): Promise<HealthPermissionsResult>;
  readWorkouts(startDate: string, endDate: string): Promise<WatchWorkout[]>;
}

const nativeModule = requireOptionalNativeModule<RunichHealthNativeModule>('RunichHealth');

function unavailable<T>(method: string): Promise<T> {
  return Promise.reject(new Error(`RunichHealth.${method} недоступен на этой платформе`));
}

export const RunichHealth = {
  getAvailability(): Promise<HealthAvailability> {
    return nativeModule?.getAvailability() ?? Promise.resolve('not-supported');
  },
  getPermissions(): Promise<HealthPermissionsResult> {
    return nativeModule?.getPermissions() ?? Promise.resolve({ available: false, granted: false });
  },
  requestPermissions(): Promise<HealthPermissionsResult> {
    return nativeModule?.requestPermissions() ?? unavailable('requestPermissions');
  },
  readWorkouts(
    startDate: string,
    endDate: string,
    onProgress?: (progress: HealthConnectReadProgress) => void,
  ): Promise<WatchWorkout[]> {
    onProgress?.({ stage: 'availability' });
    return (nativeModule?.readWorkouts(startDate, endDate) ?? unavailable<WatchWorkout[]>('readWorkouts')).then(
      (workouts) => {
        onProgress?.({ stage: 'complete', sessionCount: workouts.length, processedSessionCount: workouts.length });
        return workouts;
      },
    );
  },
};
