import type React from 'react';
import { screen, userEvent } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { LANGUAGES } from '@const/enums';
import {
  ACTIVITY_ROUTE_REPLAY_MAPBOX_ANDROID_ATTRIBUTION_LEFT_INSET,
  getActivityRouteReplayMapboxBrandingBottomOffset,
} from '@S/activity-route-replay/const';
import { renderWithProviders } from '@T/utils/test-utils';
import {
  DISPLAY_ACTIVITY_MAP_MAX_ZOOM,
  DISPLAY_ACTIVITY_MAP_MIN_ZOOM,
  DISPLAY_ACTIVITY_MAP_STYLES,
  DISPLAY_ACTIVITY_MAP_TEXT,
} from './const';
import DisplayActivityMap from './display-activity-map';
import {
  getActivityMapBounds,
  getCoordinatesBounds,
  getRouteSpeedColors,
  getRouteSpeedColorsFromValues,
  getRouteSpeedValues,
} from './utils';
import type { ActivityLocation } from '@S/card/types';
import type { MockNativeViewProps } from '@T/utils/mock-native-view';
import type * as MockNativeViewTools from '@T/utils/mock-native-view';
import type { LocationObject } from 'expo-location';

const mockCameraFitBounds = jest.fn();
const mockCameraZoomTo = jest.fn();
const mockWebZoomTo = jest.fn();

jest.mock('@rnmapbox/maps', () => {
  const ReactRuntime = jest.requireActual('react') as typeof React;
  const { createMockNativeView } = require('@T/utils/mock-native-view') as typeof MockNativeViewTools;
  const Camera = ReactRuntime.forwardRef((props: MockNativeViewProps, ref: React.Ref<unknown>) => {
    ReactRuntime.useImperativeHandle(ref, () => ({ fitBounds: mockCameraFitBounds, zoomTo: mockCameraZoomTo }));
    return createMockNativeView(props, undefined, 'activity-map-camera', ref);
  });
  return {
    MapView: ({ children, ...props }: MockNativeViewProps) =>
      createMockNativeView(props, children, 'activity-map-view'),
    Camera,
    MarkerView: ({ children, ...props }: MockNativeViewProps) => createMockNativeView(props, children),
    ShapeSource: ({ children, ...props }: MockNativeViewProps) => createMockNativeView(props, children),
    LineLayer: ({ ...props }: MockNativeViewProps) => createMockNativeView(props),
    CircleLayer: ({ ...props }: MockNativeViewProps) => createMockNativeView(props),
    SymbolLayer: ({ ...props }: MockNativeViewProps) => createMockNativeView(props),
  };
});
jest.mock('./mapbox-web/mapbox-web', () => {
  const ReactRuntime = jest.requireActual('react') as typeof React;
  const { View } = jest.requireActual('react-native');
  const MapboxWeb = ({
    mapStyleURL,
    mapControlsRef,
  }: {
    mapStyleURL: string;
    mapControlsRef: React.Ref<{ zoomTo: (zoomLevel: number, durationMs?: number) => void }>;
  }) => {
    ReactRuntime.useImperativeHandle(mapControlsRef, () => ({ zoomTo: mockWebZoomTo }));
    return ReactRuntime.createElement(View, { testID: 'activity-map-web', mapStyleURL });
  };
  return { __esModule: true, default: MapboxWeb };
});

