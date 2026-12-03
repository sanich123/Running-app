import * as Crypto from 'expo-crypto';
import { getDistance } from '@U/location/location-geometry';
import type {
  NavigationGuidanceCache,
  NavigationGuidanceCosting,
  NavigationGuidanceCue,
  NavigationGuidanceLanguage,
} from './navigation-guidance-types';
import type { ActivityLocation } from '@S/card/types';

const DEGREES_TO_RADIANS = Math.PI / 180;
const EARTH_RADIUS_METERS = 6_371_008.8;
const MAX_MATCH_DISTANCE_METERS = 125;
const GEOMETRY_TURN_SAMPLE_METERS = 12;
const GEOMETRY_TURN_ANGLE_DEGREES = 48;
const GEOMETRY_MIN_TURN_GAP_METERS = 100;

interface ValhallaManeuver {
  type: number;
  beginShapeIndex: number;
  instruction: string;
  voiceInstruction: string;
}

interface ValhallaLeg {
  shape: string;
  maneuvers: ValhallaManeuver[];
}

interface RouteProjection {
  coordinate: [number, number];
  distanceAlongRouteMeters: number;
  distanceFromRouteMeters: number;
  segmentIndex: number;
}

function getValidCoordinates({ coords }: ActivityLocation) {
  const { latitude, longitude } = coords;
  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }
  return { latitude, longitude };
}

function getLongitudeDeltaDegrees(longitude: number, referenceLongitude: number) {
  return ((longitude - referenceLongitude + 540) % 360) - 180;
}

function getRouteCumulativeDistances(route: ActivityLocation[]) {
  const distances = [0];
  for (let index = 1; index < route.length; index += 1) {
    const previous = route[index - 1];
    const current = route[index];
    distances.push((distances[index - 1] ?? 0) + (previous && current ? getDistance(previous, current) : 0));
  }
  return distances;
}

function getBearing(from: ActivityLocation, to: ActivityLocation) {
  const fromCoordinates = getValidCoordinates(from);
  const toCoordinates = getValidCoordinates(to);
  if (!fromCoordinates || !toCoordinates) return null;

  const fromLatitude = fromCoordinates.latitude * DEGREES_TO_RADIANS;
  const toLatitude = toCoordinates.latitude * DEGREES_TO_RADIANS;
  const longitudeDelta =
    getLongitudeDeltaDegrees(toCoordinates.longitude, fromCoordinates.longitude) * DEGREES_TO_RADIANS;
  const y = Math.sin(longitudeDelta) * Math.cos(toLatitude);
  const x =
    Math.cos(fromLatitude) * Math.sin(toLatitude) -
    Math.sin(fromLatitude) * Math.cos(toLatitude) * Math.cos(longitudeDelta);
  return (Math.atan2(y, x) / DEGREES_TO_RADIANS + 360) % 360;
}

function getTurnDirection(turnDegrees: number): NavigationGuidanceCue['direction'] | null {
  if (turnDegrees >= 0) return 'right';
  return 'left';
}

function getTurnInstruction(direction: NavigationGuidanceCue['direction'], language: NavigationGuidanceLanguage) {
  if (language === 'en-US') {
    return direction === 'left' ? 'Turn left along the route.' : 'Turn right along the route.';
  }
  return direction === 'left' ? 'Поворот налево по маршруту.' : 'Поворот направо по маршруту.';
}

