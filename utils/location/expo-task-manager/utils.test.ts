import * as Speech from 'expo-speech';
import { SPORTS_BTNS_VALUES } from '@const/sports';
import { setSport } from '@R/slices/activity/activity';
import {
  addActivityReminder,
  setActivityReminderEnabled,
  setActivityVoiceEnabled,
} from '@R/slices/activity-settings/activity-settings';
import { setLocationsWhenContinued, startDurationTimer } from '@R/slices/location/location';
import { resetStore, store } from '@R/store';
import { MOCK_LOCATION } from '@T/mocks/mock-location';
import { getMinimumPlausibleGpsSpeedInKmPerHour, getSpeedInKmPerHour } from '../activity-metrics';
import {
  getElevationGain,
  getElevationGainByKilometres,
  getElevationGainBetweenLocations,
  getKilometerSplitCalculation,
} from '../location-geometry';
import { getCompletedReminderCount, getMetricsTaskManager, saveMetricsToStoreTaskManager } from './utils';

describe('location speed filtering', () => {
  beforeEach(() => {
    store.dispatch(resetStore());
  });

  it('calculates speed in kilometres per hour', () => {
    expect(getSpeedInKmPerHour(1000, 60_000)).toBe(60);
  });

  it('skips an implausibly fast running location', () => {
    store.dispatch(setSport(SPORTS_BTNS_VALUES.run));

    saveMetricsToStoreTaskManager(MOCK_LOCATION, 60_000, 0, 0, 1000, null);

    expect(store.getState().location.locationsFromBackground).toEqual([]);
    expect(store.getState().location.isTooMuchSpeed).toBe(true);
    expect(store.getState().location.tooMuchSpeed).toBe(60);
  });

  it('accepts a realistic cycling location at the same distance', () => {
    store.dispatch(setSport(SPORTS_BTNS_VALUES.bike));

    saveMetricsToStoreTaskManager(MOCK_LOCATION, 90_000, 0, 0, 1000, null);

    expect(store.getState().location.locationsWithPauses.flat()).toEqual([MOCK_LOCATION]);
    expect(store.getState().location.isTooMuchSpeed).toBe(false);
  });

  it('uses reported accuracy to discount up to 15 metres from a short GPS segment', () => {
    store.dispatch(setSport(SPORTS_BTNS_VALUES.run));
    const previousPosition = {
      ...MOCK_LOCATION,
      timestamp: 0,
      coords: { ...MOCK_LOCATION.coords, latitude: 55, longitude: 37, accuracy: 8 },
    };
    const currentPosition = {
      ...MOCK_LOCATION,
      timestamp: 10_000,
      coords: { ...MOCK_LOCATION.coords, latitude: 55.001, longitude: 37, accuracy: 8 },
    };

    expect(getMinimumPlausibleGpsSpeedInKmPerHour(98, 10_000, 8, 8)).toBeCloseTo(29.88);
    expect(saveMetricsToStoreTaskManager(currentPosition, 10_000, 0, 0, 98, previousPosition)).toBe(true);
    expect(store.getState().location.locationsWithPauses.flat()).toEqual([currentPosition]);
    expect(store.getState().location.isTooMuchSpeed).toBe(false);
  });

  it('discards invalid GPS coordinates and non-increasing GPS timestamps before changing metrics', () => {
    store.dispatch(setSport(SPORTS_BTNS_VALUES.run));
    const previousPosition = { ...MOCK_LOCATION, timestamp: 1_000 };
    const invalidCoordinate = {
      ...MOCK_LOCATION,
      timestamp: 2_000,
      coords: { ...MOCK_LOCATION.coords, latitude: 91 },
    };
    const nonIncreasingTimestamp = { ...MOCK_LOCATION, timestamp: 1_000 };

    expect(saveMetricsToStoreTaskManager(invalidCoordinate, 1_000, 0, 0, 10, previousPosition)).toBe(false);
    expect(saveMetricsToStoreTaskManager(nonIncreasingTimestamp, 1_000, 0, 0, 10, previousPosition)).toBe(false);
    expect(store.getState().location.locationsWithPauses.flat()).toEqual([]);
    expect(store.getState().location.isTooMuchSpeed).toBe(false);
  });

  it('rejects invalid current timestamps and applies the walking speed limit', () => {
    store.dispatch(setSport(SPORTS_BTNS_VALUES.walk));

    expect(saveMetricsToStoreTaskManager({ ...MOCK_LOCATION, timestamp: Number.NaN }, 1_000, 0, 0, 10, null)).toBe(
      false,
    );
    saveMetricsToStoreTaskManager(MOCK_LOCATION, 60_000, 0, 0, 300, null);

    expect(store.getState().location.locationsWithPauses.flat()).toEqual([]);
    expect(store.getState().location.isTooMuchSpeed).toBe(true);
  });
});

