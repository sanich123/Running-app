import { LANGUAGES } from '@const/enums';
import { MAP_PAGE_COPY } from './const';
import { formatRecordDuration, formatRecordTime, getGpsAnomalyExplanation } from './utils';
import type { ActivityGpsAnomalyResponse } from '@R/runich-api/activity-types';

const baseAnomaly: ActivityGpsAnomalyResponse = {
  startPointIndex: 0,
  endPointIndex: 1,
  reason: 'speed',
  observedSpeedKmh: null,
  thresholdSpeedKmh: 30,
  startTimestamp: 0,
  endTimestamp: 30_000,
  coordinates: [],
};

function createAnomaly(overrides: Partial<ActivityGpsAnomalyResponse>): ActivityGpsAnomalyResponse {
  return { ...baseAnomaly, ...overrides };
}

describe('map page record formatting', () => {
  it('formats record duration with and without hours', () => {
    expect(formatRecordDuration(300_000)).toBe('5:00');
    expect(formatRecordDuration(3_723_000)).toBe('1:02:03');
  });

  it('formats record times in the requested language and time zone', () => {
    const value = '2026-01-01T00:00:00.000Z';

    expect(formatRecordTime(value, 'UTC', LANGUAGES.english)).toMatch(/00:00:00/);
    expect(formatRecordTime(value, 'Europe/Moscow', LANGUAGES.russian)).toMatch(/03:00:00/);
    expect(formatRecordTime(value, undefined, LANGUAGES.russian)).toContain(':');
  });

  it.each([
    [
      createAnomaly({ observedSpeedKmh: 42, thresholdSpeedKmh: 30 }),
      MAP_PAGE_COPY[LANGUAGES.english].gpsAnomalySpeedReason.replace('{speed}', '42').replace('{threshold}', '30'),
      LANGUAGES.english,
    ],
    [
      createAnomaly({ observedSpeedKmh: null }),
      MAP_PAGE_COPY[LANGUAGES.russian].gpsAnomalyUnknownReason,
      LANGUAGES.russian,
    ],
    [
      createAnomaly({
        reason: 'time-gap',
        startTimestamp: 0,
        endTimestamp: 90_000,
      }),
      MAP_PAGE_COPY[LANGUAGES.russian].gpsAnomalyTimeGapReason.replace('{gap}', '1:30'),
      LANGUAGES.russian,
    ],
    [
      createAnomaly({ reason: 'time-gap', startTimestamp: null }),
      MAP_PAGE_COPY[LANGUAGES.english].gpsAnomalyUnknownReason,
      LANGUAGES.english,
    ],
    [
      createAnomaly({ reason: 'invalid-coordinate' }),
      MAP_PAGE_COPY[LANGUAGES.russian].gpsAnomalyInvalidCoordinateReason,
      LANGUAGES.russian,
    ],
    [
      createAnomaly({ reason: 'invalid-timestamp' }),
      MAP_PAGE_COPY[LANGUAGES.english].gpsAnomalyInvalidTimestampReason,
      'unsupported',
    ],
  ])('explains GPS anomalies using localized copy', (anomaly, expected, language) => {
    expect(getGpsAnomalyExplanation(anomaly, language)).toBe(expected);
  });
});