describe('display activity map', () => {
  beforeEach(() => {
    mockCameraFitBounds.mockClear();
    mockCameraZoomTo.mockClear();
    mockWebZoomTo.mockClear();
  });

  it('uses longitude first and latitude second for route bounds', () => {
    const locations = [
      { coords: { longitude: 37.6, latitude: 55.7 } },
      { coords: { longitude: 37.8, latitude: 55.9 } },
    ] as ActivityLocation[];

    expect(getActivityMapBounds(locations)).toEqual({
      boundBox: [37.6, 55.7, 37.8, 55.9],
      bounds: { ne: [37.8, 55.9], sw: [37.6, 55.7] },
      routeCoordinates: [
        [37.6, 55.7],
        [37.8, 55.9],
      ],
    });
  });

  it('ignores invalid overlay coordinates and needs two valid points for bounds', () => {
    expect(
      getCoordinatesBounds([
        [Number.NaN, 55.7],
        [37.6, 55.7],
        [37.8, 55.9],
      ]),
    ).toEqual({
      boundBox: [37.6, 55.7, 37.8, 55.9],
      bounds: { ne: [37.8, 55.9], sw: [37.6, 55.7] },
    });
    expect(
      getCoordinatesBounds([
        [Number.NaN, 55.7],
        [37.6, 55.7],
      ]),
    ).toBeNull();
  });

  it('creates a heatmap color for each route segment', () => {
    const locations = [
      { coords: { longitude: 37.6, latitude: 55.7, timestamp: 0 } },
      { coords: { longitude: 37.61, latitude: 55.7, timestamp: 1_000 } },
      { coords: { longitude: 37.63, latitude: 55.7, timestamp: 2_000 } },
    ] as ActivityLocation[];

    const colors = getRouteSpeedColors(locations);

    expect(colors).toHaveLength(2);
    expect(colors.every((color) => /^#[0-9a-f]{6}$/i.test(color))).toBe(true);
  });

  it('uses recorded speeds when timestamps are invalid and ignores unavailable speeds', () => {
    const recordedSpeedLocations = [
      { timestamp: Number.POSITIVE_INFINITY, coords: { longitude: 37.6, latitude: 55.7, speed: 2 } },
      { timestamp: Number.POSITIVE_INFINITY, coords: { longitude: 37.61, latitude: 55.7, speed: 4 } },
      { timestamp: Number.NaN, coords: { longitude: 37.62, latitude: 55.7, speed: -1 } },
    ] as ActivityLocation[];

    expect(getRouteSpeedValues(recordedSpeedLocations)).toEqual([3.5, 3.5]);

    const unavailableSpeedLocations = [
      { timestamp: Number.NaN, coords: { longitude: 37.6, latitude: 55.7, speed: -1 } },
      { timestamp: Number.NaN, coords: { longitude: 37.61, latitude: 55.7 } },
    ] as ActivityLocation[];
    expect(getRouteSpeedValues(unavailableSpeedLocations)).toEqual([null]);
    expect(getRouteSpeedColors(unavailableSpeedLocations)).toEqual([]);
    expect(getRouteSpeedColorsFromValues([null])).toEqual([]);
  });

  it('uses the midpoint heatmap color when all segment speeds are equal', () => {
    const colors = getRouteSpeedColorsFromValues([8, 8, 8]);

    expect(colors).toHaveLength(3);
    expect(new Set(colors).size).toBe(1);
  });

  it('shows a useful empty state when there are not enough valid locations', async () => {
    await renderWithProviders(
      <DisplayActivityMap locations={[{ coords: {} } as LocationObject]} kilometresSplit={[]} />,
    );
    expect(screen.getByText(DISPLAY_ACTIVITY_MAP_TEXT[LANGUAGES.russian].insufficientData)).toBeOnTheScreen();
  });

  it('fits a valid route to the map camera', async () => {
    const locations = [
      { coords: { longitude: 37.6, latitude: 55.7 } },
      { coords: { longitude: 37.8, latitude: 55.9 } },
    ] as LocationObject[];
    await renderWithProviders(<DisplayActivityMap locations={locations} kilometresSplit={[]} />);
    const camera = screen.getByTestId('activity-map-camera');
    expect(camera.props.bounds).toEqual({ ne: [37.8, 55.9], sw: [37.6, 55.7] });
    expect(screen.getByTestId('activity-map-start-marker')).toBeOnTheScreen();
    expect(screen.getByTestId('activity-map-end-marker')).toBeOnTheScreen();
  });

  it('renders zoom controls for the activity map', async () => {
    const locations = [
      { coords: { longitude: 37.6, latitude: 55.7 } },
      { coords: { longitude: 37.8, latitude: 55.9 } },
    ] as LocationObject[];
    await renderWithProviders(<DisplayActivityMap locations={locations} kilometresSplit={[]} />);

    expect(screen.getByTestId('activity-map-zoom-in')).toBeOnTheScreen();
    expect(screen.getByTestId('activity-map-zoom-out')).toBeOnTheScreen();
    expect(screen.getByTestId('activity-map-zoom-in')).toBeEnabled();
    expect(screen.getByTestId('activity-map-zoom-out')).toBeEnabled();
  });

  it('changes map style and keeps zoom controls within their supported range', async () => {
    const user = userEvent.setup();
    const locations = [
      { coords: { longitude: 37.6, latitude: 55.7 } },
      { coords: { longitude: 37.8, latitude: 55.9 } },
    ] as LocationObject[];
    await renderWithProviders(<DisplayActivityMap locations={locations} kilometresSplit={[]} />);

    const mapView = screen.getByTestId('activity-map-view');
    expect(mapView.props.styleURL).toBe(DISPLAY_ACTIVITY_MAP_STYLES.map);
    await user.press(screen.getByTestId('activity-map-style-toggle'));
    expect(screen.getByTestId('activity-map-view').props.styleURL).toBe(DISPLAY_ACTIVITY_MAP_STYLES.satellite);

    for (let zoomLevel = 14; zoomLevel < DISPLAY_ACTIVITY_MAP_MAX_ZOOM; zoomLevel += 1) {
      await user.press(screen.getByTestId('activity-map-zoom-in'));
    }
    expect(screen.getByTestId('activity-map-zoom-in')).toBeDisabled();

    for (let zoomLevel = DISPLAY_ACTIVITY_MAP_MAX_ZOOM; zoomLevel > DISPLAY_ACTIVITY_MAP_MIN_ZOOM; zoomLevel -= 1) {
      await user.press(screen.getByTestId('activity-map-zoom-out'));
    }
    expect(screen.getByTestId('activity-map-zoom-out')).toBeDisabled();
  });

  it('uses the web map controls for style and zoom updates', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'web');
    const user = userEvent.setup();
    const locations = [
      { coords: { longitude: 37.6, latitude: 55.7 } },
      { coords: { longitude: 37.8, latitude: 55.9 } },
    ] as LocationObject[];

    try {
      const map = await renderWithProviders(<DisplayActivityMap locations={locations} kilometresSplit={[]} />);

      expect(screen.getByTestId('activity-map-web').props.mapStyleURL).toBe(DISPLAY_ACTIVITY_MAP_STYLES.map);
      await user.press(screen.getByTestId('activity-map-zoom-in'));
      expect(mockWebZoomTo).toHaveBeenCalledWith(15, 250);
      await user.press(screen.getByTestId('activity-map-zoom-out'));
      expect(mockWebZoomTo).toHaveBeenLastCalledWith(14, 250);
      await user.press(screen.getByTestId('activity-map-style-toggle'));
      expect(screen.getByTestId('activity-map-web').props.mapStyleURL).toBe(DISPLAY_ACTIVITY_MAP_STYLES.satellite);

      await map.rerender(<DisplayActivityMap locations={locations} kilometresSplit={[]} highlightRecordSegment />);
      expect(mockCameraFitBounds).not.toHaveBeenCalled();
    } finally {
      platform.restore();
    }
  });

  it('draws GPS anomalies and the exact record segment over the route', async () => {
    const locations = [
      { timestamp: 0, coords: { longitude: 37.6, latitude: 55.7 } },
      { timestamp: 10_000, coords: { longitude: 37.7, latitude: 55.8 } },
    ] as LocationObject[];
    await renderWithProviders(
      <DisplayActivityMap
        locations={locations}
        kilometresSplit={[]}
        gpsAnomalies={[
          {
            startPointIndex: 0,
            endPointIndex: 1,
            reason: 'speed',
            observedSpeedKmh: 40,
            thresholdSpeedKmh: 30,
            startTimestamp: 0,
            endTimestamp: 10_000,
            coordinates: [
              { longitude: 37.6, latitude: 55.7, timestamp: 0 },
              { longitude: 37.7, latitude: 55.8, timestamp: 10_000 },
            ],
          },
        ]}
        recordSegment={{
          category: '1k',
          durationMilliseconds: 300_000,
          startAt: '2026-10-01T10:00:00.000Z',
          endAt: '2026-10-01T10:05:00.000Z',
          coordinates: [
            { longitude: 37.61, latitude: 55.71, timestamp: 1_000 },
            { longitude: 37.69, latitude: 55.79, timestamp: 9_000 },
          ],
        }}
      />,
    );

    expect(screen.getByTestId('activity-gps-anomalies').props.shape.features[0].geometry.coordinates).toEqual([
      [37.6, 55.7],
      [37.7, 55.8],
    ]);
    expect(screen.getByTestId('activity-record-segment').props.shape.geometry.coordinates).toEqual([
      [37.61, 55.71],
      [37.69, 55.79],
    ]);
  });

  it('moves the native camera to the selected record and GPS anomaly segments', async () => {
    const locations = [
      { timestamp: 0, coords: { longitude: 37.6, latitude: 55.7 } },
      { timestamp: 10_000, coords: { longitude: 37.7, latitude: 55.8 } },
    ] as LocationObject[];
    const recordSegment = {
      category: '1k' as const,
      durationMilliseconds: 300_000,
      startAt: '2026-10-01T10:00:00.000Z',
      endAt: '2026-10-01T10:05:00.000Z',
      coordinates: [
        { longitude: 37.61, latitude: 55.71, timestamp: 1_000 },
        { longitude: 37.69, latitude: 55.79, timestamp: 9_000 },
      ],
    };
    const gpsAnomalies = [
      {
        startPointIndex: 0,
        endPointIndex: 1,
        reason: 'speed' as const,
        observedSpeedKmh: 40,
        thresholdSpeedKmh: 30,
        startTimestamp: 0,
        endTimestamp: 10_000,
        coordinates: [
          { longitude: 37.6, latitude: 55.7, timestamp: 0 },
          { longitude: 37.7, latitude: 55.8, timestamp: 10_000 },
        ],
      },
      {
        startPointIndex: 1,
        endPointIndex: 2,
        reason: 'time-gap' as const,
        observedSpeedKmh: null,
        thresholdSpeedKmh: 30,
        startTimestamp: 10_000,
        endTimestamp: 40_000,
        coordinates: [
          { longitude: 37.7, latitude: 55.8, timestamp: 10_000 },
          { longitude: 37.8, latitude: 55.9, timestamp: 40_000 },
        ],
      },
    ];
    const map = await renderWithProviders(
      <DisplayActivityMap
        locations={locations}
        kilometresSplit={[]}
        gpsAnomalies={gpsAnomalies}
        recordSegment={recordSegment}
      />,
    );

    await map.rerender(
      <DisplayActivityMap
        locations={locations}
        kilometresSplit={[]}
        gpsAnomalies={gpsAnomalies}
        recordSegment={recordSegment}
        highlightRecordSegment
      />,
    );
    expect(mockCameraFitBounds).toHaveBeenLastCalledWith([37.69, 55.79], [37.61, 55.71], expect.any(Array), 700);

    await map.rerender(
      <DisplayActivityMap
        locations={locations}
        kilometresSplit={[]}
        gpsAnomalies={gpsAnomalies}
        recordSegment={recordSegment}
        highlightGpsAnomalies
        focusedGpsAnomalyIndex={1}
      />,
    );
    expect(mockCameraFitBounds).toHaveBeenLastCalledWith([37.8, 55.9], [37.7, 55.8], expect.any(Array), 700);
  });

  it('keeps the full route in view when overlay segments have fewer than two points', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'ios');
    const locations = [
      { timestamp: 0, coords: { longitude: 37.6, latitude: 55.7 } },
      { timestamp: 10_000, coords: { longitude: 37.7, latitude: 55.8 } },
    ] as LocationObject[];
    const recordSegment = {
      category: '1k' as const,
      durationMilliseconds: 300_000,
      startAt: '2026-10-01T10:00:00.000Z',
      endAt: '2026-10-01T10:05:00.000Z',
      coordinates: [{ longitude: 37.61, latitude: 55.71, timestamp: 1_000 }],
    };

    try {
      const map = await renderWithProviders(
        <DisplayActivityMap
          locations={locations}
          kilometresSplit={[]}
          gpsAnomalies={[
            {
              startPointIndex: 0,
              endPointIndex: 1,
              reason: 'speed',
              observedSpeedKmh: 40,
              thresholdSpeedKmh: 30,
              startTimestamp: 0,
              endTimestamp: 10_000,
              coordinates: [{ longitude: 37.61, latitude: 55.71, timestamp: 1_000 }],
            },
          ]}
          recordSegment={recordSegment}
        />,
      );

      expect(screen.queryByTestId('activity-gps-anomalies')).toBeNull();
      expect(screen.queryByTestId('activity-record-segment')).toBeNull();
      expect(screen.getByTestId('activity-map-view').props.logoPosition.bottom).toBe(0);

      await map.rerender(
        <DisplayActivityMap
          locations={locations}
          kilometresSplit={[]}
          gpsAnomalies={[
            {
              startPointIndex: 0,
              endPointIndex: 1,
              reason: 'speed',
              observedSpeedKmh: 40,
              thresholdSpeedKmh: 30,
              startTimestamp: 0,
              endTimestamp: 10_000,
              coordinates: [{ longitude: 37.61, latitude: 55.71, timestamp: 1_000 }],
            },
          ]}
          recordSegment={recordSegment}
          highlightRecordSegment
        />,
      );

      expect(mockCameraFitBounds).toHaveBeenCalledWith([37.7, 55.8], [37.6, 55.7], expect.any(Array), 700);
    } finally {
      platform.restore();
    }
  });

  it('uses Android map branding offsets and draws the record segment without anomalies', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android');
    const locations = [
      { timestamp: 0, coords: { longitude: 37.6, latitude: 55.7 } },
      { timestamp: 10_000, coords: { longitude: 37.7, latitude: 55.8 } },
    ] as LocationObject[];

    try {
      await renderWithProviders(
        <DisplayActivityMap
          locations={locations}
          kilometresSplit={[]}
          recordSegment={{
            category: '1k',
            durationMilliseconds: 300_000,
            startAt: '2026-10-01T10:00:00.000Z',
            endAt: '2026-10-01T10:05:00.000Z',
            coordinates: [
              { longitude: 37.61, latitude: 55.71, timestamp: 1_000 },
              { longitude: 37.69, latitude: 55.79, timestamp: 9_000 },
            ],
          }}
        />,
      );

      const mapView = screen.getByTestId('activity-map-view');
      expect(mapView.props.logoPosition.bottom).toBe(getActivityRouteReplayMapboxBrandingBottomOffset(0));
      expect(mapView.props.attributionPosition.left).toBe(ACTIVITY_ROUTE_REPLAY_MAPBOX_ANDROID_ATTRIBUTION_LEFT_INSET);
      expect(screen.getByTestId('activity-record-segment')).toBeOnTheScreen();
    } finally {
      platform.restore();
    }
  });

  it('does not move the camera when the selected overlay has no usable bounds', async () => {
    const locations = [{ timestamp: 0, coords: { longitude: 37.6, latitude: 55.7 } }] as LocationObject[];
    const gpsAnomalies = [
      {
        startPointIndex: 0,
        endPointIndex: 0,
        reason: 'speed' as const,
        observedSpeedKmh: 40,
        thresholdSpeedKmh: 30,
        startTimestamp: 0,
        endTimestamp: 10_000,
        coordinates: [{ longitude: 37.61, latitude: 55.71, timestamp: 1_000 }],
      },
    ];
    const map = await renderWithProviders(
      <DisplayActivityMap locations={locations} kilometresSplit={[]} gpsAnomalies={gpsAnomalies} />,
    );
    mockCameraFitBounds.mockClear();

    await map.rerender(
      <DisplayActivityMap
        locations={locations}
        kilometresSplit={[]}
        gpsAnomalies={gpsAnomalies}
        highlightGpsAnomalies
      />,
    );

    expect(screen.getByText(DISPLAY_ACTIVITY_MAP_TEXT[LANGUAGES.russian].insufficientData)).toBeOnTheScreen();
    expect(mockCameraFitBounds).not.toHaveBeenCalled();
  });
});