describe('kilometre split calculation', () => {
  beforeEach(() => {
    store.dispatch(resetStore());
  });

  it('creates every crossed kilometre and interpolates its point', () => {
    const start = {
      ...MOCK_LOCATION,
      timestamp: 0,
      coords: { ...MOCK_LOCATION.coords, latitude: 55, longitude: 37, altitude: 100 },
    };
    const end = {
      ...MOCK_LOCATION,
      timestamp: 2_500_000,
      coords: { ...MOCK_LOCATION.coords, latitude: 55.025, longitude: 37.05, altitude: 130 },
    };

    const result = getKilometerSplitCalculation({
      previousPosition: start,
      currentPosition: end,
      distance: 2_500,
      duration: 2_500_000,
      altitude: 30,
      previousKilometerDistance: 0,
      previousKilometerDuration: 0,
      previousKilometerAltitude: 0,
    });

    expect(result.splits).toHaveLength(2);
    expect(result.splits.map(({ lastKilometerDuration }) => lastKilometerDuration)).toEqual([1_000_000, 1_000_000]);
    expect(result.splits[0].kilometerPoint!.coords.latitude).toBeCloseTo(55.01);
    expect(result.splits[1].kilometerPoint!.coords.latitude).toBeCloseTo(55.02);
    expect(result.splits[0].kilometerPoint!.timestamp).toBe(1_000_000);
    expect(result.splits[1].kilometerPoint!.timestamp).toBe(2_000_000);
    expect(result.remainingDistance).toBe(500);
    expect(result.remainingDuration).toBe(500_000);
    expect(result.remainingAltitude).toBe(6);
  });

  it('continues a partial kilometre from the previous segment', () => {
    const start = { ...MOCK_LOCATION, timestamp: 0 };
    const end = { ...MOCK_LOCATION, timestamp: 1_000_000 };

    const result = getKilometerSplitCalculation({
      previousPosition: start,
      currentPosition: end,
      distance: 2_000,
      duration: 1_000_000,
      altitude: 10,
      previousKilometerDistance: 500,
      previousKilometerDuration: 600_000,
      previousKilometerAltitude: 6,
    });

    expect(result.splits).toHaveLength(2);
    expect(result.splits[0].lastKilometerDuration).toBe(850_000);
    expect(result.splits[1].lastKilometerDuration).toBe(500_000);
    expect(result.remainingDistance).toBe(500);
    expect(result.remainingDuration).toBe(250_000);
    expect(result.remainingAltitude).toBe(2.5);
  });

  it('stores all crossed kilometres and keeps the unfinished remainder', () => {
    const start = {
      ...MOCK_LOCATION,
      timestamp: 0,
      coords: { ...MOCK_LOCATION.coords, latitude: 55, longitude: 37, altitude: 100 },
    };
    const end = {
      ...MOCK_LOCATION,
      timestamp: 600_000,
      coords: { ...MOCK_LOCATION.coords, latitude: 55.025, longitude: 37.05, altitude: 130 },
    };

    store.dispatch(setLocationsWhenContinued(start));
    store.dispatch(setActivityVoiceEnabled(true));
    saveMetricsToStoreTaskManager(end, 600_000, 0, 30, 2_500, start);

    const { location } = store.getState();
    expect(location.kilometresSplit).toHaveLength(2);
    expect(location.kilometresSplit[0].kilometerPoint.coords.latitude).toBeCloseTo(55.01);
    expect(location.kilometresSplit[1].kilometerPoint.coords.latitude).toBeCloseTo(55.02);
    expect(location.lastKilometer).toBe(500);
    expect(location.lastKilometerDuration).toBe(120_000);
    expect(location.lastKilometerAltitude).toBe(6);
    expect(location.distance).toBe(2_500);
    expect(location.duration).toBe(600_000);
    expect(location.altitude).toBe(30);
    expect(Speech.speak).toHaveBeenCalledTimes(2);
    expect(Speech.speak).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('1 километр'),
      expect.objectContaining({ language: 'ru-RU' }),
    );
    expect(Speech.speak).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('2 километр'),
      expect.objectContaining({ language: 'ru-RU' }),
    );
  });

  it('stores a signed elevation change for a completed kilometre', () => {
    const start = {
      ...MOCK_LOCATION,
      timestamp: 0,
      coords: { ...MOCK_LOCATION.coords, altitude: 100, altitudeAccuracy: 5 },
    };
    const end = {
      ...MOCK_LOCATION,
      timestamp: 600_000,
      coords: {
        ...MOCK_LOCATION.coords,
        latitude: MOCK_LOCATION.coords.latitude + 0.01,
        altitude: 88,
        altitudeAccuracy: 5,
      },
    };

    store.dispatch(setLocationsWhenContinued(start));
    saveMetricsToStoreTaskManager(end, 600_000, 0, 0, 1_000, start);

    expect(store.getState().location.kilometresSplit[0].lastKilometerAltitude).toBe(-12);
  });

  it('does not create another split for every update after crossing a kilometre', () => {
    const start = { ...MOCK_LOCATION, timestamp: 0 };
    const firstUpdate = { ...MOCK_LOCATION, timestamp: 120_000 };
    const secondUpdate = { ...MOCK_LOCATION, timestamp: 123_000 };
    const thirdUpdate = { ...MOCK_LOCATION, timestamp: 126_000 };

    store.dispatch(setLocationsWhenContinued(start));
    saveMetricsToStoreTaskManager(firstUpdate, 120_000, 0, 0, 990, start);
    saveMetricsToStoreTaskManager(secondUpdate, 3_000, 0, 0, 20, firstUpdate);
    saveMetricsToStoreTaskManager(thirdUpdate, 3_000, 0, 0, 20, secondUpdate);

    const { location } = store.getState();
    expect(location.kilometresSplit).toHaveLength(1);
    expect(location.lastKilometer).toBe(30);
    expect(location.distance).toBe(1_030);
  });
});

