import type React from 'react';
import { screen } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { LANGUAGES } from '@const/enums';
import { GROUPS_COPY } from '@Routes/groups/const';
import { BASE_URL } from '@T/utils/handlers';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import GroupEventMapPage from './group-event-map-page';
import type * as MockNativeViewTools from '@T/utils/mock-native-view';
import type { MockNativeViewProps } from '@T/utils/mock-native-view';

const mockRouteParams = { groupId: 'group-1', eventId: 'event-1' };

jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockRouteParams }));
jest.mock('@rnmapbox/maps', () => {
  const { createMockNativeView } = jest.requireActual('@T/utils/mock-native-view') as typeof MockNativeViewTools;
  return {
    Camera: (props: MockNativeViewProps) => createMockNativeView(props, undefined, 'mock-group-event-map-camera'),
    MapView: (props: MockNativeViewProps) =>
      createMockNativeView(props, props.children as React.ReactNode, 'group-event-map-full-map'),
    MarkerView: ({ children, ...props }: MockNativeViewProps) =>
      createMockNativeView(props, children as React.ReactNode, 'group-event-map-marker'),
  };
});

const groupEvent = {
  id: 'event-1',
  groupId: 'group-1',
  title: 'Sunday run',
  description: null,
  locationName: 'Tverskaya Street, Moscow',
  latitude: 55.75581123456789,
  longitude: 37.61731234567891,
  sport: 'run',
  distanceKm: 3,
  startsAt: '2026-12-04T10:00:00.000Z',
  createdAt: '2026-12-01T10:00:00.000Z',
  attendees: [],
  attendanceCounts: { going: 0, maybe: 0, not_going: 0 },
  currentUserStatus: null,
  canRespond: true,
};

describe('GroupEventMapPage', () => {
  beforeEach(() => {
    server.use(http.get(`${BASE_URL}/groups/:groupId/events/:eventId`, () => HttpResponse.json(groupEvent)));
  });

  it('centers the full map and marker on the event coordinates', async () => {
    await renderWithProviders(<GroupEventMapPage />);

    expect(await screen.findByTestId('group-event-map-full-map')).toBeOnTheScreen();
    expect(screen.getByTestId('mock-group-event-map-camera')).toHaveProp('defaultSettings', {
      centerCoordinate: [37.61731234567891, 55.75581123456789],
      zoomLevel: 16,
    });
    expect(screen.getByTestId('group-event-map-marker')).toHaveProp(
      'coordinate',
      [37.61731234567891, 55.75581123456789],
    );
    expect(screen.getByText('Tverskaya Street, Moscow')).toBeOnTheScreen();
  });

  it('shows an empty state if an event has no map coordinates', async () => {
    server.use(
      http.get(`${BASE_URL}/groups/:groupId/events/:eventId`, () =>
        HttpResponse.json({ ...groupEvent, latitude: null, longitude: null }),
      ),
    );

    await renderWithProviders(<GroupEventMapPage />);

    expect(await screen.findByText(GROUPS_COPY[LANGUAGES.russian].eventMapUnavailable)).toBeOnTheScreen();
    expect(screen.queryByTestId('group-event-map-full-map')).toBeNull();
  });
});
