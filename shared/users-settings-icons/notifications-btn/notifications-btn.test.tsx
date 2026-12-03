import { fireEvent, screen } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { ROUTES } from '@const/enums';
import { BASE_URL } from '@T/utils/handlers';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import NotificationsBtn from './notifications-btn';
import NotificationsToolbarItem from './notifications-toolbar-item';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useIsFocused: () => true,
}));

describe('NotificationsBtn', () => {
  it('shows the unread count and opens the notifications route', async () => {
    server.use(http.get(`${BASE_URL}/notification/unread-count`, () => HttpResponse.json({ count: 2 })));
    await renderWithProviders(<NotificationsBtn />);

    expect(await screen.findByText('2')).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId('notificationsIcon'), { nativeEvent: { locationX: null, locationY: null } });

    expect(mockPush).toHaveBeenCalledWith(`/${ROUTES.notifications}`);
  });

  it('renders the unread count over the custom iOS toolbar item', async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <NotificationsToolbarItem unreadCount={7} accessibilityLabel="Notifications" onPress={onPress} />,
    );

    expect(screen.getByText('7')).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId('notificationsToolbarItem'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('hides the toolbar badge when there are no unread notifications', async () => {
    await renderWithProviders(
      <NotificationsToolbarItem unreadCount={0} accessibilityLabel="Notifications" onPress={jest.fn()} />,
    );

    expect(screen.queryByTestId('notificationsBadge')).toBeNull();
  });

  it('caps the toolbar badge at 99+', async () => {
    await renderWithProviders(
      <NotificationsToolbarItem unreadCount={120} accessibilityLabel="Notifications" onPress={jest.fn()} />,
    );

    expect(screen.getByText('99+')).toBeOnTheScreen();
  });
});
