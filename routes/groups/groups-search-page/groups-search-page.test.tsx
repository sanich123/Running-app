import type React from 'react';
import type { ReactNode } from 'react';
import { act, fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { LANGUAGES } from '@const/enums';
import { changeLanguage } from '@R/slices/settings/settings';
import { GROUPS_COPY, GROUP_SPORT_LABELS } from '@Routes/groups/const';
import { GROUP_FIXTURE } from '@Routes/groups/test-fixtures';
import { BASE_URL } from '@T/utils/handlers';
import { createMockStore } from '@T/utils/mock-store';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import GroupsSearchPage from './groups-search-page';

const mockPush = jest.fn();
const groupRequests: URL[] = [];
let groupsResponse: unknown[] = [];

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void | (() => void)) => {
    const { useEffect } = jest.requireActual('react') as typeof React;
    useEffect(callback, [callback]);
  },
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('@expo/ui/swift-ui', () => {
  const ReactModule = jest.requireActual('react') as typeof React;
  const {
    Pressable,
    Text: NativeText,
    View,
  } = jest.requireActual('react-native') as {
    Pressable: React.ComponentType<React.PropsWithChildren<{ onPress?: () => void; testID?: string }>>;
    Text: React.ComponentType<React.PropsWithChildren>;
    View: React.ComponentType<React.PropsWithChildren>;
  };
  return {
    Button: ({ label, onPress, testID }: { label: string; onPress: () => void; testID: string }) =>
      ReactModule.createElement(Pressable, { onPress, testID }, ReactModule.createElement(NativeText, null, label)),
    HStack: ({ children }: { children: ReactNode }) => ReactModule.createElement(View, null, children),
    Host: ({ children }: { children: ReactNode }) => ReactModule.createElement(View, null, children),
    Image: ({ systemName }: { systemName: string }) => ReactModule.createElement(NativeText, null, systemName),
    Menu: ({ children, label, testID }: { children: ReactNode; label: ReactNode; testID: string }) => {
      const [visible, setVisible] = ReactModule.useState(false);
      return ReactModule.createElement(
        View,
        null,
        ReactModule.createElement(Pressable, { onPress: () => setVisible((current) => !current), testID }, label),
        visible ? children : null,
      );
    },
    Text: ({ children }: { children: ReactNode }) => ReactModule.createElement(NativeText, null, children),
  };
});
jest.mock('@expo/ui/swift-ui/modifiers', () => ({
  accessibilityLabel: (label: string) => ({ accessibilityLabel: label }),
  foregroundStyle: (color: string) => ({ color }),
}));

describe('GroupsSearchPage', () => {
  let store: ReturnType<typeof createMockStore>;

  beforeEach(() => {
    jest.clearAllMocks();
    groupRequests.length = 0;
    groupsResponse = [GROUP_FIXTURE];
    store = createMockStore();
    store.dispatch(changeLanguage(LANGUAGES.english));
    server.use(
      http.get(`${BASE_URL}/groups`, ({ request }) => {
        groupRequests.push(new URL(request.url));
        return HttpResponse.json(groupsResponse);
      }),
    );
  });

  it('waits for search input to settle before querying the catalog', async () => {
    groupsResponse = [];
    await renderWithProviders(<GroupsSearchPage />, { store });

    expect(screen.getByTestId('groups-search-prompt')).toBeOnTheScreen();
    expect(groupRequests).toHaveLength(0);

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.type(screen.getByPlaceholderText(GROUPS_COPY[LANGUAGES.english].search), '  unknown  ');
    expect(screen.getByTestId('groups-search-loading')).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    await waitFor(() => expect(groupRequests.at(-1)?.searchParams.get('search')).toBe('unknown'));
    expect(await screen.findByText(GROUPS_COPY[LANGUAGES.english].noResults)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('clear-groups-search'));
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(screen.getByTestId('groups-search-prompt')).toBeOnTheScreen();
  });

  it('filters by a selected sport and shows the returned group', async () => {
    await renderWithProviders(<GroupsSearchPage />, { store });
    const user = userEvent.setup();

    await user.press(screen.getByTestId('groups-sport-filter'));
    await user.press(screen.getByTestId('groups-sport-filter-bike'));

    expect(await screen.findByText(GROUP_FIXTURE.name)).toBeOnTheScreen();
    expect(groupRequests.at(-1)?.searchParams.get('sport')).toBe('bike');
    expect(groupRequests.at(-1)?.searchParams.get('scope')).toBe('all');
  });

  it('shows pending groups in search results and opens their detail route', async () => {
    groupsResponse = [
      {
        ...GROUP_FIXTURE,
        id: 'pending-group',
        name: 'Pending hikers',
        description: null,
        locationName: null,
        privacy: 'closed',
        currentMembership: { status: 'pending', role: 'member' },
      },
    ];
    await renderWithProviders(<GroupsSearchPage />, { store });
    const user = userEvent.setup();
    await user.press(screen.getByTestId('groups-sport-filter'));
    await user.press(screen.getByTestId('groups-sport-filter-walk'));

    await user.press(await screen.findByText('Pending hikers'));

    expect(mockPush).toHaveBeenCalledWith('/groups/pending-group');
    expect(screen.queryByText(GROUP_FIXTURE.description!)).not.toBeOnTheScreen();
    expect(screen.queryByText(GROUP_FIXTURE.locationName!)).not.toBeOnTheScreen();
  });

  it('uses Russian sport labels in the filter menu', async () => {
    store.dispatch(changeLanguage(LANGUAGES.russian));
    await renderWithProviders(<GroupsSearchPage />, { store });
    const user = userEvent.setup();

    expect(screen.getByText(GROUPS_COPY[LANGUAGES.russian].allActivities)).toBeOnTheScreen();
    await user.press(screen.getByTestId('groups-sport-filter'));
    await user.press(screen.getByTestId('groups-sport-filter-walk'));
    await user.press(screen.getByTestId('groups-sport-filter'));

    expect(screen.getByText(GROUP_SPORT_LABELS.walk.ru)).toBeOnTheScreen();
  });
});
