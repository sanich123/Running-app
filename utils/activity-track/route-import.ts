import FitParser from 'fit-file-parser';
import { MAX_RAW_ACTIVITY_LOCATIONS } from '@U/location/const';
import { getDistance, getReducedLocations } from '@U/location/location-geometry';
import type { ActivityLocation } from '@S/card/types';

export interface ImportedRoute {
  title: string;
  locations: ActivityLocation[];
  distanceMeters: number;
  startedAt?: number;
  durationMilliseconds?: number;
}

interface FitPoint {
  position_lat?: unknown;
  position_long?: unknown;
  altitude?: unknown;
  timestamp?: unknown;
}

interface FitSessionSummary {
  total_distance?: unknown;
  total_timer_time?: unknown;
  start_time?: unknown;
}

function parseTimestamp(value: unknown) {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : undefined;
  if (typeof value === 'number' && Number.isFinite(value)) return value < 1_000_000_000_000 ? value * 1000 : value;
  if (typeof value !== 'string' || !value.trim()) return undefined;
  if (/^\d+(?:\.\d+)?$/.test(value.trim())) {
    const timestamp = Number(value);
    return Number.isFinite(timestamp) ? (timestamp < 1_000_000_000_000 ? timestamp * 1000 : timestamp) : undefined;
  }
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : undefined;
}

function parseXmlText(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

function readXmlElement(value: string, name: string) {
  const tag = new RegExp(`<(?:[\\w.-]+:)?${name}\\b[^>]*>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?${name}\\s*>`, 'i');
  const content = value.match(tag)?.[1];
  return content === undefined ? undefined : parseXmlText(content);
}

function readXmlTitle(value: string, fallback: string) {
  return readXmlElement(value, 'name') || fallback;
}

function getFallbackTitle(filename: string) {
  return filename.replace(/\.[^.]+$/, '').trim() || 'Imported route';
}

function getRouteDistance(locations: ActivityLocation[]) {
  return locations.slice(1).reduce((distance, location, index) => {
    const previous = locations[index];
    return previous ? distance + getDistance(previous, location) : distance;
  }, 0);
}

function createImportedRoute(
  title: string,
  locations: ActivityLocation[],
  distanceMeters?: number,
  durationMilliseconds?: number,
): ImportedRoute {
  if (locations.length < 2) throw new Error('The route file must contain at least two valid points');
  const boundedLocations = getReducedLocations(locations, MAX_RAW_ACTIVITY_LOCATIONS);
  const timestamps = boundedLocations
    .map(({ timestamp, coords }) => timestamp ?? coords.timestamp)
    .filter((timestamp): timestamp is number => typeof timestamp === 'number' && Number.isFinite(timestamp));
  const { minimum, maximum } = timestamps.reduce(
    (range, timestamp) => ({
      minimum: Math.min(range.minimum, timestamp),
      maximum: Math.max(range.maximum, timestamp),
    }),
    { minimum: Number.POSITIVE_INFINITY, maximum: Number.NEGATIVE_INFINITY },
  );
  const startedAt = timestamps.length ? minimum : undefined;
  const elapsedMilliseconds = durationMilliseconds ?? (timestamps.length > 1 ? maximum - minimum : undefined);

  return {
    title,
    locations: boundedLocations,
    distanceMeters: distanceMeters ?? getRouteDistance(boundedLocations),
    ...(startedAt === undefined ? {} : { startedAt }),
    ...(elapsedMilliseconds === undefined ? {} : { durationMilliseconds: elapsedMilliseconds }),
  };
}

function isValidCoordinate(latitude: number, longitude: number) {
  return (
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180
  );
}

function parseGpxLocations(contents: string) {
  const locations: ActivityLocation[] = [];
  const pointPattern = /<(?:[\w.-]+:)?(trkpt|rtept)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:[\w.-]+:)?\1\s*>)/gi;
  for (const match of contents.matchAll(pointPattern)) {
    const [, , attributes = '', pointContents = ''] = match;
    const latitude = Number(attributes.match(/\blat\s*=\s*["']([^"']+)["']/i)?.[1]);
    const longitude = Number(attributes.match(/\blon\s*=\s*["']([^"']+)["']/i)?.[1]);
    if (!isValidCoordinate(latitude, longitude)) continue;
    const altitudeText = readXmlElement(pointContents, 'ele');
    const altitude = altitudeText === undefined ? undefined : Number(altitudeText);
    const timestamp = parseTimestamp(readXmlElement(pointContents, 'time'));
    locations.push({
      coords: {
        latitude,
        longitude,
        ...(altitude !== undefined && Number.isFinite(altitude) ? { altitude } : {}),
        ...(timestamp === undefined ? {} : { timestamp }),
      },
      ...(timestamp === undefined ? {} : { timestamp }),
    });
  }
  return locations;
}

