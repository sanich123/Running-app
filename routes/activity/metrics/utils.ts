import {
  getSpeedInKmPerHour,
  getSpeedInMinsInKm,
  isRunningActivity,
  isWalkingOrHikingActivity,
} from '@U/location/activity-metrics';
import { formatDuration, formatDurationMinsSecs } from '@U/time-formatter';
import { MAP_METRICS } from './const';
import type { LANGUAGES } from '@const/enums';
import type { LastKmSplit } from '@R/slices/location/types';

export function getLiveMainMetric({
  sport,
  distance,
  duration,
  language,
}: {
  sport: string;
  distance: number;
  duration: number;
  language: LANGUAGES;
}) {
  if (isRunningActivity(sport)) {
    return {
      title: MAP_METRICS[language].pace,
      metric: `${duration && distance ? getSpeedInMinsInKm(distance, duration).paceAsString : 0} /${MAP_METRICS[language].km}`,
    };
  }

  return {
    title: MAP_METRICS[language].speed,
    metric: `${getSpeedInKmPerHour(distance, duration).toFixed(1)} ${MAP_METRICS[language].kmh}`,
  };
}

function formatPace(paceAsNumber: number) {
  if (!Number.isFinite(paceAsNumber) || paceAsNumber <= 0) return '00:00';
  const minutes = Math.floor(paceAsNumber);
  const seconds = Math.round((paceAsNumber - minutes) * 100);
  return formatDurationMinsSecs((minutes * 60 + seconds) * 1000);
}

function getPaceDurationMilliseconds(paceAsNumber: number) {
  if (!Number.isFinite(paceAsNumber) || paceAsNumber <= 0) return 0;
  const minutes = Math.floor(paceAsNumber);
  const seconds = Math.round((paceAsNumber - minutes) * 100);
  return (minutes * 60 + seconds) * 1000;
}

export function getLiveInstantMetric({
  sport,
  currentPace,
  language,
}: {
  sport: string;
  currentPace: number;
  language: LANGUAGES;
}) {
  if (isRunningActivity(sport)) {
    return {
      title: MAP_METRICS[language].currentPace,
      metric: `${formatPace(currentPace)} /${MAP_METRICS[language].km}`,
    };
  }

  return {
    title: MAP_METRICS[language].currentSpeed,
    metric: `${getSpeedInKmPerHour(1000, getPaceDurationMilliseconds(currentPace)).toFixed(1)} ${MAP_METRICS[language].kmh}`,
  };
}

export function getLiveAverageMetric({
  sport,
  distance,
  duration,
  language,
}: {
  sport: string;
  distance: number;
  duration: number;
  language: LANGUAGES;
}) {
  if (isRunningActivity(sport)) {
    const averagePace = distance && duration ? getSpeedInMinsInKm(distance, duration).paceAsNumber : 0;
    return {
      title: MAP_METRICS[language].averagePace,
      metric: `${formatPace(averagePace)} /${MAP_METRICS[language].km}`,
    };
  }

  return {
    title: MAP_METRICS[language].averageSpeed,
    metric: `${getSpeedInKmPerHour(distance, duration).toFixed(1)} ${MAP_METRICS[language].kmh}`,
  };
}

export function formatActivityTrackingDuration(duration: number) {
  if (duration < 3_600_000) return formatDurationMinsSecs(duration).replace(/^0/, '');
  return formatDuration(duration).replace(/^0/, '');
}

export function getLiveLastKmMetric({
  sport,
  split,
  language,
}: {
  sport: string;
  split?: LastKmSplit;
  language: LANGUAGES;
}) {
  if (isRunningActivity(sport)) {
    return formatDurationMinsSecs(split?.lastKilometerDuration ?? 0);
  }

  return `${getSpeedInKmPerHour(1000, split?.lastKilometerDuration ?? 0).toFixed(1)} ${MAP_METRICS[language].kmh}`;
}

export function getLiveTopMetric({
  sport,
  altitude,
  steps,
  language,
}: {
  sport: string;
  altitude: number;
  steps: number;
  language: LANGUAGES;
}) {
  if (isWalkingOrHikingActivity(sport)) {
    return {
      title: MAP_METRICS[language].steps,
      metric: String(steps),
    };
  }

  return {
    title: MAP_METRICS[language].altitude,
    metric: `${Math.round(Math.max(0, altitude))} ${MAP_METRICS[language].m}`,
  };
}
