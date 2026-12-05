import { FitBaseType, FitEncoder } from 'fit-file-parser/encoder';
import { parseImportedActivityRoute, parseImportedFitRoute, parseImportedRoute } from './route-import';

const fitStart = new Date('2025-06-30T22:17:10.000Z');

function toFitSemicircles(degrees: number) {
  return Math.round((degrees / 180) * 2 ** 31);
}

function createFitRoute() {
  const encoder = new FitEncoder();
  const startTimestamp = FitEncoder.toFitTimestamp(fitStart);
  for (const [offset, latitude, longitude] of [
    [0, 55.7, 37.6],
    [60, 55.8, 37.7],
  ]) {
    encoder.writeMessage(20, [
      { number: 253, size: 4, baseType: FitBaseType.Uint32, value: startTimestamp + offset },
      { number: 0, size: 4, baseType: FitBaseType.Sint32, value: toFitSemicircles(latitude) },
      { number: 1, size: 4, baseType: FitBaseType.Sint32, value: toFitSemicircles(longitude) },
      { number: 2, size: 2, baseType: FitBaseType.Uint16, value: 3250 },
    ]);
  }
  encoder.writeMessage(18, [
    { number: 2, size: 4, baseType: FitBaseType.Uint32, value: startTimestamp },
    { number: 8, size: 4, baseType: FitBaseType.Uint32, value: 90_000_000 },
    { number: 9, size: 4, baseType: FitBaseType.Uint32, value: 10_864_000 },
  ]);
  const bytes = encoder.close();
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function createFitRouteWithSessionStartOnly() {
  const encoder = new FitEncoder();
  const startTimestamp = FitEncoder.toFitTimestamp(fitStart);
  for (const [latitude, longitude] of [
    [55.7, 37.6],
    [55.8, 37.7],
    [95, 37.8],
  ]) {
    encoder.writeMessage(20, [
      { number: 0, size: 4, baseType: FitBaseType.Sint32, value: toFitSemicircles(latitude) },
      { number: 1, size: 4, baseType: FitBaseType.Sint32, value: toFitSemicircles(longitude) },
    ]);
  }
  encoder.writeMessage(18, [{ number: 2, size: 4, baseType: FitBaseType.Uint32, value: startTimestamp }]);
  const bytes = encoder.close();
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

describe('parse imported route', () => {
  it('reads GPX track points, title, elevation and timestamps', () => {
    const route = parseImportedRoute(
      'morning.gpx',
      '<gpx><trk><name>Morning &amp; run</name><trkseg><trkpt lat="55.7" lon="37.6"><ele>150</ele><time>2026-10-29T06:00:00.000Z</time></trkpt><trkpt lat="55.8" lon="37.7"/></trkseg></trk></gpx>',
    );

    expect(route.title).toBe('Morning & run');
    expect(route.locations).toEqual([
      {
        coords: { latitude: 55.7, longitude: 37.6, altitude: 150, timestamp: Date.parse('2026-10-29T06:00:00.000Z') },
        timestamp: Date.parse('2026-10-29T06:00:00.000Z'),
      },
      { coords: { latitude: 55.8, longitude: 37.7 } },
    ]);
  });

  it('reads coordinates from a KML route and falls back to the filename', () => {
    const route = parseImportedRoute(
      'park-loop.kml',
      '<kml><LineString><coordinates>37.6,55.7,140 37.7,55.8,145</coordinates></LineString></kml>',
    );

    expect(route.title).toBe('park-loop');
    expect(route.locations.map(({ coords }) => coords)).toEqual([
      { longitude: 37.6, latitude: 55.7, altitude: 140 },
      { longitude: 37.7, latitude: 55.8, altitude: 145 },
    ]);
  });

  it('rejects unsupported files and routes without two valid points', () => {
    expect(() => parseImportedRoute('route.json', '[]')).toThrow('Choose a GPX or KML route file');
    expect(() => parseImportedRoute('route.gpx', '<gpx><trkpt lat="55.7" lon="37.6"/></gpx>')).toThrow(
      'The route file must contain at least two valid points',
    );
  });

  it('reads TCX trackpoints, filters invalid coordinates, and derives route timing', () => {
    const route = parseImportedActivityRoute(
      'morning.tcx',
      '<TrainingCenterDatabase><Activities><Activity><Name>Trail run</Name><Lap><Track>' +
        '<Trackpoint><Time>not-a-date</Time></Trackpoint>' +
        '<Trackpoint><Position><LatitudeDegrees>95</LatitudeDegrees><LongitudeDegrees>37</LongitudeDegrees></Position></Trackpoint>' +
        '<Trackpoint><Position><LatitudeDegrees>55.7</LatitudeDegrees><LongitudeDegrees>37.6</LongitudeDegrees></Position><AltitudeMeters>150</AltitudeMeters><Time>2025-06-30T22:17:10Z</Time></Trackpoint>' +
        '<Trackpoint><Position><LatitudeDegrees>55.8</LatitudeDegrees><LongitudeDegrees>37.7</LongitudeDegrees></Position><AltitudeMeters>invalid</AltitudeMeters><Time>1751321890</Time></Trackpoint>' +
        '</Track></Lap></Activity></Activities></TrainingCenterDatabase>',
    );

    expect(route.title).toBe('Trail run');
    expect(route.locations).toHaveLength(2);
    expect(route.locations[0].coords).toMatchObject({ latitude: 55.7, longitude: 37.6, altitude: 150 });
    expect(route.locations[1].coords).toMatchObject({ latitude: 55.8, longitude: 37.7 });
    expect(route.startedAt).toBe(Date.parse('2025-06-30T22:17:10Z'));
    expect(route.durationMilliseconds).toBe(60_000);
  });

  it('reads GeoJSON line and geometry collections with coordinate timestamps', () => {
    const route = parseImportedActivityRoute(
      'route.geojson',
      JSON.stringify({
        type: 'FeatureCollection',
        name: 'GeoJSON loop',
        features: [
          null,
          {
            type: 'Feature',
            properties: { coordTimes: [1_751_321_830, '2025-06-30T22:17:11.000Z', 'invalid-time'] },
            geometry: {
              type: 'GeometryCollection',
              geometries: [
                {
                  type: 'MultiLineString',
                  coordinates: [
                    [
                      [37.6, 55.7, 150],
                      [37.7, 55.8, null],
                    ],
                    [
                      [181, 55.9],
                      [37.8, 55.9, 'bad-altitude'],
                    ],
                  ],
                },
                { type: 'Point', coordinates: [37.9, 56] },
              ],
            },
          },
        ],
      }),
    );

    expect(route.title).toBe('GeoJSON loop');
    expect(route.locations).toHaveLength(3);
    expect(route.locations[0].coords).toMatchObject({ latitude: 55.7, longitude: 37.6, altitude: 150 });
    expect(route.locations[1].coords).toEqual({
      latitude: 55.8,
      longitude: 37.7,
      timestamp: Date.parse('2025-06-30T22:17:11.000Z'),
    });
    expect(route.locations[2].coords).toEqual({ latitude: 55.9, longitude: 37.8 });
    expect(route.startedAt).toBe(1_751_321_830_000);
    expect(route.durationMilliseconds).toBe(1_000);
  });

  it('reads a GeoJSON Feature and falls back to the filename and time property', () => {
    const route = parseImportedActivityRoute(
      'custom-loop.geojson',
      JSON.stringify({
        type: 'Feature',
        properties: { time: [1_751_321_830, 1_751_321_890] },
        geometry: {
          type: 'LineString',
          coordinates: [
            [37.6, 55.7],
            [37.7, 55.8],
          ],
        },
      }),
    );

    expect(route.title).toBe('custom-loop');
    expect(route.locations).toHaveLength(2);
    expect(route.startedAt).toBe(1_751_321_830_000);
    expect(route.durationMilliseconds).toBe(60_000);
  });

  it('reads FIT GPS records and uses session distance and timer duration', async () => {
    const route = await parseImportedFitRoute('activity.fit', createFitRoute());

    expect(route.title).toBe('activity');
    expect(route.locations).toHaveLength(2);
    expect(route.locations[0].coords).toMatchObject({
      latitude: expect.closeTo(55.7, 5),
      longitude: expect.closeTo(37.6, 5),
      altitude: 150,
    });
    expect(route.startedAt).toBe(fitStart.getTime());
    expect(route.durationMilliseconds).toBe(90_000_000);
    expect(route.distanceMeters).toBe(108_640);
  });

  it('uses the FIT session start when GPS records have no timestamps or distance summary', async () => {
    const route = await parseImportedFitRoute('route.fit', createFitRouteWithSessionStartOnly());

    expect(route.locations).toHaveLength(2);
    expect(route.startedAt).toBe(fitStart.getTime());
    expect(route.durationMilliseconds).toBeUndefined();
    expect(route.distanceMeters).toBeGreaterThan(0);
    expect(route.locations[0].coords.altitude).toBeUndefined();
  });

  it('uses the filename, filters invalid route points, and reports unsupported formats', () => {
    const route = parseImportedActivityRoute(
      '   .gpx',
      '<gpx><trkpt lat="91" lon="37"/><trkpt lat="55.7" lon="37.6"><time/></trkpt><trkpt lat="55.8" lon="37.7"><ele>bad</ele></trkpt></gpx>',
    );

    expect(route.title).toBe('Imported route');
    expect(route.locations).toHaveLength(2);
    expect(route.locations[0].coords).toEqual({ latitude: 55.7, longitude: 37.6 });
    expect(route.distanceMeters).toBeGreaterThan(0);
    expect(route.startedAt).toBeUndefined();
    expect(() => parseImportedActivityRoute('route.json', '{}')).toThrow(
      'Choose a GPX, TCX, FIT, KML, or GeoJSON route file',
    );
    expect(() => parseImportedActivityRoute('route.geojson', '{')).toThrow();
  });
});
