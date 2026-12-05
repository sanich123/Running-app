import type { HealthAvailability, HealthConnectReadProgress, HealthPermissionsResult, WatchWorkout } from './types';

export * from './types';

export const RunichHealth = {
  getAvailability(): Promise<HealthAvailability> {
    return Promise.resolve('not-supported');
  },
  getPermissions(): Promise<HealthPermissionsResult> {
    return Promise.resolve({ available: false, granted: false });
  },
  requestPermissions(): Promise<HealthPermissionsResult> {
    return Promise.resolve({ available: false, granted: false });
  },
  readWorkouts(
    _startDate: string,
    _endDate: string,
    onProgress?: (progress: HealthConnectReadProgress) => void,
  ): Promise<WatchWorkout[]> {
    onProgress?.({ stage: 'availability' });
    onProgress?.({ stage: 'complete', sessionCount: 0, processedSessionCount: 0 });
    return Promise.resolve([]);
  },
};
