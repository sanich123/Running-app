import {
  createGeometricNavigationCues,
  createNavigationRouteFingerprint,
  createValhallaNavigationCues,
  getNavigationProgressMeters,
  isNavigationGuidanceCache,
} from './navigation-guidance';
import type { ActivityLocation } from '@S/card/types';

jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: jest.fn(async (_algorithm: string, value: string) => `sha256:${value.length}`),
}));

function location(latitude: number, longitude: number): ActivityLocation {
  return { coords: { latitude, longitude } };
}

function encodePolyline6(coordinates: [number, number][]) {
  let previousLatitude = 0;
  let previousLongitude = 0;
  return coordinates
    .map(([longitude, latitude]) => {
      const currentLatitude = Math.round(latitude * 1_000_000);
      const currentLongitude = Math.round(longitude * 1_000_000);
      const encodeValue = (value: number) => {
        let result = value < 0 ? ~(value << 1) : value << 1;
        let encoded = '';
        while (result >= 0x20) {
          encoded += String.fromCharCode((0x20 | (result & 0x1f)) + 63);
          result >>= 5;
        }
        encoded += String.fromCharCode(result + 63);
        return encoded;
      };
      const encoded =
        encodeValue(currentLatitude - previousLatitude) + encodeValue(currentLongitude - previousLongitude);
      previousLatitude = currentLatitude;
      previousLongitude = currentLongitude;
      return encoded;
    })
    .join('');
}

describe('navigation guidance utilities', () => {
  it('creates left and right turn cues from route geometry', () => {
    const route = [
      location(0, 0),
      location(0, 0.001),
      location(0, 0.002),
      location(0.001, 0.002),
      location(0.002, 0.002),
    ];

    expect(createGeometricNavigationCues(route, 'ru-RU')).toEqual([
      expect.objectContaining({
        direction: 'left',
        instruction: 'Поворот налево по маршруту.',
        source: 'geometry',
      }),
    ]);
    expect(createGeometricNavigationCues(route, 'en-US')[0]?.instruction).toBe('Turn left along the route.');
    expect(createGeometricNavigationCues([location(0, 0), location(0, 0.001)], 'ru-RU')).toEqual([]);
  });

  it('maps Valhalla shape indexes onto the original track and skips distant matches', () => {
    const route = [
      location(55.7, 37.6),
      location(55.7, 37.6002),
      location(55.7, 37.6004),
      location(55.7002, 37.6004),
      location(55.7004, 37.6004),
    ];
    const shape = encodePolyline6([
      [37.6, 55.7],
      [37.6002, 55.7],
      [37.6004, 55.7],
      [37.6004, 55.7002],
      [37.6004, 55.7004],
    ]);
    const cues = createValhallaNavigationCues(
      [
        {
          shape,
          maneuvers: [
            { type: 1, beginShapeIndex: 0, instruction: 'Start.', voiceInstruction: 'Start.' },
            { type: 10, beginShapeIndex: 2, instruction: 'Turn right.', voiceInstruction: 'Turn right.' },
          ],
        },
      ],
      route,
    );

    expect(cues).toHaveLength(1);
    expect(cues[0]).toEqual(
      expect.objectContaining({
        direction: 'right',
        instruction: 'Turn right.',
        source: 'valhalla',
      }),
    );
    expect(cues[0]?.coordinate[0]).toBeCloseTo(37.6004, 6);
    expect(cues[0]?.coordinate[1]).toBeCloseTo(55.7, 6);
    expect(cues[0]?.distanceAlongRouteMeters).toBeGreaterThan(20);
    expect(getNavigationProgressMeters(location(55.7, 37.6002), route)).toBeCloseTo(12.5, 0);

    expect(
      createValhallaNavigationCues(
        [
          {
            shape: encodePolyline6([
              [37.61, 55.7],
              [37.6102, 55.7],
              [37.6104, 55.7],
            ]),
            maneuvers: [{ type: 10, beginShapeIndex: 1, instruction: 'Turn right.', voiceInstruction: 'Turn right.' }],
          },
        ],
        route,
      ),
    ).toEqual([]);
  });

  it('hashes routes and rejects cached guidance with a different route, profile or language', async () => {
    const route = [location(55.7, 37.6), location(55.701, 37.601)];
    const fingerprint = await createNavigationRouteFingerprint(route);
    const cache = {
      fingerprint,
      costing: 'pedestrian' as const,
      language: 'ru-RU' as const,
      cues: [
        {
          id: 'one',
          coordinate: [37.6, 55.7] as [number, number],
          distanceAlongRouteMeters: 10,
          direction: 'left' as const,
          instruction: 'Налево.',
          voiceInstruction: 'Налево.',
          source: 'valhalla' as const,
        },
      ],
    };

    expect(isNavigationGuidanceCache(cache, fingerprint, 'pedestrian', 'ru-RU')).toBe(true);
    expect(isNavigationGuidanceCache(cache, 'different', 'pedestrian', 'ru-RU')).toBe(false);
    expect(isNavigationGuidanceCache(cache, fingerprint, 'bicycle', 'ru-RU')).toBe(false);
    expect(isNavigationGuidanceCache(cache, fingerprint, 'pedestrian', 'en-US')).toBe(false);
    expect(
      isNavigationGuidanceCache(
        { ...cache, cues: [{ ...cache.cues[0], coordinate: [Infinity, 0] }] },
        fingerprint,
        'pedestrian',
        'ru-RU',
      ),
    ).toBe(false);
  });

  it('ignores malformed GPS positions and tracks when calculating route progress', () => {
    const route = [location(55.7, 37.6), location(55.701, 37.601)];

    expect(getNavigationProgressMeters(location(Number.NaN, 37.6), route)).toBeNull();
    expect(getNavigationProgressMeters(location(55.7, 37.6), [location(55.7, 37.6)])).toBeNull();
    expect(
      createGeometricNavigationCues([location(0, 0), location(Number.NaN, 0.001), location(0, 0.002)], 'ru-RU'),
    ).toEqual([]);
  });
});
