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
import GroupMembersPage from './group-members-page';

jest.mock('expo-router', () => ({
  useFocusEffect: () => undefined,
  useLocalSearchParams: () => ({ groupId: 'group-1' }),
}));

describe('GroupMembersPage', () => {
  it('keeps members private when the viewer has not joined a closed group', async () => {
    const store = createMockStore();
    store.dispatch(changeLanguage(LANGUAGES.english));
    server.use(
      http.get(`${BASE_URL}/groups/${GROUP_FIXTURE.id}`, () =>
        HttpResponse.json({
          ...GROUP_FIXTURE,
          privacy: 'closed',
          updatedAt: GROUP_FIXTURE.createdAt,
          currentMembership: null,
        }),
      ),
    );

    await renderWithProviders(<GroupMembersPage />, { store });

    expect(await screen.findByText(GROUPS_COPY[LANGUAGES.english].groupContentMembersOnly)).toBeOnTheScreen();
  });
});
