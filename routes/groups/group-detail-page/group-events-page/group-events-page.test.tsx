import { screen } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { LANGUAGES } from '@const/enums';
import { changeLanguage } from '@R/slices/settings/settings';
import { BASE_URL } from '@T/utils/handlers';
import { createMockStore } from '@T/utils/mock-store';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import { GROUPS_COPY } from '../../const';
import { GROUP_FIXTURE } from '../../test-fixtures';
import GroupEventsPage from './group-events-page';

jest.mock('expo-router', () => ({
  useFocusEffect: () => undefined,
  useLocalSearchParams: () => ({ groupId: 'group-1' }),
  useRouter: () => ({ push: jest.fn() }),
}));

describe('GroupEventsPage', () => {
  it('shows the upcoming-events empty state for a loaded group', async () => {
    const store = createMockStore();
    store.dispatch(changeLanguage(LANGUAGES.english));
    server.use(
      http.get(`${BASE_URL}/groups/${GROUP_FIXTURE.id}`, () =>
        HttpResponse.json({
          ...GROUP_FIXTURE,
          updatedAt: GROUP_FIXTURE.createdAt,
          currentMembership: { status: 'active', role: 'member' },
        }),
      ),
      http.get(`${BASE_URL}/groups/${GROUP_FIXTURE.id}/events`, () =>
        HttpResponse.json({ items: [], hasMore: false, nextCursor: null }),
      ),
    );

    await renderWithProviders(<GroupEventsPage />, { store });

    expect(await screen.findByText(GROUPS_COPY[LANGUAGES.english].noUpcomingEvents)).toBeOnTheScreen();
  });
});