function getRouteProjection(
  pointCoordinates: { latitude: number; longitude: number },
  route: ActivityLocation[],
  cumulativeDistances: number[],
  startIndex: number,
): RouteProjection | null {
  const referenceLatitudeRadians = pointCoordinates.latitude * DEGREES_TO_RADIANS;
  const metersPerLongitudeRadian = EARTH_RADIUS_METERS * Math.cos(referenceLatitudeRadians);
  const project = ({ latitude, longitude }: { latitude: number; longitude: number }) => ({
    x: getLongitudeDeltaDegrees(longitude, pointCoordinates.longitude) * DEGREES_TO_RADIANS * metersPerLongitudeRadian,
    y: (latitude - pointCoordinates.latitude) * DEGREES_TO_RADIANS * EARTH_RADIUS_METERS,
  });

  let closest: RouteProjection | null = null;
  for (let index = Math.max(1, startIndex); index < route.length; index += 1) {
    const previous = route[index - 1];
    const current = route[index];
    if (!previous || !current) continue;
    const previousCoordinates = getValidCoordinates(previous);
    const currentCoordinates = getValidCoordinates(current);
    if (!previousCoordinates || !currentCoordinates) continue;

    const start = project(previousCoordinates);
    const end = project(currentCoordinates);
    const segmentX = end.x - start.x;
    const segmentY = end.y - start.y;
    const segmentLengthSquared = segmentX * segmentX + segmentY * segmentY;
    const fraction =
      segmentLengthSquared === 0
        ? 0
        : Math.max(0, Math.min(1, -(start.x * segmentX + start.y * segmentY) / segmentLengthSquared));
    const projectedX = start.x + fraction * segmentX;
    const projectedY = start.y + fraction * segmentY;
    const distanceFromRouteMeters = Math.hypot(projectedX, projectedY);
    if (closest && distanceFromRouteMeters >= closest.distanceFromRouteMeters) continue;

    const longitudeDelta = getLongitudeDeltaDegrees(currentCoordinates.longitude, previousCoordinates.longitude);
    const segmentLength = Math.sqrt(segmentLengthSquared);
    closest = {
      coordinate: [
        ((previousCoordinates.longitude + longitudeDelta * fraction + 540) % 360) - 180,
        previousCoordinates.latitude + (currentCoordinates.latitude - previousCoordinates.latitude) * fraction,
      ],
      distanceAlongRouteMeters: (cumulativeDistances[index - 1] ?? 0) + segmentLength * fraction,
      distanceFromRouteMeters,
      segmentIndex: index,
    };
  }
  return closest;
}

