import type React from 'react';
import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { delay, http, HttpResponse } from 'msw';
import { Platform } from 'react-native';
import { ROUTES } from '@const/enums';
import { runichApi } from '@R/runich-api/runich-api';
import { UserProfileAvatarTestIds } from '@S/avatar/user-profile-avatar/const';
import { ERROR_COMPONENT_TEST_ID } from '@S/error-component/const';
import { MOCK_SERVER_IDS, MOCK_SERVER_PROFILE } from '@T/responses/runich';
import { BASE_URL } from '@T/utils/handlers';
import { mockStore, setMockUserId } from '@T/utils/mock-store';
import { errorResponse, loadingResponse } from '@T/utils/response-states';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import ProfilePage from './profile-page';

const mockPathname = `/${ROUTES.profile}`;
const mockPush = jest.fn();
let mockProfileRouteId: string | undefined = MOCK_SERVER_IDS.userId;
const originalPlatformOS = Platform.OS;
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void | (() => void)) => {
    const { useEffect } = jest.requireActual('react') as typeof React;
    useEffect(callback, [callback]);
  },
  useLocalSearchParams: () => ({ id: mockProfileRouteId }),
  usePathname: () => mockPathname,
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('@S/user-list-item/follow-unfollow-btn/follow-unfollow-btn', () => {
  const { View } = jest.requireActual('react-native');
  return () => <View testID="profile-follow" />;
});
jest.mock('../statistics/profile-statistics/profile-statistics', () => {
  const { View } = jest.requireActual('react-native');
  return () => <View testID="profile-statistics" />;
});
jest.mock('../users-counter/users-counter', () => {
  const { View } = jest.requireActual('react-native');
  return ({ variant, isHidden }: { variant: string; isHidden?: boolean }) => (
    <View testID={`profile-users-counter-${variant}`} accessibilityLabel={isHidden ? 'hidden' : 'visible'} />
  );
});

