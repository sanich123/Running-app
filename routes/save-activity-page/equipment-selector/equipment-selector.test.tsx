import type React from 'react';
import type { ReactNode } from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { LANGUAGES, ROUTES } from '@const/enums';
import { runichApi } from '@R/runich-api/runich-api';
import { changeLanguage } from '@R/slices/settings/settings';
import { BASE_URL } from '@T/utils/handlers';
import { mockStore, setMockUserId } from '@T/utils/mock-store';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import EquipmentSelector from './equipment-selector';

const mockPush = jest.fn();
const mockSetEquipmentId = jest.fn();
let mockActivityParams = { equipmentId: undefined as string | undefined, sport: 'run', isEditingActivity: false };
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@expo/ui/swift-ui', () => {
  const ReactRuntime = jest.requireActual('react') as typeof React;
  const { Pressable, Text, View } = jest.requireActual('react-native');

  return {
    Button: ({ label, onPress, testID }: { label: string; onPress: () => void; testID: string }) =>
      ReactRuntime.createElement(
        Pressable,
        { accessibilityRole: 'button', onPress, testID },
        ReactRuntime.createElement(Text, null, label),
      ),
    HStack: ({ children, modifiers }: { children: ReactNode; modifiers?: { accessibilityLabel?: string }[] }) =>
      ReactRuntime.createElement(
        View,
        { accessibilityLabel: modifiers?.find(({ accessibilityLabel }) => accessibilityLabel)?.accessibilityLabel },
        children,
      ),
    Host: ({ children }: { children: ReactNode }) => ReactRuntime.createElement(View, null, children),
    Image: ({ systemName }: { systemName: string }) => ReactRuntime.createElement(Text, null, systemName),
    Menu: ({ children, label, testID }: { children: ReactNode; label: ReactNode; testID: string }) => {
      const [isOpen, setIsOpen] = ReactRuntime.useState(false);
      return ReactRuntime.createElement(
        View,
        null,
        ReactRuntime.createElement(
          Pressable,
          { accessibilityRole: 'button', testID, onPress: () => setIsOpen(true) },
          label,
        ),
        isOpen ? children : null,
      );
    },
    Text: ({ children }: { children: ReactNode }) => ReactRuntime.createElement(Text, null, children),
  };
});
jest.mock('@expo/ui/swift-ui/modifiers', () => ({
  accessibilityLabel: (label: string) => ({ accessibilityLabel: label }),
  foregroundStyle: (color: string) => ({ color }),
  frame: (options: Record<string, unknown>) => ({ frame: options }),
  lineLimit: (lines: number) => ({ lines }),
  truncationMode: (mode: string) => ({ mode }),
}));
jest.mock('../manual-activity-params', () => ({
  useManualActivityParams: () => mockActivityParams,
  useSetManualActivityParams: () => ({ setEquipmentId: mockSetEquipmentId }),
}));

const equipment = [
  {
    id: 'shoes-1',
    type: 'shoes',
    name: null,
    brand: 'ASICS',
    model: 'Novablast',
    bikeType: null,
    initialDistanceMeters: 0,
    distanceLimitMeters: null,
    isDefault: true,
    retiredAt: null,
    totalDistanceMeters: 10000,
    activityCount: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'shoes-retired',
    type: 'shoes',
    name: 'Old pair',
    brand: null,
    model: null,
    bikeType: null,
    initialDistanceMeters: 0,
    distanceLimitMeters: null,
    isDefault: false,
    retiredAt: '2026-10-01T00:00:00.000Z',
    totalDistanceMeters: 900000,
    activityCount: 20,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'bike-1',
    type: 'bike',
    name: 'City bike',
    brand: 'Trek',
    model: 'FX',
    bikeType: 'city',
    initialDistanceMeters: 0,
    distanceLimitMeters: null,
    isDefault: true,
    retiredAt: null,
    totalDistanceMeters: 25000,
    activityCount: 2,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

describe('EquipmentSelector', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockSetEquipmentId.mockReset();
    mockActivityParams = { equipmentId: undefined, sport: 'run', isEditingActivity: false };
    mockStore.dispatch(runichApi.util.resetApiState());
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
    mockStore.dispatch(setMockUserId('equipment-owner'));
  });

  it('selects the default matching gear when saving a compatible workout', async () => {
    server.use(http.get(`${BASE_URL}/equipment`, () => HttpResponse.json(equipment)));
    await renderWithProviders(<EquipmentSelector />);

    await waitFor(() => expect(mockSetEquipmentId).toHaveBeenCalledWith('shoes-1'));
    expect(screen.getByTestId('equipment-selector-trigger')).toBeOnTheScreen();
    expect(screen.queryByText('City bike')).toBeNull();
  });

  it('allows the user to select no equipment or an active matching item', async () => {
    mockActivityParams = { equipmentId: 'shoes-1', sport: 'run', isEditingActivity: false };
    server.use(http.get(`${BASE_URL}/equipment`, () => HttpResponse.json(equipment)));
    await renderWithProviders(<EquipmentSelector />);

    await fireEvent.press(await screen.findByTestId('equipment-selector-trigger'));
    await fireEvent.press(await screen.findByTestId('equipment-selector-none'));
    expect(mockSetEquipmentId).toHaveBeenCalledWith('none');

    await fireEvent.press(screen.getByTestId('equipment-selector-trigger'));
    await fireEvent.press(await screen.findByTestId('equipment-selector-shoes-1'));
    expect(mockSetEquipmentId).toHaveBeenLastCalledWith('shoes-1');
  });

  it('keeps already assigned retired gear selectable only while editing an activity', async () => {
    mockActivityParams = { equipmentId: 'shoes-retired', sport: 'run', isEditingActivity: true };
    server.use(http.get(`${BASE_URL}/equipment`, () => HttpResponse.json(equipment)));
    await renderWithProviders(<EquipmentSelector />);

    expect(await screen.findByText(/^Old pair$/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('equipment-selector-trigger'));
    await fireEvent.press(await screen.findByTestId('equipment-selector-shoes-retired'));
    expect(mockSetEquipmentId).toHaveBeenCalledWith('shoes-retired');
  });

  it('shows an empty state when only retired gear is available for a new workout', async () => {
    server.use(http.get(`${BASE_URL}/equipment`, () => HttpResponse.json([equipment[1]])));
    await renderWithProviders(<EquipmentSelector />);

    expect(await screen.findByText('Для этого вида спорта экипировки пока нет.')).toBeOnTheScreen();
    expect(screen.queryByText('Old pair')).toBeNull();
  });

  it('provides an add action from the workout selector', async () => {
    server.use(http.get(`${BASE_URL}/equipment`, () => HttpResponse.json([])));
    await renderWithProviders(<EquipmentSelector />);
    await fireEvent.press(await screen.findByTestId('equipment-selector-add'));

    expect(mockPush).toHaveBeenCalledWith({
      pathname: `/${ROUTES.equipment}/${ROUTES.newEquipment}`,
      params: { type: 'shoes' },
    });
  });

  it('omits the selector for sports without matching equipment', async () => {
    mockActivityParams = { equipmentId: undefined, sport: 'swim', isEditingActivity: false };
    await renderWithProviders(<EquipmentSelector />);
    expect(screen.queryByText('Экипировка')).toBeNull();
  });

  it('offers retry when equipment cannot be loaded', async () => {
    server.use(http.get(`${BASE_URL}/equipment`, () => new HttpResponse(null, { status: 500 })));
    await renderWithProviders(<EquipmentSelector />);
    expect(await screen.findByText('Не удалось загрузить экипировку.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Повторить'));
  });
});
