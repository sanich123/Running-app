import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { StyleSheet } from 'react-native';
import { MAX_MOBILE_WIDTH } from '@const/const';
import { LANGUAGES, ROUTES } from '@const/enums';
import { runichApi } from '@R/runich-api/runich-api';
import { changeLanguage } from '@R/slices/settings/settings';
import { NOTIFICATION_COPY } from '@Routes/notifications/constants';
import { ERROR_COMPONENT_COPY } from '@S/error-component/const';
import { TEST_URLS } from '@T/mocks/const';
import { BASE_URL } from '@T/utils/handlers';
import { mockStore, setMockUserId } from '@T/utils/mock-store';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import NotificationsPage from './notifications-page';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  Stack: {
    Screen: ({ options }: { options: { headerRight?: () => React.ReactNode } }) => options.headerRight?.() ?? null,
  },
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('@S/error-toast/error-toast', () => ({ errorToast: jest.fn() }));
const mockErrorToast = (jest.requireMock('@S/error-toast/error-toast') as { errorToast: jest.Mock }).errorToast;

describe('NotificationsPage', () => {
  beforeEach(() => {
    mockStore.dispatch(runichApi.util.resetApiState());
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
    mockStore.dispatch(setMockUserId('notification-owner'));
    mockPush.mockReset();
  });

  it('lists unread notifications, marks a tapped item as read, and opens its activity', async () => {
    let readRequest = false;
    server.use(
      http.get(`${BASE_URL}/notification`, () =>
        HttpResponse.json({
          notifications: [
            {
              id: 'notification-1',
              type: 'activity-like',
              targetType: 'activity',
              targetId: 'activity-1',
              relatedId: null,
              actorName: 'Alice',
              actorSurname: 'Runner',
              actorProfilePhoto: null,
              content: null,
              createdAt: new Date().toISOString(),
              readAt: null,
            },
          ],
          hasMore: false,
          nextCursor: null,
        }),
      ),
      http.get(`${BASE_URL}/notification/unread-count`, () => HttpResponse.json(1)),
      http.patch(`${BASE_URL}/notification/notification-1/read`, () => {
        readRequest = true;
        return HttpResponse.json({ updated: 1 });
      }),
    );

    await renderWithProviders(<NotificationsPage />);

    expect(
      await screen.findByText(NOTIFICATION_COPY.russian.activityLikeTitle.replace('{actor}', 'Alice Runner')),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('unread-notification-1')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('notification-notification-1'));

    await waitFor(() => expect(readRequest).toBe(true));
    expect(await screen.findByTestId('notification-details-dialog')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('open-notification-target'));
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith(`/${ROUTES.activity}/activity-1`));
  });

  it('shows the complete moderation notification text and its type icon in a dialog', async () => {
    const message =
      'Report 9a411abd has been reviewed: we could not confirm a violation. If you have new evidence, submit a new report with the added details.';
    server.use(
      http.get(`${BASE_URL}/notification`, () =>
        HttpResponse.json({
          notifications: [
            {
              id: 'moderation-decision',
              type: 'moderation-report-decision',
              targetType: 'moderation-report',
              targetId: 'report-1',
              relatedId: null,
              actorName: null,
              actorSurname: null,
              actorProfilePhoto: null,
              content: message,
              createdAt: new Date().toISOString(),
              readAt: null,
            },
          ],
          hasMore: false,
          nextCursor: null,
        }),
      ),
      http.get(`${BASE_URL}/notification/unread-count`, () => HttpResponse.json(1)),
      http.patch(`${BASE_URL}/notification/moderation-decision/read`, () => HttpResponse.json({ updated: 1 })),
    );

    await renderWithProviders(<NotificationsPage />);

    expect(await screen.findByTestId('notification-avatar-moderation-decision')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('notification-moderation-decision'));

    const messageElements = await screen.findAllByText(message);
    expect(messageElements).toHaveLength(2);
    expect(messageElements.some((element) => element.props.selectable === true)).toBe(true);
    expect(screen.queryByTestId('open-notification-target')).toBeNull();
  });

  it('accepts a group invitation and opens the group', async () => {
    const invitation = {
      id: 'group-invitation-1',
      type: 'group-invite',
      actionStatus: 'pending',
      targetType: 'group-invitation',
      targetId: 'group-1',
      relatedId: null,
      actorName: 'Alice',
      actorSurname: 'Runner',
      actorProfilePhoto: null,
      content: 'Morning runners',
      createdAt: new Date().toISOString(),
      readAt: null,
    };
    let responseStatus = '';
    server.use(
      http.get(`${BASE_URL}/notification`, () =>
        HttpResponse.json({ notifications: [invitation], hasMore: false, nextCursor: null }),
      ),
      http.get(`${BASE_URL}/notification/unread-count`, () => HttpResponse.json(1)),
      http.patch(`${BASE_URL}/notification/group-invitation-1/read`, () => HttpResponse.json({ updated: 1 })),
      http.patch(`${BASE_URL}/groups/group-1/invitations/group-invitation-1`, async ({ request }) => {
        responseStatus = String(((await request.json()) as { status: string }).status);
        return HttpResponse.json({ groupId: 'group-1', status: responseStatus });
      }),
    );

    await renderWithProviders(<NotificationsPage />);
    expect(await screen.findByText('Alice Runner приглашает вас в группу')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('notification-group-invitation-1'));
    await screen.findByTestId('accept-group-invitation');
    expect(screen.getByTestId('decline-group-invitation')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('accept-group-invitation'));

    await waitFor(() => expect(responseStatus).toBe('accepted'));
    expect(mockPush).toHaveBeenCalledWith('/groups/group-1');
    await waitFor(() => expect(screen.queryByTestId('notification-details-dialog')).toBeNull());
  });

  it('declines a group invitation without opening the group', async () => {
    const invitation = {
      id: 'group-invitation-2',
      type: 'group-invite',
      actionStatus: 'pending',
      targetType: 'group-invitation',
      targetId: 'group-2',
      relatedId: null,
      actorName: 'Alice',
      actorSurname: 'Runner',
      actorProfilePhoto: null,
      content: 'Evening runners',
      createdAt: new Date().toISOString(),
      readAt: null,
    };
    let responseStatus = '';
    server.use(
      http.get(`${BASE_URL}/notification`, () =>
        HttpResponse.json({ notifications: [invitation], hasMore: false, nextCursor: null }),
      ),
      http.get(`${BASE_URL}/notification/unread-count`, () => HttpResponse.json(1)),
      http.patch(`${BASE_URL}/notification/group-invitation-2/read`, () => HttpResponse.json({ updated: 1 })),
      http.patch(`${BASE_URL}/groups/group-2/invitations/group-invitation-2`, async ({ request }) => {
        responseStatus = String(((await request.json()) as { status: string }).status);
        return HttpResponse.json({ groupId: 'group-2', status: responseStatus });
      }),
    );

    await renderWithProviders(<NotificationsPage />);
    await screen.findByText('Alice Runner приглашает вас в группу');
    await fireEvent.press(screen.getByTestId('notification-group-invitation-2'));
    await fireEvent.press(await screen.findByTestId('decline-group-invitation'));

    await waitFor(() => expect(responseStatus).toBe('declined'));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('keeps both choices open and reports a failed group invitation response', async () => {
    const invitation = {
      id: 'group-invitation-error',
      type: 'group-invite',
      actionStatus: 'pending',
      targetType: 'group-invitation',
      targetId: 'group-3',
      relatedId: null,
      actorName: 'Alice',
      actorSurname: 'Runner',
      actorProfilePhoto: null,
      content: 'Weekend runners',
      createdAt: new Date().toISOString(),
      readAt: null,
    };
    server.use(
      http.get(`${BASE_URL}/notification`, () =>
        HttpResponse.json({ notifications: [invitation], hasMore: false, nextCursor: null }),
      ),
      http.get(`${BASE_URL}/notification/unread-count`, () => HttpResponse.json(1)),
      http.patch(`${BASE_URL}/notification/group-invitation-error/read`, () => HttpResponse.json({ updated: 1 })),
      http.patch(
        `${BASE_URL}/groups/group-3/invitations/group-invitation-error`,
        () => new HttpResponse(null, { status: 500 }),
      ),
    );

    await renderWithProviders(<NotificationsPage />);
    await screen.findByText('Alice Runner приглашает вас в группу');
    await fireEvent.press(screen.getByTestId('notification-group-invitation-error'));
    await fireEvent.press(await screen.findByTestId('accept-group-invitation'));
    await waitFor(() =>
      expect(mockErrorToast).toHaveBeenCalledWith(
        NOTIFICATION_COPY.russian.groupInviteResponseError,
        expect.anything(),
      ),
    );
    expect(screen.getByTestId('decline-group-invitation')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('decline-group-invitation'));
    await waitFor(() => expect(mockErrorToast).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId('accept-group-invitation')).toBeOnTheScreen();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('marks an unread notification as read without opening the activity', async () => {
    let isRead = false;
    const notification = {
      id: 'notification-mark-read',
      type: 'comment',
      targetType: 'activity',
      targetId: 'activity-2',
      relatedId: 'comment-2',
      actorName: 'Alice',
      actorSurname: 'Runner',
      actorProfilePhoto: null,
      content: 'A comment',
      createdAt: new Date().toISOString(),
      readAt: null,
    };
    server.use(
      http.get(`${BASE_URL}/notification`, () =>
        HttpResponse.json({
          notifications: [{ ...notification, readAt: isRead ? new Date().toISOString() : null }],
          hasMore: false,
          nextCursor: null,
        }),
      ),
      http.get(`${BASE_URL}/notification/unread-count`, () => HttpResponse.json(isRead ? 0 : 1)),
      http.patch(`${BASE_URL}/notification/notification-mark-read/read`, () => {
        isRead = true;
        return HttpResponse.json({ updated: 1 });
      }),
    );

    await renderWithProviders(<NotificationsPage />);
    await screen.findByText(NOTIFICATION_COPY.russian.commentTitle.replace('{actor}', 'Alice Runner'));
    await fireEvent.press(screen.getByTestId('markNotificationRead-notification-mark-read'));

    await waitFor(() => expect(isRead).toBe(true));
    await waitFor(() => expect(screen.queryByTestId('markNotificationRead-notification-mark-read')).toBeNull());
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('shows actor initials when the notification avatar image fails to load', async () => {
    server.use(
      http.get(`${BASE_URL}/notification`, () =>
        HttpResponse.json({
          notifications: [
            {
              id: 'notification-avatar-error',
              type: 'activity-like',
              targetType: 'activity',
              targetId: 'activity-3',
              relatedId: null,
              actorName: 'Alice',
              actorSurname: 'Runner',
              actorProfilePhoto: TEST_URLS.alicePhoto,
              content: null,
              createdAt: new Date().toISOString(),
              readAt: null,
            },
          ],
          hasMore: false,
          nextCursor: null,
        }),
      ),
      http.get(`${BASE_URL}/notification/unread-count`, () => HttpResponse.json(1)),
    );

    await renderWithProviders(<NotificationsPage />);
    const avatarImage = await screen.findByTestId('notification-avatar-notification-avatar-error');
    expect(avatarImage.props.source).toEqual({ uri: TEST_URLS.alicePhoto });

    await fireEvent(avatarImage, 'onError', { nativeEvent: { error: 'Not found' } });

    expect(await screen.findByText('A')).toBeOnTheScreen();
  });

  it('marks all notifications as read', async () => {
    let readAllRequest = false;
    server.use(
      http.get(`${BASE_URL}/notification`, () =>
        HttpResponse.json({ notifications: [], hasMore: false, nextCursor: null }),
      ),
      http.get(`${BASE_URL}/notification/unread-count`, () => HttpResponse.json(2)),
      http.patch(`${BASE_URL}/notification/read-all`, () => {
        readAllRequest = true;
        return HttpResponse.json({ updated: 2 });
      }),
    );

    await renderWithProviders(<NotificationsPage />);
    await waitFor(() =>
      expect(screen.getByTestId('markAllNotificationsReadButton').props.accessibilityState.disabled).toBe(false),
    );
    await fireEvent.press(screen.getByTestId('markAllNotificationsReadButton'));

    await waitFor(() => expect(readAllRequest).toBe(true));
  });

  it('shows an error state and retries the feed request', async () => {
    let requests = 0;
    server.use(
      http.get(`${BASE_URL}/notification`, () => {
        requests += 1;
        return requests === 1
          ? new HttpResponse(null, { status: 500 })
          : HttpResponse.json({ notifications: [], hasMore: false, nextCursor: null });
      }),
      http.get(`${BASE_URL}/notification/unread-count`, () => HttpResponse.json(0)),
    );

    await renderWithProviders(<NotificationsPage />);
    await screen.findByText(NOTIFICATION_COPY.russian.loadError);
    await fireEvent.press(screen.getByText(ERROR_COMPONENT_COPY[LANGUAGES.russian].retry));
    await screen.findByText(NOTIFICATION_COPY.russian.empty);
    expect(requests).toBe(2);
    expect(screen.getByTestId('markAllNotificationsReadButton').props.accessibilityState.disabled).toBe(true);
  });

  it('uses the full available width on a narrow screen', async () => {
    const useWindowDimensions = jest.spyOn(require('react-native'), 'useWindowDimensions').mockReturnValue({
      width: MAX_MOBILE_WIDTH - 1,
      height: 800,
      scale: 1,
      fontScale: 1,
    });

    try {
      await renderWithProviders(<NotificationsPage />);
      expect(StyleSheet.flatten(screen.getByTestId('notificationsContent').props.style).width).toBe('100%');
    } finally {
      useWindowDimensions.mockRestore();
    }
  });

  it('loads the next cursor page', async () => {
    const requestedCursors: string[] = [];
    const first = {
      id: 'notification-page-1',
      type: 'unknown',
      targetType: 'profile',
      targetId: 'profile-1',
      relatedId: null,
      actorName: null,
      actorSurname: null,
      actorProfilePhoto: TEST_URLS.exampleComPhoto,
      content: null,
      createdAt: new Date().toISOString(),
      readAt: new Date().toISOString(),
    };
    server.use(
      http.get(`${BASE_URL}/notification`, ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor') ?? '';
        requestedCursors.push(cursor);
        return cursor
          ? HttpResponse.json({
              notifications: [{ ...first, id: 'notification-page-2' }],
              hasMore: false,
              nextCursor: null,
            })
          : HttpResponse.json({ notifications: [first], hasMore: true, nextCursor: 'cursor-1' });
      }),
      http.get(`${BASE_URL}/notification/unread-count`, () => HttpResponse.json(0)),
    );

    await renderWithProviders(<NotificationsPage />);
    await screen.findByText(NOTIFICATION_COPY.russian.genericTitle);
    await fireEvent(screen.getByTestId('notificationsList'), 'onEndReached');
    await screen.findByTestId('notification-notification-page-2');
    expect(requestedCursors).toEqual(['', 'cursor-1']);
  });

  it('handles failed mark-read and mark-all requests while keeping unknown targets in the feed', async () => {
    const feedItem = {
      id: 'notification-other',
      type: 'unknown',
      targetType: 'profile',
      targetId: 'profile-1',
      relatedId: null,
      actorName: null,
      actorSurname: null,
      actorProfilePhoto: null,
      content: 'A note',
      createdAt: new Date().toISOString(),
      readAt: null,
    };
    server.use(
      http.get(`${BASE_URL}/notification`, () =>
        HttpResponse.json({ notifications: [feedItem], hasMore: false, nextCursor: null }),
      ),
      http.get(`${BASE_URL}/notification/unread-count`, () => HttpResponse.json(1)),
      http.patch(`${BASE_URL}/notification/notification-other/read`, () => new HttpResponse(null, { status: 500 })),
      http.patch(`${BASE_URL}/notification/read-all`, () => new HttpResponse(null, { status: 500 })),
    );

    await renderWithProviders(<NotificationsPage />);
    await screen.findByText('A note');
    await fireEvent.press(screen.getByTestId('notification-notification-other'));
    await waitFor(() =>
      expect(mockErrorToast).toHaveBeenCalledWith(NOTIFICATION_COPY.russian.markReadError, expect.anything()),
    );
    await fireEvent.press(screen.getByTestId('markAllNotificationsReadButton'));
    await waitFor(() =>
      expect(mockErrorToast).toHaveBeenCalledWith(NOTIFICATION_COPY.russian.markAllReadError, expect.anything()),
    );
    expect(mockPush).not.toHaveBeenCalled();
  });
});