describe('ProfilePage', () => {
  beforeEach(() => {
    mockProfileRouteId = MOCK_SERVER_IDS.userId;
    mockPush.mockReset();
    mockStore.dispatch(runichApi.util.resetApiState());
    mockStore.dispatch(setMockUserId(MOCK_SERVER_IDS.userId));
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalPlatformOS });
  });

  it('renders loading state', async () => {
    server.use(http.get(`${BASE_URL}/user/${MOCK_SERVER_IDS.userId}/profile`, loadingResponse));
    await renderWithProviders(<ProfilePage />);
    expect(screen.getByTestId('profile-page-skeleton')).toBeOnTheScreen();
    expect(screen.getByTestId('profile-skeleton-avatar')).toBeOnTheScreen();
    expect(screen.getByTestId('profile-skeleton-name')).toBeOnTheScreen();
    expect(screen.getByTestId('profile-skeleton-followers')).toBeOnTheScreen();
    expect(screen.getByTestId('profile-skeleton-statistics')).toBeOnTheScreen();
  });

  it('keeps the loading state while profile sections are loading', async () => {
    let hasLoadedProfile = false;
    let hasStartedMediaRequest = false;
    server.use(
      http.get(`${BASE_URL}/user/${MOCK_SERVER_IDS.userId}/profile`, () => {
        hasLoadedProfile = true;
        return HttpResponse.json(MOCK_SERVER_PROFILE);
      }),
      http.get(`${BASE_URL}/activity/${MOCK_SERVER_IDS.userId}/media`, async () => {
        hasStartedMediaRequest = true;
        await delay('infinite');
        return HttpResponse.json({ media: [], hasMore: false, nextCursor: null });
      }),
    );

    await renderWithProviders(<ProfilePage />);

    await waitFor(() => expect(hasLoadedProfile).toBe(true));
    await waitFor(() => expect(hasStartedMediaRequest).toBe(true));
    expect(screen.getByTestId('profile-page-skeleton')).toBeOnTheScreen();
    expect(screen.queryByText(`${MOCK_SERVER_PROFILE.name} ${MOCK_SERVER_PROFILE.surname}`)).not.toBeOnTheScreen();
  });

  it('renders the profile returned by the server', async () => {
    await renderWithProviders(<ProfilePage />);
    expect(await screen.findByText(`${MOCK_SERVER_PROFILE.name} ${MOCK_SERVER_PROFILE.surname}`)).toBeOnTheScreen();
    expect(screen.getByTestId(UserProfileAvatarTestIds.success)).toHaveProp('source', {
      uri: MOCK_SERVER_PROFILE.profilePhoto,
    });
    expect(screen.getByTestId('profile-statistics')).toBeOnTheScreen();
    expect(screen.getByTestId('profile-users-counter-whoUserFollows')).toBeOnTheScreen();
  });

  it('opens the profile running records page', async () => {
    const user = userEvent.setup();
    await renderWithProviders(<ProfilePage />);

    expect(await screen.findByTestId('profile-records-button')).toBeOnTheScreen();
    await user.press(screen.getByTestId('profile-records-button'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: `/${ROUTES.records}`,
      params: { userId: MOCK_SERVER_IDS.userId },
    });
  });

  it('uses the signed-in user when the route has no profile id', async () => {
    mockProfileRouteId = undefined;
    let requestedProfileId = '';
    server.use(
      http.get(`${BASE_URL}/user/:userId/profile`, ({ params }) => {
        requestedProfileId = String(params.userId);
        return HttpResponse.json(MOCK_SERVER_PROFILE);
      }),
    );

    await renderWithProviders(<ProfilePage />);

    expect(await screen.findByText(`${MOCK_SERVER_PROFILE.name} ${MOCK_SERVER_PROFILE.surname}`)).toBeOnTheScreen();
    expect(requestedProfileId).toBe(MOCK_SERVER_IDS.userId);
  });

  it('hides following and followers lists from other users when enabled', async () => {
    mockStore.dispatch(runichApi.util.resetApiState());
    mockStore.dispatch(setMockUserId('another-user-id'));
    server.use(
      http.get(`${BASE_URL}/user/${MOCK_SERVER_IDS.userId}/profile`, () =>
        HttpResponse.json({ ...MOCK_SERVER_PROFILE, hideFollowingList: true }),
      ),
    );

    await renderWithProviders(<ProfilePage />);
    await screen.findByText(`${MOCK_SERVER_PROFILE.name} ${MOCK_SERVER_PROFILE.surname}`);

    expect(screen.queryByTestId('profile-community-section')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('profile-users-counter-whoUserFollows')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('profile-users-counter-whoFollowsUser')).not.toBeOnTheScreen();
  });

  it('hides total activity statistics from other users when enabled', async () => {
    mockStore.dispatch(runichApi.util.resetApiState());
    mockStore.dispatch(setMockUserId('another-user-id'));
    server.use(
      http.get(`${BASE_URL}/user/${MOCK_SERVER_IDS.userId}/profile`, () =>
        HttpResponse.json({ ...MOCK_SERVER_PROFILE, hideActivityStatistics: true }),
      ),
    );

    await renderWithProviders(<ProfilePage />);
    await screen.findByText(`${MOCK_SERVER_PROFILE.name} ${MOCK_SERVER_PROFILE.surname}`);

    expect(screen.queryByTestId('profile-statistics')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('profile-records-button')).not.toBeOnTheScreen();
  });

  it('hides the follow control when the profile disallows new followers', async () => {
    mockStore.dispatch(setMockUserId('another-user-id'));
    server.use(
      http.get(`${BASE_URL}/user/${MOCK_SERVER_IDS.userId}/profile`, () =>
        HttpResponse.json({ ...MOCK_SERVER_PROFILE, allowNewFollowers: false }),
      ),
    );

    await renderWithProviders(<ProfilePage />);
    await screen.findByText(`${MOCK_SERVER_PROFILE.name} ${MOCK_SERVER_PROFILE.surname}`);

    expect(screen.queryByTestId('profile-follow')).not.toBeOnTheScreen();
  });

  it('shows public profile sections and follow action to another user', async () => {
    mockStore.dispatch(setMockUserId('another-user-id'));
    server.use(
      http.get(`${BASE_URL}/user/${MOCK_SERVER_IDS.userId}/profile`, () =>
        HttpResponse.json({ ...MOCK_SERVER_PROFILE, allowNewFollowers: true }),
      ),
    );

    await renderWithProviders(<ProfilePage />);

    expect(await screen.findByTestId('profile-follow')).toBeOnTheScreen();
    expect(screen.getByTestId('profile-community-section')).toBeOnTheScreen();
    expect(screen.getByTestId('profile-statistics')).toBeOnTheScreen();
    expect(screen.queryByTestId('profile-privacy-settings-button')).not.toBeOnTheScreen();
  });

  it('keeps privacy settings out of the profile page', async () => {
    await renderWithProviders(<ProfilePage />);
    await screen.findByText(`${MOCK_SERVER_PROFILE.name} ${MOCK_SERVER_PROFILE.surname}`);
    expect(screen.queryByTestId('profile-privacy-settings-button')).not.toBeOnTheScreen();
    expect(screen.queryByText(/Видимость профиля, подписки/)).not.toBeOnTheScreen();
  });

  it('keeps maps and routes available on mobile', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    await renderWithProviders(<ProfilePage />);
    await screen.findByText(`${MOCK_SERVER_PROFILE.name} ${MOCK_SERVER_PROFILE.surname}`);

    expect(screen.getByTestId('profile-maps-button')).toBeOnTheScreen();
    expect(screen.getByTestId('profile-routes-button')).toBeOnTheScreen();
    expect(screen.getByTestId('profile-equipment-button')).toBeOnTheScreen();
  });

  it('keeps equipment available while hiding maps and routes on web', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' });
    await renderWithProviders(<ProfilePage />);
    await screen.findByText(`${MOCK_SERVER_PROFILE.name} ${MOCK_SERVER_PROFILE.surname}`);

    expect(screen.queryByTestId('profile-maps-button')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('profile-routes-button')).not.toBeOnTheScreen();
    expect(screen.getByTestId('profile-equipment-button')).toBeOnTheScreen();
  });

  it('opens the equipment list from the owner profile', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    await renderWithProviders(<ProfilePage />);
    await screen.findByText(`${MOCK_SERVER_PROFILE.name} ${MOCK_SERVER_PROFILE.surname}`);

    await userEvent.press(screen.getByTestId('profile-equipment-button'));

    expect(mockPush).toHaveBeenCalledWith('/equipment');
  });

  it('opens the profile photo in a modal', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${BASE_URL}/user/${MOCK_SERVER_IDS.userId}/profile`, () =>
        HttpResponse.json({ ...MOCK_SERVER_PROFILE, profilePhotoBlurhash: 'profile-modal-blurhash' }),
      ),
    );
    await renderWithProviders(<ProfilePage />);
    const avatarButton = await screen.findByTestId('profile-avatar-open-button');

    await user.press(avatarButton);

    expect(await screen.findByTestId('profile-photo-modal-image')).toHaveProp(
      'placeholder',
      'blurhash:/profile-modal-blurhash',
    );
    await user.press(screen.getByTestId('profile-photo-modal-close'));
    expect(screen.queryByTestId('profile-photo-modal-image')).not.toBeOnTheScreen();
  });

  it('loads media previews for the viewed profile', async () => {
    const viewedUserId = MOCK_SERVER_IDS.userId;
    const loggedInUserId = 'another-user-id';
    let requestedUrl = '';
    mockStore.dispatch(setMockUserId(loggedInUserId));
    server.use(
      http.get(`${BASE_URL}/activity/${viewedUserId}/media`, ({ request }) => {
        requestedUrl = request.url;
        return HttpResponse.json({ media: [], hasMore: false, nextCursor: null });
      }),
      http.get(`${BASE_URL}/activity/${loggedInUserId}/media`, () => {
        throw new Error('The logged-in user id must not be used for the viewed profile media request');
      }),
    );

    await renderWithProviders(<ProfilePage />);
    await screen.findByText(`${MOCK_SERVER_PROFILE.name} ${MOCK_SERVER_PROFILE.surname}`);

    expect(requestedUrl).toContain(`/activity/${viewedUserId}/media?take=4`);
  });

  it('hides the media preview from other users when profile photos are private', async () => {
    const viewedUserId = MOCK_SERVER_IDS.userId;
    let mediaRequests = 0;
    mockStore.dispatch(setMockUserId('another-user-id'));
    server.use(
      http.get(`${BASE_URL}/user/${viewedUserId}/profile`, () =>
        HttpResponse.json({ ...MOCK_SERVER_PROFILE, hideProfilePhotos: true }),
      ),
      http.get(`${BASE_URL}/activity/${viewedUserId}/media`, () => {
        mediaRequests += 1;
        return HttpResponse.json({ media: [], hasMore: false, nextCursor: null });
      }),
    );

    await renderWithProviders(<ProfilePage />);
    await screen.findByText(`${MOCK_SERVER_PROFILE.name} ${MOCK_SERVER_PROFILE.surname}`);

    expect(mediaRequests).toBe(0);
    expect(screen.queryByTestId('profile-privacy-settings-button')).not.toBeOnTheScreen();
  });

  it('shows private profile sections and settings to the profile owner', async () => {
    let mediaRequests = 0;
    server.use(
      http.get(`${BASE_URL}/user/${MOCK_SERVER_IDS.userId}/profile`, () =>
        HttpResponse.json({
          ...MOCK_SERVER_PROFILE,
          hideProfilePhotos: true,
          hideFollowingList: true,
          hideActivityStatistics: true,
          allowNewFollowers: false,
        }),
      ),
      http.get(`${BASE_URL}/activity/${MOCK_SERVER_IDS.userId}/media`, () => {
        mediaRequests += 1;
        return HttpResponse.json({
          media: [
            {
              id: 'owner-private-profile-photo',
              activityId: 'profile-activity',
              url: 'https://images.example.test/private-profile-photo.jpg',
              thumbnail: null,
              blurhash: null,
              mediaReviewStatus: 'approved',
            },
          ],
          hasMore: false,
          nextCursor: null,
        });
      }),
    );

    await renderWithProviders(<ProfilePage />);

    expect(await screen.findByTestId('profile-activity-media-owner-private-profile-photo')).toBeOnTheScreen();
    expect(screen.getByTestId('profile-community-section')).toBeOnTheScreen();
    expect(screen.getByTestId('profile-statistics')).toBeOnTheScreen();
    expect(screen.queryByTestId('profile-privacy-settings-button')).not.toBeOnTheScreen();
    expect(screen.queryByTestId('profile-follow')).not.toBeOnTheScreen();
    expect(mediaRequests).toBe(1);
  });

  it('shows watch import on Android for the profile owner', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    await renderWithProviders(<ProfilePage />);

    expect(await screen.findByTestId('watch-import-profile-row')).toBeOnTheScreen();
  });

  it('shows watch import on iOS for the profile owner', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    await renderWithProviders(<ProfilePage />);

    expect(await screen.findByText(`${MOCK_SERVER_PROFILE.name} ${MOCK_SERVER_PROFILE.surname}`)).toBeOnTheScreen();
    expect(screen.getByTestId('watch-import-profile-row')).toBeOnTheScreen();
  });

  it('renders error state', async () => {
    server.use(http.get(`${BASE_URL}/user/${MOCK_SERVER_IDS.userId}/profile`, errorResponse));
    await renderWithProviders(<ProfilePage />);
    expect(await screen.findByTestId(ERROR_COMPONENT_TEST_ID)).toBeOnTheScreen();
  });
});
