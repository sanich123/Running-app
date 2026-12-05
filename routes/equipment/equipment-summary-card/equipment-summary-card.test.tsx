import { fireEvent, screen } from '@testing-library/react-native';
import { LANGUAGES } from '@const/enums';
import { changeLanguage } from '@R/slices/settings/settings';
import { mockStore } from '@T/utils/mock-store';
import { renderWithProviders } from '@T/utils/test-utils';
import EquipmentSummaryCard from './equipment-summary-card';
import type { EquipmentResponse } from '@R/services/equipment/types';

const equipment: EquipmentResponse = {
  id: 'gear-1',
  type: 'shoes',
  name: null,
  brand: 'ASICS',
  model: 'Novablast',
  bikeType: null,
  initialDistanceMeters: 0,
  distanceLimitMeters: 100000,
  isDefault: true,
  retiredAt: null,
  totalDistanceMeters: 100000,
  activityCount: 12,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('EquipmentSummaryCard', () => {
  const onEdit = jest.fn();
  const onRetire = jest.fn();
  const onRestore = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
  });

  it('shows mileage progress and leaves retirement as an explicit user action', async () => {
    await renderWithProviders(
      <EquipmentSummaryCard
        equipment={equipment}
        language={LANGUAGES.russian}
        isUpdating={false}
        onEdit={onEdit}
        onRetire={onRetire}
        onRestore={onRestore}
      />,
    );

    expect(screen.getByText('100 / 100 км')).toBeOnTheScreen();
    expect(screen.getByText(/Вы сами решаете/)).toBeOnTheScreen();
    expect(screen.getByText('ASICS Novablast')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Списать экипировку'));
    expect(onRetire).toHaveBeenCalledTimes(1);
    expect(onRestore).not.toHaveBeenCalled();
  });

  it('offers restore instead of retire for a manually retired item', async () => {
    await renderWithProviders(
      <EquipmentSummaryCard
        equipment={{ ...equipment, retiredAt: '2026-11-01T00:00:00.000Z', distanceLimitMeters: null }}
        language={LANGUAGES.russian}
        isUpdating={false}
        onEdit={onEdit}
        onRetire={onRetire}
        onRestore={onRestore}
      />,
    );

    expect(screen.getByText('Списано')).toBeOnTheScreen();
    expect(screen.queryByText(/Вы сами решаете/)).toBeNull();
    await fireEvent.press(screen.getByText('Вернуть в использование'));
    expect(onRestore).toHaveBeenCalledTimes(1);
  });
});
