import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { LANGUAGES, ROUTES } from '@const/enums';
import { runichApi } from '@R/runich-api/runich-api';
import { changeLanguage } from '@R/slices/settings/settings';
import { EQUIPMENT_ADD_MENU_TEST_IDS } from '@Routes/equipment/const';
import { BASE_URL } from '@T/utils/handlers';
import { mockStore, setMockUserId } from '@T/utils/mock-store';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import EquipmentPage from './equipment-page';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  Stack: {
    Screen: ({ options }: { options: { headerRight?: () => React.ReactNode } }) => options.headerRight?.() ?? null,
  },
  useRouter: () => ({ push: mockPush }),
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
    distanceLimitMeters: 800000,
    isDefault: true,
    retiredAt: null,
    totalDistanceMeters: 12500,
    activityCount: 2,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'bike-1',
    type: 'bike',
    name: 'Commute bike',
    brand: 'Trek',
    model: 'FX',
    bikeType: 'city',
    initialDistanceMeters: 0,
    distanceLimitMeters: null,
    isDefault: false,
    retiredAt: null,
    totalDistanceMeters: 25000,
    activityCount: 3,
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
];

describe('EquipmentPage', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockStore.dispatch(runichApi.util.resetApiState());
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
    mockStore.dispatch(setMockUserId('equipment-owner'));
  });

  it('shows loading while the equipment list is being fetched', async () => {
    server.use(http.get(`${BASE_URL}/equipment`, async () => HttpResponse.json(equipment)));
    await renderWithProviders(<EquipmentPage />);
    expect(await screen.findByTestId('equipment-list-loading')).toBeOnTheScreen();
    expect(await screen.findByText('ASICS Novablast')).toBeOnTheScreen();
  });

  it('groups active shoes, bicycles and manually retired equipment', async () => {
    server.use(http.get(`${BASE_URL}/equipment`, () => HttpResponse.json(equipment)));
    await renderWithProviders(<EquipmentPage />);

    expect(await screen.findByText('Кроссовки')).toBeOnTheScreen();
    expect(screen.getByText('Велосипед')).toBeOnTheScreen();
    expect(screen.getAllByText('Списано')).toHaveLength(2);
    expect(screen.getByText('Commute bike')).toBeOnTheScreen();
    expect(screen.getByText('Old pair')).toBeOnTheScreen();
  });

  it('offers add gear from the empty state and header menu', async () => {
    server.use(http.get(`${BASE_URL}/equipment`, () => HttpResponse.json([])));
    await renderWithProviders(<EquipmentPage />);
    await fireEvent.press(await screen.findByText('Добавить экипировку'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: `/${ROUTES.equipment}/${ROUTES.newEquipment}`,
      params: { type: 'shoes' },
    });

    await fireEvent.press(screen.getByTestId(EQUIPMENT_ADD_MENU_TEST_IDS.trigger));
    await fireEvent.press(screen.getByTestId(EQUIPMENT_ADD_MENU_TEST_IDS.bike));
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: `/${ROUTES.equipment}/${ROUTES.newEquipment}`,
      params: { type: 'bike' },
    });
  });

  it('shows a retry action when the equipment list request fails', async () => {
    let attempts = 0;
    server.use(
      http.get(`${BASE_URL}/equipment`, () => {
        attempts += 1;
        return attempts === 1 ? new HttpResponse(null, { status: 500 }) : HttpResponse.json(equipment);
      }),
    );
    await renderWithProviders(<EquipmentPage />);
    expect(await screen.findByText('Статус 500')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Повторить'));
    await waitFor(() => expect(attempts).toBeGreaterThan(1));
    expect(await screen.findByText('ASICS Novablast')).toBeOnTheScreen();
  });
});
