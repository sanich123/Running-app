import { fireEvent, screen } from '@testing-library/react-native';
import { LANGUAGES } from '@const/enums';
import { changeLanguage } from '@R/slices/settings/settings';
import { mockStore } from '@T/utils/mock-store';
import { renderWithProviders } from '@T/utils/test-utils';
import EquipmentListItem from './equipment-list-item';
import type { EquipmentResponse } from '@R/services/equipment/types';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const item: EquipmentResponse = {
  id: 'gear-1',
  type: 'shoes',
  name: null,
  brand: 'ASICS',
  model: 'Novablast',
  bikeType: null,
  initialDistanceMeters: 1000,
  distanceLimitMeters: 800000,
  isDefault: true,
  retiredAt: null,
  totalDistanceMeters: 31200,
  activityCount: 6,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('EquipmentListItem', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
  });

  it('shows brand, mileage, history count and default state, then opens the item', async () => {
    await renderWithProviders(<EquipmentListItem item={item} />);

    expect(screen.getByText('ASICS Novablast')).toBeOnTheScreen();
    expect(screen.getByText(/31,2 км/)).toBeOnTheScreen();
    expect(screen.getByText(/6 тренировок/)).toBeOnTheScreen();
    expect(screen.getByText(/по умолчанию/i)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('equipment-item-gear-1'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/equipment/[id]', params: { id: 'gear-1' } });
  });

  it('labels retired equipment', async () => {
    await renderWithProviders(<EquipmentListItem item={{ ...item, retiredAt: '2026-10-01T00:00:00.000Z' }} />);
    expect(screen.getByText(/списано/i)).toBeOnTheScreen();
  });
});
