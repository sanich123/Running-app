import { LANGUAGES } from '@const/enums';
import { MAP_PAGE_COPY } from './const';
import type { ActivityGpsAnomalyResponse } from '@R/runich-api/activity-types';

export function formatRecordDuration(milliseconds: number) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function formatRecordTime(value: string, timeZone: string | null | undefined, language: string) {
  const locale = language === LANGUAGES.russian ? 'ru-RU' : 'en';
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(value));
}

export function getGpsAnomalyExplanation(anomaly: ActivityGpsAnomalyResponse, language: string) {
  const copy = MAP_PAGE_COPY[language === LANGUAGES.russian ? LANGUAGES.russian : LANGUAGES.english];

  switch (anomaly.reason) {
    case 'speed': {
      if (anomaly.observedSpeedKmh === null) return copy.gpsAnomalyUnknownReason;
      const locale = language === LANGUAGES.russian ? 'ru-RU' : 'en';
      const formatSpeed = (speed: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(speed);
      return copy.gpsAnomalySpeedReason
        .replace('{speed}', formatSpeed(anomaly.observedSpeedKmh))
        .replace('{threshold}', formatSpeed(anomaly.thresholdSpeedKmh));
    }
    case 'time-gap': {
      if (anomaly.startTimestamp === null || anomaly.endTimestamp === null) {
        return copy.gpsAnomalyUnknownReason;
      }
      return copy.gpsAnomalyTimeGapReason.replace(
        '{gap}',
        formatRecordDuration(Math.abs(anomaly.endTimestamp - anomaly.startTimestamp)),
      );
    }
    case 'invalid-coordinate':
      return copy.gpsAnomalyInvalidCoordinateReason;
    case 'invalid-timestamp':
      return copy.gpsAnomalyInvalidTimestampReason;
  }
}
