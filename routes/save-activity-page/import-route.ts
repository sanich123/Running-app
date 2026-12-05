import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { parseImportedActivityRoute, parseImportedFitRoute } from '@U/activity-track/route-import';
import { appendLocationToJournal, createLocationJournal, removeLocationJournal } from '@U/location/location-journal';
import type { LocationObject } from 'expo-location';

export const UNSUPPORTED_ACTIVITY_ROUTE_FORMAT = 'unsupported-activity-route-format';

export interface ImportedActivityRouteDraft {
  routeJournalId: string;
  pointCount: number;
  distanceMeters: number;
  startedAt?: number;
  durationMilliseconds?: number;
}

const SUPPORTED_ROUTE_EXTENSIONS = new Set(['gpx', 'tcx', 'fit', 'kml', 'geojson']);

export async function pickManualActivityRoute(): Promise<ImportedActivityRouteDraft | null> {
  const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, type: '*/*' });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;

  const extension = asset.name.split('.').at(-1)?.toLowerCase() ?? '';
  if (!SUPPORTED_ROUTE_EXTENSIONS.has(extension)) throw new Error(UNSUPPORTED_ACTIVITY_ROUTE_FORMAT);

  const file = new File(asset.uri);
  const imported =
    extension === 'fit'
      ? await parseImportedFitRoute(asset.name, await file.arrayBuffer())
      : parseImportedActivityRoute(asset.name, await file.text());
  const { locations } = imported;
  const routeJournalId = createLocationJournal({ activate: false });
  let previousTimestamp: number | null = null;

  try {
    for (const [index, location] of locations.entries()) {
      const sourceTimestamp = location.timestamp ?? location.coords.timestamp;
      const fallbackTimestamp = (imported.startedAt ?? Date.now()) + index * 1000;
      const timestamp: number =
        typeof sourceTimestamp === 'number' && Number.isFinite(sourceTimestamp)
          ? previousTimestamp !== null && sourceTimestamp <= previousTimestamp
            ? previousTimestamp + 1
            : sourceTimestamp
          : previousTimestamp === null
            ? fallbackTimestamp
            : previousTimestamp + 1000;
      const journalLocation: LocationObject = {
        timestamp,
        coords: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          altitude: location.coords.altitude ?? null,
          accuracy: location.coords.accuracy ?? null,
          altitudeAccuracy: location.coords.altitudeAccuracy ?? null,
          heading: location.coords.heading ?? null,
          speed: location.coords.speed ?? null,
        },
        ...(location.mocked === true || location.coords.mocked === true ? { mocked: true } : {}),
      };
      if (!appendLocationToJournal(routeJournalId, journalLocation)) {
        throw new Error('The route file has too many points to import');
      }
      previousTimestamp = timestamp;
    }
  } catch (error) {
    removeLocationJournal(routeJournalId);
    throw error;
  }

  return {
    routeJournalId,
    pointCount: locations.length,
    distanceMeters: imported.distanceMeters,
    ...(imported.startedAt === undefined ? {} : { startedAt: imported.startedAt }),
    ...(imported.durationMilliseconds === undefined ? {} : { durationMilliseconds: imported.durationMilliseconds }),
  };
}
