import type React from 'react';
import { screen, userEvent } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { LANGUAGES } from '@const/enums';
import { changeLanguage } from '@R/slices/settings/settings';
import { BASE_URL } from '@T/utils/handlers';
import { mockStore } from '@T/utils/mock-store';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import { GROUPS_COPY } from '../../const';
import GroupEventDetailsPage from './group-event-details-page';
import type * as MockNativeViewTools from '@T/utils/mock-native-view';
import type { MockNativeViewProps } from '@T/utils/mock-native-view';

const mockPush = jest.fn();
let mockRouteParams: { groupId: string | string[]; eventId: string | string[] } = {
  groupId: 'group-1',
  eventId: 'event-1',
};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockRouteParams,
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('@rnmapbox/maps', () => {
  const { createMockNativeView } = jest.requireActual('@T/utils/mock-native-view') as typeof MockNativeViewTools;
  return {
    Camera: (props: MockNativeViewProps) => createMockNativeView(props, undefined, 'mock-event-preview-camera'),
    MapView: (props: MockNativeViewProps) =>
      createMockNativeView(props, props.children as React.ReactNode, 'group-event-map-preview-map'),
    MarkerView: ({ children, ...props }: MockNativeViewProps) =>
      createMockNativeView(props, children as React.ReactNode, 'group-event-map-preview-marker'),
  };
});

const groupEvent = {
  id: 'event-1',
  groupId: 'group-1',
  title: 'Sunday run',
  description: 'Meet by the park entrance.',
  locationName: 'Tverskaya Street, Moscow',
  latitude: 55.75581123456789,
  longitude: 37.61731234567891,
  sport: 'run',
  distanceKm: 3,
  startsAt: '2026-12-04T10:00:00.000Z',
  createdAt: '2026-12-01T10:00:00.000Z',
  attendees: [
    {
      userId: 'member-1',
      status: 'going',
      profile: { name: 'Sam', surname: 'Runner', profilePhoto: null },
    },
  ],
  attendanceCounts: { going: 1, maybe: 0, not_going: 0 },
  currentUserStatus: null,
  canRespond: true,
};

describe('GroupEventDetailsPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRouteParams = { groupId: 'group-1', eventId: 'event-1' };
    mockStore.dispatch(changeLanguage(LANGUAGES.english));
    server.use(http.get(`${BASE_URL}/groups/:groupId/events/:eventId`, () => HttpResponse.json(groupEvent)));
  });

  it('shows the event map below the address and opens the dedicated map screen', async () => {
    await renderWithProviders(<GroupEventDetailsPage />);

    expect(await screen.findByText('Sunday run')).toBeOnTheScreen();
    expect(screen.getByText('Tverskaya Street, Moscow')).toBeOnTheScreen();
    expect(screen.getByTestId('group-event-map-preview')).toBeOnTheScreen();
    expect(screen.getByTestId('group-event-attendee-avatar-member-1')).toBeOnTheScreen();
    expect(screen.getByTestId('mock-event-preview-camera')).toHaveProp('defaultSettings', {
      centerCoordinate: [37.61731234567891, 55.75581123456789],
      zoomLevel: 14,
    });

    const user = userEvent.setup();
    await user.press(screen.getByTestId('group-event-map-preview-open'));
    await user.press(screen.getByTestId('group-event-attendee-avatar-member-1'));

    expect(mockPush).toHaveBeenNthCalledWith(1, '/groups/group-1/event/event-1/map');
    expect(mockPush).toHaveBeenNthCalledWith(2, '/groups/group-1/event/event-1/attendees?status=going');
  });

  it('handles array route params and omits unavailable event metadata', async () => {
    mockRouteParams = { groupId: ['group-1'], eventId: ['event-1'] };
    server.use(
      http.get(`${BASE_URL}/groups/:groupId/events/:eventId`, () =>
        HttpResponse.json({
          ...groupEvent,
          description: '  ',
          locationName: null,
          longitude: null,
          sport: null,
          distanceKm: null,
          attendees: [],
          attendanceCounts: { going: 0, maybe: 0, not_going: 0 },
          canRespond: false,
        }),
      ),
    );

    await renderWithProviders(<GroupEventDetailsPage />);

    expect(await screen.findByText(GROUPS_COPY[LANGUAGES.english].eventDescriptionEmpty)).toBeOnTheScreen();
    expect(screen.getByText(GROUPS_COPY[LANGUAGES.english].eventNoAttendees)).toBeOnTheScreen();
    expect(screen.queryByText(GROUPS_COPY[LANGUAGES.english].eventAttendancePrompt)).toBeNull();
    expect(screen.queryByTestId('group-event-map-preview')).toBeNull();
    expect(screen.queryByText('Tverskaya Street, Moscow')).toBeNull();
  });
});