function parseTcxLocations(contents: string) {
  const locations: ActivityLocation[] = [];
  const pointPattern = /<(?:[\w.-]+:)?Trackpoint\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?Trackpoint\s*>/gi;
  for (const [, pointContents = ''] of contents.matchAll(pointPattern)) {
    const position = pointContents.match(/<(?:[\w.-]+:)?Position\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?Position\s*>/i)?.[1];
    if (!position) continue;
    const latitude = Number(readXmlElement(position, 'LatitudeDegrees'));
    const longitude = Number(readXmlElement(position, 'LongitudeDegrees'));
    if (!isValidCoordinate(latitude, longitude)) continue;
    const altitudeText = readXmlElement(pointContents, 'AltitudeMeters');
    const altitude = altitudeText === undefined ? undefined : Number(altitudeText);
    const timestamp = parseTimestamp(readXmlElement(pointContents, 'Time'));
    locations.push({
      coords: {
        latitude,
        longitude,
        ...(altitude !== undefined && Number.isFinite(altitude) ? { altitude } : {}),
        ...(timestamp === undefined ? {} : { timestamp }),
      },
      ...(timestamp === undefined ? {} : { timestamp }),
    });
  }
  return locations;
}

type GeoJsonObject = Record<string, unknown>;

function getGeoJsonTimes(properties: unknown) {
  if (typeof properties !== 'object' || properties === null || Array.isArray(properties)) return [];
  const { coordTimes, times, time } = properties as GeoJsonObject;
  const value = Array.isArray(coordTimes) ? coordTimes : Array.isArray(times) ? times : Array.isArray(time) ? time : [];
  return value;
}

function appendGeoJsonGeometry(geometry: unknown, properties: unknown, locations: ActivityLocation[]) {
  if (typeof geometry !== 'object' || geometry === null || Array.isArray(geometry)) return;
  const geometryObject = geometry as GeoJsonObject;
  const { type, coordinates } = geometryObject;
  if (type === 'GeometryCollection' && Array.isArray(geometryObject.geometries)) {
    geometryObject.geometries.forEach((childGeometry) => appendGeoJsonGeometry(childGeometry, properties, locations));
    return;
  }
  const lines = type === 'LineString' ? [coordinates] : type === 'MultiLineString' ? coordinates : [];
  if (!Array.isArray(lines)) return;
  const times = getGeoJsonTimes(properties);
  let pointIndex = 0;
  for (const line of lines) {
    if (!Array.isArray(line)) continue;
    for (const coordinate of line) {
      if (!Array.isArray(coordinate)) continue;
      const [longitudeValue, latitudeValue, altitudeValue] = coordinate;
      const latitude = Number(latitudeValue);
      const longitude = Number(longitudeValue);
      if (!isValidCoordinate(latitude, longitude)) continue;
      const altitude = altitudeValue === undefined || altitudeValue === null ? undefined : Number(altitudeValue);
      const timestamp = parseTimestamp(times[pointIndex]);
      pointIndex += 1;
      locations.push({
        coords: {
          latitude,
          longitude,
          ...(altitude !== undefined && Number.isFinite(altitude) ? { altitude } : {}),
          ...(timestamp === undefined ? {} : { timestamp }),
        },
        ...(timestamp === undefined ? {} : { timestamp }),
      });
    }
  }
}

function parseGeoJsonLocations(contents: string) {
  const geoJson: unknown = JSON.parse(contents.replace(/^\uFEFF/, ''));
  if (typeof geoJson !== 'object' || geoJson === null || Array.isArray(geoJson)) return [];
  const root = geoJson as GeoJsonObject;
  const locations: ActivityLocation[] = [];
  if (root.type === 'FeatureCollection' && Array.isArray(root.features)) {
    root.features.forEach((feature) => {
      if (typeof feature === 'object' && feature !== null && !Array.isArray(feature)) {
        const geoJsonFeature = feature as GeoJsonObject;
        appendGeoJsonGeometry(geoJsonFeature.geometry, geoJsonFeature.properties, locations);
      }
    });
  } else if (root.type === 'Feature') {
    appendGeoJsonGeometry(root.geometry, root.properties, locations);
  } else {
    appendGeoJsonGeometry(root, undefined, locations);
  }
  return locations;
}

