import { FitBaseType, FitEncoder } from 'fit-file-parser/encoder';
import { getLocationJournalProgress, readLocationJournal, removeLocationJournal } from '@U/location/location-journal';
import { pickManualActivityRoute, UNSUPPORTED_ACTIVITY_ROUTE_FORMAT } from './import-route';

const mockGetDocumentAsync = jest.fn();
const mockReadFileText = jest.fn();
const mockReadFileArrayBuffer = jest.fn();

jest.mock('expo-document-picker', () => ({ getDocumentAsync: (...args: unknown[]) => mockGetDocumentAsync(...args) }));
jest.mock('expo-file-system', () => ({
  File: class {
    text() {
      return mockReadFileText();
    }

    arrayBuffer() {
      return mockReadFileArrayBuffer();
    }
  },
}));

function createFitRoute() {
  const encoder = new FitEncoder();
  const startTimestamp = FitEncoder.toFitTimestamp(new Date('2025-06-30T22:17:10.000Z'));
  const toSemicircles = (degrees: number) => Math.round((degrees / 180) * 2 ** 31);
  for (const [offset, latitude, longitude] of [
    [0, 55.7, 37.6],
    [60, 55.8, 37.7],
  ]) {
    encoder.writeMessage(20, [
      { number: 253, size: 4, baseType: FitBaseType.Uint32, value: startTimestamp + offset },
      { number: 0, size: 4, baseType: FitBaseType.Sint32, value: toSemicircles(latitude) },
      { number: 1, size: 4, baseType: FitBaseType.Sint32, value: toSemicircles(longitude) },
    ]);
  }
  const bytes = encoder.close();
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

describe('pickManualActivityRoute', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('imports a selected GPX into a separate location journal', async () => {
    mockGetDocumentAsync.mockResolvedValue({
      canceled: false,
      assets: [{ name: 'morning.gpx', uri: 'file:///routes/morning.gpx' }],
    });
    mockReadFileText.mockResolvedValue(
      '<gpx><trkpt lat="55.7" lon="37.6"><time>2025-06-30T22:17:10Z</time></trkpt>' +
        '<trkpt lat="55.8" lon="37.7"><time>2025-06-30T22:18:10Z</time></trkpt></gpx>',
    );

    const imported = await pickManualActivityRoute();

    expect(mockGetDocumentAsync).toHaveBeenCalledWith({ copyToCacheDirectory: true, type: '*/*' });
    expect(mockReadFileText).toHaveBeenCalledTimes(1);
    expect(imported).toMatchObject({
      pointCount: 2,
      startedAt: Date.parse('2025-06-30T22:17:10Z'),
      durationMilliseconds: 60_000,
    });
    expect(imported?.distanceMeters).toBeGreaterThan(0);
    expect(getLocationJournalProgress(imported!.routeJournalId)).toMatchObject({ pointCount: 2 });
    expect(readLocationJournal(imported!.routeJournalId)?.locations[0].timestamp).toBe(
      Date.parse('2025-06-30T22:17:10Z'),
    );
    removeLocationJournal(imported!.routeJournalId);
  });

  it('reads FIT files as binary and stores their decoded route points', async () => {
    mockGetDocumentAsync.mockResolvedValue({
      canceled: false,
      assets: [{ name: 'activity.fit', uri: 'file:///routes/activity.fit' }],
    });
    mockReadFileArrayBuffer.mockResolvedValue(createFitRoute());

    const imported = await pickManualActivityRoute();

    expect(mockReadFileArrayBuffer).toHaveBeenCalledTimes(1);
    expect(mockReadFileText).not.toHaveBeenCalled();
    expect(imported).toMatchObject({ pointCount: 2, durationMilliseconds: 60_000 });
    expect(getLocationJournalProgress(imported!.routeJournalId)).toMatchObject({ pointCount: 2 });
    removeLocationJournal(imported!.routeJournalId);
  });

  it('fills missing or repeated timestamps so imported journal points remain ordered', async () => {
    mockGetDocumentAsync.mockResolvedValue({
      canceled: false,
      assets: [{ name: 'route.tcx', uri: 'file:///routes/route.tcx' }],
    });
    mockReadFileText.mockResolvedValue(
      '<TrainingCenterDatabase><Track>' +
        '<Trackpoint><Position><LatitudeDegrees>55.7</LatitudeDegrees><LongitudeDegrees>37.6</LongitudeDegrees></Position><Time>1751321830</Time></Trackpoint>' +
        '<Trackpoint><Position><LatitudeDegrees>55.8</LatitudeDegrees><LongitudeDegrees>37.7</LongitudeDegrees></Position><Time>1751321830</Time></Trackpoint>' +
        '<Trackpoint><Position><LatitudeDegrees>55.9</LatitudeDegrees><LongitudeDegrees>37.8</LongitudeDegrees></Position></Trackpoint>' +
        '</Track></TrainingCenterDatabase>',
    );

    const imported = await pickManualActivityRoute();
    const timestamps = readLocationJournal(imported!.routeJournalId)?.locations.map(({ timestamp }) => timestamp);

    expect(timestamps).toEqual([1_751_321_830_000, 1_751_321_830_001, 1_751_321_831_001]);
    expect(timestamps?.[0]).toBeLessThan(timestamps?.[1] ?? 0);
    expect(timestamps?.[1]).toBeLessThan(timestamps?.[2] ?? 0);
    removeLocationJournal(imported!.routeJournalId);
  });

  it('returns no route when the picker is cancelled or has no asset', async () => {
    mockGetDocumentAsync.mockResolvedValueOnce({ canceled: true, assets: [] }).mockResolvedValueOnce({
      canceled: false,
      assets: [],
    });

    await expect(pickManualActivityRoute()).resolves.toBeNull();
    await expect(pickManualActivityRoute()).resolves.toBeNull();
    expect(mockReadFileText).not.toHaveBeenCalled();
    expect(mockReadFileArrayBuffer).not.toHaveBeenCalled();
  });

  it('rejects unsupported file types before reading the file', async () => {
    mockGetDocumentAsync.mockResolvedValue({
      canceled: false,
      assets: [{ name: 'route.zip', uri: 'file:///routes/route.zip' }],
    });

    await expect(pickManualActivityRoute()).rejects.toThrow(UNSUPPORTED_ACTIVITY_ROUTE_FORMAT);
    expect(mockReadFileText).not.toHaveBeenCalled();
    expect(mockReadFileArrayBuffer).not.toHaveBeenCalled();
  });
});
