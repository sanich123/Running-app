import { fireEvent, screen } from '@testing-library/react-native';
import { LANGUAGES, ROUTES } from '@const/enums';
import { changeLanguage } from '@R/slices/settings/settings';
import { mockStore } from '@T/utils/mock-store';
import { renderWithProviders } from '@T/utils/test-utils';
import EquipmentActivityItem from './equipment-activity-item';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

describe('EquipmentActivityItem', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockStore.dispatch(changeLanguage(LANGUAGES.english));
  });

  it('shows workout title, date and mileage and opens the workout', async () => {
    await renderWithProviders(
      <EquipmentActivityItem
        activity={{
          id: 'activity-1',
          title: 'Morning ride',
          date: '2026-01-02T00:00:00.000Z',
          sport: 'ride',
          distance: 12500,
          duration: 3600000,
        }}
      />,
    );

    expect(screen.getByText('Morning ride')).toBeOnTheScreen();
    expect(screen.getByText(/12.5 km/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('equipment-activity-activity-1'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: `/${ROUTES.activity}/[id]`, params: { id: 'activity-1' } });
  });

  it('falls back to the sport name when the workout has no title', async () => {
    await renderWithProviders(
      <EquipmentActivityItem
        activity={{
          id: 'activity-2',
          title: null,
          date: '2026-01-02T00:00:00.000Z',
          sport: 'run',
          distance: 0,
          duration: 0,
        }}
      />,
    );
    expect(screen.getByText('run')).toBeOnTheScreen();
  });
});
