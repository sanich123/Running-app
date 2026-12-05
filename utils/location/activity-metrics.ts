/**
 * Upper bounds for the four sports available on the tracking screen.
 * They intentionally leave room for a realistic sprint/descent, while
 * filtering the most common GPS jumps.
 */
const MAX_TRACKING_SPEED_KMH = {
  walk: 15,
  run: 30,
  bike: 60,
  hike: 20,
} as const;

const DEFAULT_MAX_TRACKING_SPEED_KMH = MAX_TRACKING_SPEED_KMH.run;
export const MIN_CUSTOM_MAX_TRACKING_SPEED_KMH = 5;
export const MAX_CUSTOM_MAX_TRACKING_SPEED_KMH = 100;
// Let reported fix uncertainty soften the speed check without letting poor fixes hide large jumps.
const MAX_GPS_ACCURACY_DISTANCE_ALLOWANCE_METERS = 15;

export function getCustomMaxTrackingSpeedKmh(value: unknown): number | null {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < MIN_CUSTOM_MAX_TRACKING_SPEED_KMH ||
    value > MAX_CUSTOM_MAX_TRACKING_SPEED_KMH
  ) {
    return null;
  }
  return value;
}

export function getSpeedInMinsInKm(distance: number, time: number) {
  if (!Number.isFinite(distance) || distance <= 0 || !Number.isFinite(time) || time <= 0) {
    return { paceAsNumber: 0, paceAsString: '0.00' };
  }

  const secondsPerKilometer = Math.round(time / 1000 / (distance / 1000));
  const wholeMinutes = Math.floor(secondsPerKilometer / 60);
  const restSeconds = secondsPerKilometer % 60;
  const modifiedSeconds = restSeconds.toString().padStart(2, '0');
  const paceAsString = `${wholeMinutes}.${modifiedSeconds}`;
  const paceAsNumber = Number(paceAsString);

  return { paceAsNumber, paceAsString };
}

export function getSpeedInKmPerHour(distance: number, time: number) {
  if (!distance || !time || time <= 0) {
    return 0;
  }

  return distance / 1000 / (time / 3_600_000);
}

export function getMinimumPlausibleGpsSpeedInKmPerHour(
  distance: number,
  time: number,
  previousAccuracy?: number | null,
  currentAccuracy?: number | null,
) {
  const accuracyAllowance = [previousAccuracy, currentAccuracy].reduce<number>((total, accuracy) => {
    return typeof accuracy === 'number' && Number.isFinite(accuracy) && accuracy > 0 ? total + accuracy : total;
  }, 0);
  const adjustedDistance = Math.max(
    0,
    distance - Math.min(MAX_GPS_ACCURACY_DISTANCE_ALLOWANCE_METERS, accuracyAllowance),
  );

  return getSpeedInKmPerHour(adjustedDistance, time);
}

export function getAverageCadence(steps: number | null | undefined, duration: number) {
  if (!steps || !duration || duration <= 0) return 0;
  return Math.round((steps * 60_000) / duration);
}

export function isWalkingActivity(sport: string) {
  return sport.toLowerCase() === 'walk' || sport.toLowerCase() === 'walking';
}

export function isHikingActivity(sport: string) {
  const normalizedSport = sport.toLowerCase();
  return normalizedSport === 'hike' || normalizedSport === 'hiking';
}

export function isWalkingOrHikingActivity(sport: string) {
  return isWalkingActivity(sport) || isHikingActivity(sport);
}

export function isCyclingActivity(sport: string) {
  const normalizedSport = sport.toLowerCase();
  return normalizedSport === 'bike' || normalizedSport === 'ride' || normalizedSport === 'cycling';
}

export function isRunningActivity(sport: string) {
  const normalizedSport = sport.toLowerCase();
  return normalizedSport === 'run' || normalizedSport === 'running';
}

export function getMaxTrackingSpeedForSport(sport: string, customMaxTrackingSpeedKmh?: unknown) {
  const customMaxSpeed = getCustomMaxTrackingSpeedKmh(customMaxTrackingSpeedKmh);
  if (customMaxSpeed !== null) return customMaxSpeed;

  const normalizedSport = sport.trim().toLowerCase();

  if (isWalkingActivity(normalizedSport)) return MAX_TRACKING_SPEED_KMH.walk;
  if (isCyclingActivity(normalizedSport)) return MAX_TRACKING_SPEED_KMH.bike;
  if (isHikingActivity(normalizedSport)) return MAX_TRACKING_SPEED_KMH.hike;
  if (isRunningActivity(normalizedSport)) return MAX_TRACKING_SPEED_KMH.run;

  return DEFAULT_MAX_TRACKING_SPEED_KMH;
}
