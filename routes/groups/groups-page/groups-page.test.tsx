import type { EffectCallback, ReactNode } from 'react';
import { act, fireEvent, screen, userEvent, waitFor, within } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { View } from 'react-native';
import { LANGUAGES } from '@const/enums';
import { changeLanguage } from '@R/slices/settings/settings';
import { MOCK_SERVER_IDS } from '@T/responses/runich';
import { BASE_URL } from '@T/utils/handlers';
import { createMockStore, setMockUserId } from '@T/utils/mock-store';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import { GROUP_CATEGORY_LABELS, GROUPS_COPY } from '../const';
import { GROUP_FIXTURE } from '../test-fixtures';
import GroupsPage from './groups-page';

const mockPush = jest.fn();
let groupsResponse: unknown[] = [GROUP_FIXTURE];
let groupsError: { status: number; message: string } | undefined;
let holdGroupsResponse = false;
let releaseGroupsResponse: (() => void) | undefined;
const groupRequests: URL[] = [];
let testStore: ReturnType<typeof createMockStore>;
const activeGroup = {
  ...GROUP_FIXTURE,
  currentMembership: {
    status: 'active' as const,
    role: 'member' as const,
    notificationPreference: 'all' as const,
    feedPreference: 'all' as const,
  },
};
interface MockStackScreenProps {
  options?: { headerTitle?: () => ReactNode; headerRight?: () => ReactNode };
  children?: ReactNode;
}

function mockStackScreen({ options }: MockStackScreenProps) {
  return (
    <View testID="groups-header">
      {options?.headerTitle?.()}
      {options?.headerRight?.()}
    </View>
  );
}

jest.mock('expo-router', () => {
  const { Stack: toolbarStack } = require('@T/utils/expo-router-toolbar-mock').createExpoRouterToolbarMock();
  return {
    Stack: { ...toolbarStack, Screen: mockStackScreen },
    useFocusEffect: (callback: () => void | (() => void)) => {
      const { useEffect } = require('react') as {
        useEffect: (effect: EffectCallback, deps: readonly unknown[]) => void;
      };
      useEffect(callback, [callback]);
    },
    useRouter: () => ({ push: mockPush }),
  };
});

describe('GroupsPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    testStore = createMockStore();
    groupsResponse = [activeGroup];
    groupsError = undefined;
    holdGroupsResponse = false;
    releaseGroupsResponse = undefined;
    groupRequests.length = 0;
    server.use(
      http.get(`${BASE_URL}/groups`, async ({ request }) => {
        groupRequests.push(new URL(request.url));
        if (groupsError) {
          return HttpResponse.json(
            { statusCode: groupsError.status, message: groupsError.message },
            { status: groupsError.status },
          );
        }
        if (holdGroupsResponse) {
          await new Promise<void>((resolve) => {
            releaseGroupsResponse = resolve;
          });
        }
        return HttpResponse.json(groupsResponse);
      }),
    );
    testStore.dispatch(changeLanguage(LANGUAGES.english));
    testStore.dispatch(setMockUserId(MOCK_SERVER_IDS.userId));
  });

  async function renderLoadedPage() {
    await renderWithProviders(<GroupsPage />, { store: testStore });
    await waitFor(() => {
      expect(groupRequests.length).toBeGreaterThan(0);
    });
    await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeOnTheScreen());
  }

  it('shows joined groups and opens the search and create routes from the header', async () => {
    await renderLoadedPage();

    expect(screen.getByText(GROUP_FIXTURE.name)).toBeOnTheScreen();
    const header = screen.getByTestId('groups-header');
    expect(within(header).getByTestId('groups-search-button')).toBeOnTheScreen();
    expect(within(header).getByTestId('groups-create-button')).toBeOnTheScreen();
    await userEvent.press(screen.getByTestId('groups-search-button'));
    expect(mockPush).toHaveBeenCalledWith('/groups/search');
    fireEvent.press(screen.getByTestId('groups-create-button'));
    expect(mockPush).toHaveBeenCalledWith('/groups/create');
  });

  it('shows a group photo and human-readable category labels', async () => {
    groupsResponse = [
      {
        ...activeGroup,
        photoUrl: 'https://example.test/group.jpg',
        categoryTags: ['team', 'local'],
        photoPending: true,
      },
    ];
    await renderLoadedPage();

    expect(
      screen.getByText(
        GROUP_FIXTURE.categoryTags.map((categoryTag) => GROUP_CATEGORY_LABELS.en[categoryTag]).join(' · '),
      ),
    ).toBeOnTheScreen();
    expect(screen.getByTestId(`group-photo-${GROUP_FIXTURE.id}-moderation-status`)).toBeOnTheScreen();
  });

  it('does not include pending join requests in My groups', async () => {
    const pendingGroup = {
      ...GROUP_FIXTURE,
      id: 'pending-group',
      name: 'Pending hikers',
      privacy: 'closed' as const,
      currentMembership: { status: 'pending' as const, role: 'member' as const },
    };
    groupsResponse = [activeGroup, pendingGroup];
    await renderLoadedPage();

    expect(screen.getByText(GROUP_FIXTURE.name)).toBeOnTheScreen();
    expect(screen.queryByText(pendingGroup.name)).toBeNull();
  });

  it('shows a retry action when the group catalog fails to load', async () => {
    groupsError = { status: 503, message: 'Service unavailable' };
    await renderLoadedPage();

    expect(screen.getByText('503, Service unavailable')).toBeOnTheScreen();
    await userEvent.press(screen.getByText(GROUPS_COPY[LANGUAGES.english].retry));
    await waitFor(() => expect(groupRequests).toHaveLength(2));
  });

  it('shows the loading state when the query has not returned data', async () => {
    holdGroupsResponse = true;
    await renderWithProviders(<GroupsPage />, { store: testStore });

    await waitFor(() => expect(groupRequests).toHaveLength(1));
    expect(screen.getByRole('progressbar')).toBeOnTheScreen();
    await act(async () => releaseGroupsResponse?.());
  });

  it('shows Russian retry copy when the catalog request fails', async () => {
    testStore.dispatch(changeLanguage(LANGUAGES.russian));
    groupsError = { status: 500, message: 'Внутренняя ошибка' };
    await renderLoadedPage();

    expect(screen.getByText('500, Внутренняя ошибка')).toBeOnTheScreen();
    await userEvent.press(screen.getByText(GROUPS_COPY[LANGUAGES.russian].retry));
    await waitFor(() => expect(groupRequests).toHaveLength(2));
  });
});