export function parseImportedRoute(filename: string, contents: string): ImportedRoute {
  const extension = filename.split('.').at(-1)?.toLowerCase();
  const title = getFallbackTitle(filename);
  if (extension === 'gpx') return createImportedRoute(readXmlTitle(contents, title), parseGpxLocations(contents));
  if (extension === 'kml') {
    const locations: ActivityLocation[] = [];
    const coordinateBlocks = contents.matchAll(
      /<(?:[\w.-]+:)?coordinates\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?coordinates\s*>/gi,
    );
    for (const [, block = ''] of coordinateBlocks) {
      for (const coordinate of parseXmlText(block).split(/\s+/)) {
        const [longitudeText, latitudeText, altitudeText] = coordinate.split(',');
        const latitude = Number(latitudeText);
        const longitude = Number(longitudeText);
        if (!isValidCoordinate(latitude, longitude)) continue;
        const altitude = altitudeText === undefined || altitudeText === '' ? undefined : Number(altitudeText);
        locations.push({
          coords: {
            latitude,
            longitude,
            ...(altitude !== undefined && Number.isFinite(altitude) ? { altitude } : {}),
          },
        });
      }
    }
    return createImportedRoute(readXmlTitle(contents, title), locations);
  }
  throw new Error('Choose a GPX or KML route file');
}

export function parseImportedActivityRoute(filename: string, contents: string): ImportedRoute {
  const extension = filename.split('.').at(-1)?.toLowerCase();
  const title = getFallbackTitle(filename);
  if (extension === 'tcx') return createImportedRoute(readXmlTitle(contents, title), parseTcxLocations(contents));
  if (extension === 'geojson') {
    const geoJson: unknown = JSON.parse(contents.replace(/^\uFEFF/, ''));
    const geoJsonTitle =
      typeof geoJson === 'object' && geoJson !== null && 'name' in geoJson && typeof geoJson.name === 'string'
        ? geoJson.name
        : title;
    return createImportedRoute(geoJsonTitle, parseGeoJsonLocations(contents));
  }
  if (extension === 'gpx' || extension === 'kml') return parseImportedRoute(filename, contents);
  throw new Error('Choose a GPX, TCX, FIT, KML, or GeoJSON route file');
}

export async function parseImportedFitRoute(filename: string, contents: ArrayBuffer): Promise<ImportedRoute> {
  const fitData = await new FitParser({ lengthUnit: 'm', mode: 'list' }).parseAsync(contents);
  const records = [...(fitData.records ?? []), ...(fitData.course_points ?? [])] as FitPoint[];
  const locations = records.flatMap(({ position_lat, position_long, altitude, timestamp }) => {
    const latitude = typeof position_lat === 'number' ? position_lat : Number.NaN;
    const longitude = typeof position_long === 'number' ? position_long : Number.NaN;
    if (!isValidCoordinate(latitude, longitude)) return [];
    const parsedTimestamp = parseTimestamp(timestamp);
    return [
      {
        coords: {
          latitude,
          longitude,
          ...(typeof altitude === 'number' && Number.isFinite(altitude) ? { altitude } : {}),
          ...(parsedTimestamp === undefined ? {} : { timestamp: parsedTimestamp }),
        },
        ...(parsedTimestamp === undefined ? {} : { timestamp: parsedTimestamp }),
      },
    ];
  });
  const session = fitData.sessions?.[0] as unknown as FitSessionSummary | undefined;
  const sessionDistance =
    typeof session?.total_distance === 'number' && session.total_distance > 0 ? session.total_distance : undefined;
  const sessionDuration = typeof session?.total_timer_time === 'number' ? session.total_timer_time * 1000 : undefined;
  const startedAt = parseTimestamp(session?.start_time);
  const route = createImportedRoute(getFallbackTitle(filename), locations, sessionDistance, sessionDuration);
  return {
    ...route,
    ...(route.startedAt === undefined && startedAt !== undefined ? { startedAt } : {}),
  };
}
