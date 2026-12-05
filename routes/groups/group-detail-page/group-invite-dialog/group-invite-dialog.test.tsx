import type React from 'react';
import { fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import type * as ReactNativeTypes from 'react-native';
import { LANGUAGES } from '@const/enums';
import { runichApi } from '@R/runich-api/runich-api';
import { changeLanguage } from '@R/slices/settings/settings';
import { TEST_URLS } from '@T/mocks/const';
import { BASE_URL } from '@T/utils/handlers';
import { mockStore, setMockUserId } from '@T/utils/mock-store';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import { GROUP_INVITATION_LIMIT, GROUPS_COPY } from '../../const';
import GroupInviteDialog from './group-invite-dialog';

const mockSuccessToast = jest.fn();
const mockErrorToast = jest.fn();
jest.mock('@S/success-toast/success-toast', () => ({
  successToast: (...args: unknown[]) => mockSuccessToast(...args),
}));
jest.mock('@S/error-toast/error-toast', () => ({ errorToast: (...args: unknown[]) => mockErrorToast(...args) }));
jest.mock('@gorhom/bottom-sheet', () => {
  const ReactModule = jest.requireActual<typeof React>('react');
  const { Pressable, ScrollView, View } = jest.requireActual<typeof ReactNativeTypes>('react-native');
  const BottomSheetModal = ReactModule.forwardRef<
    unknown,
    {
      backdropComponent?: (props: {
        animatedIndex: unknown;
        animatedPosition: unknown;
        onPress?: () => void;
        style: unknown;
      }) => React.ReactNode;
      children?: React.ReactNode;
      onDismiss?: () => void;
    }
  >((props, ref) => {
    ReactModule.useImperativeHandle(ref, () => ({ present: () => {}, dismiss: () => props.onDismiss?.() }));
    const backdrop = props.backdropComponent?.({
      animatedIndex: {},
      animatedPosition: {},
      onPress: props.onDismiss,
      style: {},
    });
    return ReactModule.createElement(View, null, backdrop, props.children);
  });
  const BottomSheetBackdrop = ({ onPress, pressBehavior }: { onPress?: () => void; pressBehavior?: string }) =>
    ReactModule.createElement(Pressable, {
      accessibilityRole: 'button',
      onPress: pressBehavior === 'close' ? onPress : undefined,
      testID: 'group-invite-backdrop',
    });

  return {
    __esModule: true,
    BottomSheetBackdrop,
    BottomSheetModal,
    BottomSheetModalProvider: View,
    BottomSheetScrollView: ScrollView,
    BottomSheetView: View,
  };
});

describe('GroupInviteDialog', () => {
  const onDismiss = jest.fn();
  const copy = GROUPS_COPY[LANGUAGES.english];
  let inviteRequest: unknown;

  beforeEach(() => {
    jest.clearAllMocks();
    inviteRequest = undefined;
    mockStore.dispatch(runichApi.util.resetApiState());
    mockStore.dispatch(setMockUserId('inviter-1'));
    mockStore.dispatch(changeLanguage(LANGUAGES.english));
    server.use(
      http.get(`${BASE_URL}/friend/inviter-1/followers`, () =>
        HttpResponse.json([
          {
            id: 'follow-1',
            userId: 'follower-1',
            friendId: 'inviter-1',
            profileId: 'profile-1',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            user: { profile: { name: 'Alice', surname: 'Runner', profilePhoto: TEST_URLS.avatar } },
          },
          {
            id: 'follow-2',
            userId: 'member-1',
            friendId: 'inviter-1',
            profileId: 'profile-2',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            user: { profile: { name: 'Already', surname: 'Member', profilePhoto: null } },
          },
        ]),
      ),
      http.get(`${BASE_URL}/groups/group-1/members`, () =>
        HttpResponse.json([
          { userId: 'member-1', role: 'member', status: 'active', joinedAt: new Date().toISOString(), profile: null },
        ]),
      ),
      http.post(`${BASE_URL}/groups/group-1/invitations`, async ({ request }) => {
        inviteRequest = await request.json();
        return HttpResponse.json({ sentCount: 1, skippedCount: 0 });
      }),
    );
  });

  it('selects followers, excludes current members, and sends invitations', async () => {
    await renderWithProviders(
      <GroupInviteDialog groupId="group-1" groupName="Morning runners" visible onDismiss={onDismiss} />,
    );

    expect(screen.getByText(copy.inviteDialogTitle.replace('{group}', 'Morning runners'))).toBeOnTheScreen();
    expect(screen.getByTestId('group-invite-send')).toBeOnTheScreen();
    expect(await screen.findByTestId('group-invite-followers-list')).toBeOnTheScreen();
    expect(await screen.findByText('Alice Runner')).toBeOnTheScreen();
    expect(screen.getByTestId('group-invite-avatar-follower-1').props.source).toEqual({ uri: TEST_URLS.avatar });
    expect(screen.queryByText('Already Member')).toBeNull();
    expect(screen.getByTestId('group-invite-send')).toBeDisabled();

    await userEvent.press(screen.getByTestId('group-invite-follower-follower-1'));
    expect(screen.getByTestId('group-invite-send')).toBeEnabled();
    await fireEvent.press(screen.getByTestId('group-invite-send'));

    await waitFor(() => expect(inviteRequest).toEqual({ inviteeUserIds: ['follower-1'] }));
    expect(mockSuccessToast).toHaveBeenCalledWith(copy.inviteSent.replace('{count}', '1'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('shows an empty state and keeps invitation sending unavailable when there are no eligible followers', async () => {
    server.use(
      http.get(`${BASE_URL}/groups/group-1/members`, () =>
        HttpResponse.json([
          { userId: 'follower-1', role: 'member', status: 'active', joinedAt: new Date().toISOString(), profile: null },
          { userId: 'member-1', role: 'member', status: 'active', joinedAt: new Date().toISOString(), profile: null },
        ]),
      ),
    );

    await renderWithProviders(
      <GroupInviteDialog groupId="group-1" groupName="Morning runners" visible onDismiss={onDismiss} />,
    );

    expect(await screen.findByText(copy.inviteNoFollowers)).toBeOnTheScreen();
    expect(screen.getByTestId('group-invite-send')).toBeDisabled();
  });

  it('limits each invitation request to the server-supported recipient count', async () => {
    server.use(
      http.get(`${BASE_URL}/friend/inviter-1/followers`, () =>
        HttpResponse.json(
          Array.from({ length: GROUP_INVITATION_LIMIT + 1 }, (_, index) => ({
            id: `follow-${index + 1}`,
            userId: `follower-${index + 1}`,
            friendId: 'inviter-1',
            profileId: `profile-${index + 1}`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            user: { profile: { name: 'Follower', surname: String(index + 1), profilePhoto: null } },
          })),
        ),
      ),
      http.get(`${BASE_URL}/groups/group-1/members`, () => HttpResponse.json([])),
    );

    await renderWithProviders(
      <GroupInviteDialog groupId="group-1" groupName="Morning runners" visible onDismiss={onDismiss} />,
    );
    await screen.findByTestId('group-invite-follower-follower-1');
    for (let index = 1; index <= GROUP_INVITATION_LIMIT; index += 1) {
      await userEvent.press(screen.getByTestId(`group-invite-follower-follower-${index}`));
    }

    expect(await screen.findByTestId('group-invite-selection-limit')).toHaveTextContent(copy.inviteSelectionLimit);
    expect(screen.getByTestId(`group-invite-follower-follower-${GROUP_INVITATION_LIMIT + 1}`)).toBeDisabled();
    expect(screen.getByTestId('group-invite-send')).toBeEnabled();
  }, 15_000);

  it('deselects a follower and closes the sheet when the backdrop is pressed', async () => {
    await renderWithProviders(
      <GroupInviteDialog groupId="group-1" groupName="Morning runners" visible onDismiss={onDismiss} />,
    );
    const user = userEvent.setup();
    const follower = await screen.findByTestId('group-invite-follower-follower-1');

    await user.press(follower);
    expect(screen.getByTestId('group-invite-send')).toBeEnabled();
    await user.press(follower);
    expect(screen.getByTestId('group-invite-send')).toBeDisabled();
    await user.press(screen.getByTestId('group-invite-backdrop'));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('shows follower initials when the follower has no profile photo', async () => {
    server.use(
      http.get(`${BASE_URL}/friend/inviter-1/followers`, () =>
        HttpResponse.json([
          {
            id: 'follow-1',
            userId: 'follower-1',
            friendId: 'inviter-1',
            profileId: 'profile-1',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            user: { profile: { name: 'Alice', surname: 'Runner', profilePhoto: null } },
          },
        ]),
      ),
    );

    await renderWithProviders(
      <GroupInviteDialog groupId="group-1" groupName="Morning runners" visible onDismiss={onDismiss} />,
    );

    expect(await screen.findByText('AR')).toBeOnTheScreen();
  });

  it('shows a fallback for unnamed followers and reports when no invite was sent', async () => {
    server.use(
      http.get(`${BASE_URL}/friend/inviter-1/followers`, () =>
        HttpResponse.json([
          {
            id: 'follow-unnamed',
            userId: 'unnamed-follower',
            friendId: 'inviter-1',
            profileId: 'profile-unnamed',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            user: { profile: null },
          },
        ]),
      ),
      http.get(`${BASE_URL}/groups/group-1/members`, () => HttpResponse.json([])),
      http.post(`${BASE_URL}/groups/group-1/invitations`, () => HttpResponse.json({ sentCount: 0, skippedCount: 1 })),
    );

    await renderWithProviders(
      <GroupInviteDialog groupId="group-1" groupName="Morning runners" visible onDismiss={onDismiss} />,
    );
    await userEvent.press(await screen.findByTestId('group-invite-follower-unnamed-follower'));
    await userEvent.press(screen.getByTestId('group-invite-send'));

    await waitFor(() => expect(mockSuccessToast).toHaveBeenCalledWith(copy.inviteNoneSent));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('retries loading followers after a feed error', async () => {
    let followerRequests = 0;
    server.use(
      http.get(`${BASE_URL}/friend/inviter-1/followers`, () => {
        followerRequests += 1;
        return followerRequests === 1
          ? new HttpResponse(null, { status: 500 })
          : HttpResponse.json([
              {
                id: 'follow-retry',
                userId: 'follower-retry',
                friendId: 'inviter-1',
                profileId: 'profile-retry',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                user: { profile: { name: 'Retry', surname: 'Runner', profilePhoto: null } },
              },
            ]);
      }),
      http.get(`${BASE_URL}/groups/group-1/members`, () => HttpResponse.json([])),
    );

    await renderWithProviders(
      <GroupInviteDialog groupId="group-1" groupName="Morning runners" visible onDismiss={onDismiss} />,
    );
    await screen.findByText(copy.inviteLoadError);
    await userEvent.press(screen.getByText(copy.inviteRetry));

    expect(await screen.findByText('Retry Runner')).toBeOnTheScreen();
    expect(followerRequests).toBe(2);
  });

  it('keeps the selected followers visible when sending fails', async () => {
    server.use(http.post(`${BASE_URL}/groups/group-1/invitations`, () => new HttpResponse(null, { status: 500 })));

    await renderWithProviders(
      <GroupInviteDialog groupId="group-1" groupName="Morning runners" visible onDismiss={onDismiss} />,
    );
    await userEvent.press(await screen.findByTestId('group-invite-follower-follower-1'));
    await userEvent.press(screen.getByTestId('group-invite-send'));

    await waitFor(() => expect(mockErrorToast).toHaveBeenCalledWith(copy.inviteError, expect.anything()));
    expect(screen.getByText('Alice Runner')).toBeOnTheScreen();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('shows the empty state when no signed-in user is available', async () => {
    mockStore.dispatch(setMockUserId(''));

    await renderWithProviders(
      <GroupInviteDialog groupId="group-1" groupName="Morning runners" visible onDismiss={onDismiss} />,
    );

    expect(await screen.findByText(copy.inviteNoFollowers)).toBeOnTheScreen();
  });
});
