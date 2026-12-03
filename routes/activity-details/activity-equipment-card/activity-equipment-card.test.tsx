import { fireEvent, screen } from '@testing-library/react-native';
import { LANGUAGES } from '@const/enums';
import { changeLanguage } from '@R/slices/settings/settings';
import { mockStore } from '@T/utils/mock-store';
import { renderWithProviders } from '@T/utils/test-utils';
import ActivityEquipmentCard from './activity-equipment-card';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

describe('ActivityEquipmentCard', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
  });

  it('shows the linked bicycle and opens its history', async () => {
    await renderWithProviders(
      <ActivityEquipmentCard
        equipment={{ id: 'gear-bike', type: 'bike', name: null, brand: 'Trek', model: 'Domane' }}
      />,
    );

    expect(screen.getByText('Trek Domane')).toBeOnTheScreen();
    expect(screen.getByText('Велосипед')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('activity-equipment-card'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/equipment/[id]', params: { id: 'gear-bike' } });
  });

  it('shows the shoe label for running equipment', async () => {
    await renderWithProviders(
      <ActivityEquipmentCard
        equipment={{ id: 'gear-shoes', type: 'shoes', name: 'Daily pair', brand: null, model: null }}
      />,
    );
    expect(screen.getByText('Daily pair')).toBeOnTheScreen();
    expect(screen.getByText('Кроссовки')).toBeOnTheScreen();
  });
});
