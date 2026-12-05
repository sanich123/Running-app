import type { RunichHealth as RunichHealthApi } from './RunichHealth.ios';
import type { HealthAvailability, HealthPermissionsResult, WatchWorkout } from './types';

const mockRequireOptionalNativeModule = jest.fn();
const mockHealthKitModule = {
  getAvailability: jest.fn<Promise<HealthAvailability>, []>(),
  getPermissions: jest.fn<Promise<HealthPermissionsResult>, []>(),
  requestPermissions: jest.fn<Promise<HealthPermissionsResult>, []>(),
  readWorkouts: jest.fn<Promise<WatchWorkout[]>, [string, string]>(),
};

jest.mock('expo', () => ({ requireOptionalNativeModule: mockRequireOptionalNativeModule }));
jest.mock('react-native-health-connect', () => {
  throw new Error('Android Health Connect must not load in the iOS entry point');
});

let runichHealth: typeof RunichHealthApi;

describe('RunichHealth iOS entry point', () => {
  beforeAll(() => {
    mockRequireOptionalNativeModule.mockReturnValue(mockHealthKitModule);
    runichHealth = (require('./RunichHealth') as { RunichHealth: typeof RunichHealthApi }).RunichHealth;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockHealthKitModule.getAvailability.mockResolvedValue('available');
    mockHealthKitModule.getPermissions.mockResolvedValue({ available: true });
    mockHealthKitModule.requestPermissions.mockResolvedValue({ available: true });
    mockHealthKitModule.readWorkouts.mockResolvedValue([]);
  });

  it('uses the Apple native module without loading the Android Health Connect package', async () => {
    const progress: string[] = [];

    await expect(runichHealth.getAvailability()).resolves.toBe('available');
    await expect(runichHealth.getPermissions()).resolves.toEqual({ available: true });
    await expect(runichHealth.requestPermissions()).resolves.toEqual({ available: true });
    await expect(runichHealth.readWorkouts('start', 'end')).resolves.toEqual([]);
    await expect(runichHealth.readWorkouts('start', 'end', ({ stage }) => progress.push(stage))).resolves.toEqual([]);

    expect(mockHealthKitModule.readWorkouts).toHaveBeenCalledWith('start', 'end');
    expect(progress).toEqual(['availability', 'complete']);
  });

  it('handles an iOS binary that does not contain the optional HealthKit module', async () => {
    mockRequireOptionalNativeModule.mockReturnValue(null);
    jest.resetModules();
    const unavailableHealth = (require('./RunichHealth') as { RunichHealth: typeof RunichHealthApi }).RunichHealth;

    await expect(unavailableHealth.getAvailability()).resolves.toBe('not-supported');
    await expect(unavailableHealth.getPermissions()).resolves.toEqual({ available: false, granted: false });
    await expect(unavailableHealth.requestPermissions()).rejects.toThrow('requestPermissions');
    await expect(unavailableHealth.readWorkouts('start', 'end')).rejects.toThrow('readWorkouts');
  });
});