describe('activity reminders', () => {
  beforeEach(() => {
    store.dispatch(resetStore());
    store.dispatch(setActivityReminderEnabled(true));
    store.dispatch(
      addActivityReminder({ id: 'water-reminder', intervalMinutes: 30, text: 'Пора сделать глоток воды.' }),
    );
    store.dispatch(setActivityVoiceEnabled(false));
  });

  it('counts each interval crossed by moving time', () => {
    expect(getCompletedReminderCount(0, 31 * 60_000, 30)).toBe(1);
    expect(getCompletedReminderCount(30 * 60_000, 61 * 60_000, 30)).toBe(1);
    expect(getCompletedReminderCount(0, 29 * 60_000, 30)).toBe(0);
    expect(getCompletedReminderCount(Number.NaN, 31 * 60_000, 30)).toBe(0);
    expect(getCompletedReminderCount(0, Number.POSITIVE_INFINITY, 30)).toBe(0);
    expect(getCompletedReminderCount(0, 31 * 60_000, 0)).toBe(0);
    expect(getCompletedReminderCount(31 * 60_000, 30 * 60_000, 30)).toBe(0);
  });

  it('speaks the custom text after the selected moving-time interval', () => {
    const start = { ...MOCK_LOCATION, timestamp: 0 };
    const end = { ...MOCK_LOCATION, timestamp: 31 * 60_000 };

    store.dispatch(setLocationsWhenContinued(start));
    saveMetricsToStoreTaskManager(end, 31 * 60_000, 0, 0, 1000, start);

    expect(Speech.speak).toHaveBeenCalledWith('Пора сделать глоток воды.', {
      language: 'ru-RU',
      voice: undefined,
      rate: 0.95,
      useApplicationAudioSession: false,
    });
  });

  it('speaks each saved reminder independently', () => {
    store.dispatch(addActivityReminder({ id: 'meal-reminder', intervalMinutes: 45, text: 'Пора перекусить.' }));
    const start = { ...MOCK_LOCATION, timestamp: 0 };
    const end = { ...MOCK_LOCATION, timestamp: 46 * 60_000 };

    store.dispatch(setLocationsWhenContinued(start));
    saveMetricsToStoreTaskManager(end, 46 * 60_000, 0, 0, 1000, start);

    expect(Speech.speak).toHaveBeenCalledWith(
      'Пора сделать глоток воды.',
      expect.objectContaining({ language: 'ru-RU' }),
    );
    expect(Speech.speak).toHaveBeenCalledWith('Пора перекусить.', expect.objectContaining({ language: 'ru-RU' }));
  });
});