function decodePolyline6(encodedShape: string) {
  const coordinates: [number, number][] = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;

  while (index < encodedShape.length) {
    let result = 0;
    let shift = 0;
    let byte = 0;
    do {
      if (index >= encodedShape.length) return [];
      byte = encodedShape.charCodeAt(index++) - 63;
      if (byte < 0 || byte > 63) return [];
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    latitude += result & 1 ? ~(result >> 1) : result >> 1;

    result = 0;
    shift = 0;
    do {
      if (index >= encodedShape.length) return [];
      byte = encodedShape.charCodeAt(index++) - 63;
      if (byte < 0 || byte > 63) return [];
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    longitude += result & 1 ? ~(result >> 1) : result >> 1;
    coordinates.push([longitude / 1_000_000, latitude / 1_000_000]);
  }

  return coordinates;
}

function getValhallaDirection(type: number): NavigationGuidanceCue['direction'] {
  if (type === 26 || type === 27) return 'roundabout';
  if ([9, 10, 11, 12, 18, 20, 23, 37].includes(type)) return 'right';
  if ([13, 14, 15, 16, 19, 21, 24, 38].includes(type)) return 'left';
  return 'straight';
}

export async function createNavigationRouteFingerprint(route: ActivityLocation[]) {
  const shape = route.map(({ coords }) => `${coords.latitude.toFixed(6)},${coords.longitude.toFixed(6)}`).join(';');
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, shape);
}

export function isNavigationGuidanceCache(
  value: unknown,
  fingerprint: string,
  costing: NavigationGuidanceCosting,
  language: NavigationGuidanceLanguage,
): value is NavigationGuidanceCache {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const cache = value as Partial<NavigationGuidanceCache>;
  return (
    cache.fingerprint === fingerprint &&
    cache.costing === costing &&
    cache.language === language &&
    Array.isArray(cache.cues) &&
    cache.cues.every(
      (cue) =>
        typeof cue.id === 'string' &&
        Array.isArray(cue.coordinate) &&
        cue.coordinate.length === 2 &&
        cue.coordinate.every((coordinate) => typeof coordinate === 'number' && Number.isFinite(coordinate)) &&
        typeof cue.distanceAlongRouteMeters === 'number' &&
        Number.isFinite(cue.distanceAlongRouteMeters) &&
        ['left', 'right', 'straight', 'roundabout'].includes(cue.direction) &&
        typeof cue.instruction === 'string' &&
        typeof cue.voiceInstruction === 'string' &&
        ['geometry', 'valhalla'].includes(cue.source),
    )
  );
}

export function createGeometricNavigationCues(
  route: ActivityLocation[],
  language: NavigationGuidanceLanguage,
): NavigationGuidanceCue[] {
  if (route.length < 3) return [];
  const cumulativeDistances = getRouteCumulativeDistances(route);
  const cues: NavigationGuidanceCue[] = [];
  let previousCueDistance = Number.NEGATIVE_INFINITY;
  let beforeIndex = 0;
  let afterIndex = 2;

  for (let index = 1; index < route.length - 1; index += 1) {
    const currentDistance = cumulativeDistances[index] ?? 0;
    while (
      beforeIndex < index - 1 &&
      currentDistance - (cumulativeDistances[beforeIndex] ?? 0) >= GEOMETRY_TURN_SAMPLE_METERS
    ) {
      beforeIndex += 1;
    }
    while (
      afterIndex < route.length - 1 &&
      (cumulativeDistances[afterIndex] ?? 0) - currentDistance < GEOMETRY_TURN_SAMPLE_METERS
    ) {
      afterIndex += 1;
    }
    const before = route[beforeIndex];
    const current = route[index];
    const after = route[afterIndex];
    if (!before || !current || !after) continue;
    if (
      currentDistance - (cumulativeDistances[beforeIndex] ?? 0) < GEOMETRY_TURN_SAMPLE_METERS ||
      (cumulativeDistances[afterIndex] ?? 0) - currentDistance < GEOMETRY_TURN_SAMPLE_METERS
    ) {
      continue;
    }

    const incomingBearing = getBearing(before, current);
    const outgoingBearing = getBearing(current, after);
    if (incomingBearing === null || outgoingBearing === null) continue;
    const turnDegrees = ((outgoingBearing - incomingBearing + 540) % 360) - 180;
    if (
      Math.abs(turnDegrees) < GEOMETRY_TURN_ANGLE_DEGREES ||
      Math.abs(turnDegrees) > 160 ||
      currentDistance - previousCueDistance < GEOMETRY_MIN_TURN_GAP_METERS
    ) {
      continue;
    }

    const direction = getTurnDirection(turnDegrees);
    if (!direction) continue;
    cues.push({
      id: `geometry-${index}`,
      coordinate: [current.coords.longitude, current.coords.latitude],
      distanceAlongRouteMeters: currentDistance,
      direction,
      instruction: getTurnInstruction(direction, language),
      voiceInstruction: getTurnInstruction(direction, language),
      source: 'geometry',
    });
    previousCueDistance = currentDistance;
  }
  return cues;
}

export function createValhallaNavigationCues(legs: ValhallaLeg[], route: ActivityLocation[]) {
  if (route.length < 2) return [];
  const cumulativeDistances = getRouteCumulativeDistances(route);
  const cues: NavigationGuidanceCue[] = [];
  let minimumSegmentIndex = 1;

  legs.forEach(({ shape, maneuvers }, legIndex) => {
    const matchedCoordinates = decodePolyline6(shape);
    maneuvers.forEach(({ type, beginShapeIndex, instruction, voiceInstruction }, maneuverIndex) => {
      if ([0, 1, 2, 3, 4, 5, 6].includes(type)) return;
      const matchedCoordinate = matchedCoordinates[beginShapeIndex];
      if (!matchedCoordinate) return;
      const [longitude, latitude] = matchedCoordinate;
      const projection = getRouteProjection({ latitude, longitude }, route, cumulativeDistances, minimumSegmentIndex);
      if (!projection || projection.distanceFromRouteMeters > MAX_MATCH_DISTANCE_METERS) return;

      minimumSegmentIndex = projection.segmentIndex;
      cues.push({
        id: `valhalla-${legIndex}-${maneuverIndex}`,
        coordinate: projection.coordinate,
        distanceAlongRouteMeters: projection.distanceAlongRouteMeters,
        direction: getValhallaDirection(type),
        instruction,
        voiceInstruction,
        source: 'valhalla',
      });
    });
  });
  return cues;
}

export function getNavigationProgressMeters(position: ActivityLocation, route: ActivityLocation[]) {
  const positionCoordinates = getValidCoordinates(position);
  if (!positionCoordinates || route.length < 2) return null;
  const projection = getRouteProjection(positionCoordinates, route, getRouteCumulativeDistances(route), 1);
  return projection?.distanceAlongRouteMeters ?? null;
}
