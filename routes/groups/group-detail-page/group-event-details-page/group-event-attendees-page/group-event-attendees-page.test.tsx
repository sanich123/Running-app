import { screen } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { LANGUAGES } from '@const/enums';
import { GROUPS_COPY } from '@Routes/groups/const';
import { BASE_URL } from '@T/utils/handlers';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import GroupEventAttendeesPage from './group-event-attendees-page';

let mockRouteParams: { groupId?: string | string[]; eventId?: string | string[]; status?: string | string[] } = {
  groupId: 'group-1',
  eventId: 'event-1',
  status: 'going',
};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockRouteParams,
  useRouter: () => ({ push: jest.fn() }),
}));

describe('GroupEventAttendeesPage', () => {
  beforeEach(() => {
    mockRouteParams = { groupId: 'group-1', eventId: 'event-1', status: 'going' };
    server.use(
      http.get(`${BASE_URL}/groups/:groupId/events/:eventId`, () =>
        HttpResponse.json({
          id: 'event-1',
          groupId: 'group-1',
          title: 'Sunday run',
          description: null,
          locationName: null,
          latitude: null,
          longitude: null,
          sport: 'run',
          distanceKm: null,
          startsAt: '2026-12-04T10:00:00.000Z',
          createdAt: '2026-12-01T10:00:00.000Z',
          attendees: [
            ...Array.from({ length: 11 }, (_, index) => ({
              userId: `member-${index + 1}`,
              status: 'going',
              profile: {
                name: index === 0 ? 'Sam' : index === 10 ? 'Eleven' : 'Runner',
                surname: 'Runner',
                profilePhoto: null,
              },
            })),
            { userId: 'member-12', status: 'not_going', profile: null },
          ],
          attendanceCounts: { going: 11, maybe: 0, not_going: 1 },
          currentUserStatus: null,
          canRespond: true,
        }),
      ),
    );
  });

  it('shows every member in the selected response group, beyond the avatar preview limit', async () => {
    await renderWithProviders(<GroupEventAttendeesPage />);

    expect(await screen.findByText('Пойдут · 11')).toBeOnTheScreen();
    expect(screen.getByText('Sam Runner')).toBeOnTheScreen();
    expect(screen.getByText('Eleven Runner')).toBeOnTheScreen();
    expect(screen.queryByText(`${GROUPS_COPY[LANGUAGES.russian].eventNotGoingSection} · 1`)).toBeNull();
  });

  it('shows all response groups when the status query is unknown', async () => {
    mockRouteParams = { groupId: ['group-1'], eventId: ['event-1'], status: ['unknown'] };
    await renderWithProviders(<GroupEventAttendeesPage />);

    expect(await screen.findByText(`${GROUPS_COPY[LANGUAGES.russian].eventGoingSection} · 11`)).toBeOnTheScreen();
    expect(screen.getByText(`${GROUPS_COPY[LANGUAGES.russian].eventNotGoingSection} · 1`)).toBeOnTheScreen();
    expect(screen.getByText(GROUPS_COPY[LANGUAGES.russian].eventUnknownMember)).toBeOnTheScreen();
  });

  it('shows an empty state when the selected status has no attendees', async () => {
    mockRouteParams = { groupId: 'group-1', eventId: 'event-1', status: 'maybe' };
    await renderWithProviders(<GroupEventAttendeesPage />);

    expect(await screen.findByText(GROUPS_COPY[LANGUAGES.russian].eventNoAttendees)).toBeOnTheScreen();
  });

  it('shows the event load empty state when the route has no matching event', async () => {
    server.use(http.get(`${BASE_URL}/groups/:groupId/events/:eventId`, () => HttpResponse.json(null)));
    await renderWithProviders(<GroupEventAttendeesPage />);

    expect(await screen.findByText(GROUPS_COPY[LANGUAGES.russian].loadError)).toBeOnTheScreen();
  });
});