describe('background metric calculation', () => {
  beforeEach(() => {
    store.dispatch(resetStore());
  });

  it('returns zero metrics before the first location is available', () => {
    expect(getMetricsTaskManager(MOCK_LOCATION)).toEqual({
      previousPosition: null,
      currentDuration: 0,
      currentDistance: 0,
      currentAltitude: 0,
      currentPace: 0,
      firstArrayLength: 0,
      lastArrayLength: 0,
    });
  });

  it('calculates a segment from the last location after a pause or continuation', () => {
    const start = { ...MOCK_LOCATION, timestamp: 1_000 };
    const end = {
      ...MOCK_LOCATION,
      timestamp: 61_000,
      coords: { ...MOCK_LOCATION.coords, latitude: MOCK_LOCATION.coords.latitude + 0.01 },
    };
    store.dispatch(setLocationsWhenContinued(start));

    const metrics = getMetricsTaskManager(end);

    expect(metrics.previousPosition).toBe(start);
    expect(metrics.currentDuration).toBe(60_000);
    expect(metrics.currentDistance).toBeGreaterThan(0);
    expect(metrics.currentPace).toBeGreaterThan(0);
    expect(metrics.firstArrayLength).toBe(1);
    expect(metrics.lastArrayLength).toBe(1);
  });

  it('synchronizes the local timer with the duration represented by GPS timestamps', () => {
    jest.setSystemTime(1_000);
    const start = { ...MOCK_LOCATION, timestamp: 1_000 };
    const firstUpdate = { ...MOCK_LOCATION, timestamp: 6_000 };
    const secondUpdate = { ...MOCK_LOCATION, timestamp: 10_000 };

    store.dispatch(setLocationsWhenContinued(start));
    store.dispatch(startDurationTimer(1_000));
    jest.advanceTimersByTime(8_000);

    saveMetricsToStoreTaskManager(firstUpdate, 5_000, 0, 0, 0, start);
    expect(store.getState().location.duration).toBe(5_000);
    expect(store.getState().location.durationAtLastLocation).toBe(5_000);

    saveMetricsToStoreTaskManager(secondUpdate, 4_000, 0, 0, 0, firstUpdate);
    expect(store.getState().location.duration).toBe(9_000);
  });
});

describe('elevation gain calculation', () => {
  it('counts only reliable positive elevation changes', () => {
    const createLocation = (altitude: number, altitudeAccuracy = 10) => ({
      ...MOCK_LOCATION,
      coords: { ...MOCK_LOCATION.coords, altitude, altitudeAccuracy },
    });
    const locations = [
      createLocation(100),
      createLocation(102),
      createLocation(110),
      createLocation(105),
      createLocation(107),
      createLocation(120),
      createLocation(150, 60),
      createLocation(160),
    ];

    expect(getElevationGainBetweenLocations(locations[0], locations[1])).toBe(0);
    expect(getElevationGainBetweenLocations(locations[1], locations[2])).toBe(0);
    expect(getElevationGain(locations)).toBe(18);
  });

  it('ignores short GPS altitude oscillations and counts a sustained climb', () => {
    const createLocation = (altitude: number) => ({
      ...MOCK_LOCATION,
      coords: { ...MOCK_LOCATION.coords, altitude, altitudeAccuracy: 5 },
    });
    const locations = [100, 104, 108, 112, 111, 116, 120, 118, 125].map(createLocation);

    expect(getElevationGain(locations)).toBeGreaterThanOrEqual(15);
    expect(getElevationGain(locations)).toBeLessThan(30);
  });

  it('assigns the sustained climb to the kilometres where it happened', () => {
    const locations = [100, 105, 110, 115, 125].map((altitude, index) => ({
      ...MOCK_LOCATION,
      timestamp: index * 600_000,
      coords: {
        ...MOCK_LOCATION.coords,
        latitude: 55 + index * 0.0045,
        altitude,
        altitudeAccuracy: 5,
      },
    }));

    const elevationGainByKilometre = getElevationGainByKilometres(locations, 2);
    expect(elevationGainByKilometre[0]).toBeGreaterThan(0);
    expect(elevationGainByKilometre[1]).toBeGreaterThan(0);
    expect(elevationGainByKilometre[0]! + elevationGainByKilometre[1]!).toBeCloseTo(getElevationGain(locations));
  });
});
