import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { LANGUAGES, ROUTES } from '@const/enums';
import { runichApi } from '@R/runich-api/runich-api';
import { changeLanguage } from '@R/slices/settings/settings';
import { EQUIPMENT_COPY } from '@Routes/equipment/const';
import { BASE_URL } from '@T/utils/handlers';
import { mockStore, setMockUserId } from '@T/utils/mock-store';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import EquipmentDetailPage from './equipment-detail-page';

const mockPush = jest.fn();
let mockEquipmentId = 'gear-1';
jest.mock('expo-router', () => ({
  ...require('@T/utils/expo-router-toolbar-mock').createExpoRouterToolbarMock({
    menuTestIds: { ellipsis: 'equipment-actions-menu-trigger' },
  }),
  useRouter: () => ({ push: mockPush }),
  useLocalSearchParams: () => ({ id: mockEquipmentId }),
}));
jest.mock('@S/error-toast/error-toast', () => ({
  ...jest.requireActual('@S/error-toast/error-toast'),
  errorToast: jest.fn(),
}));

const mockErrorToast = (jest.requireMock('@S/error-toast/error-toast') as { errorToast: jest.Mock }).errorToast;
const equipment = {
  id: 'gear-1',
  type: 'shoes',
  name: null,
  brand: 'ASICS',
  model: 'Novablast',
  bikeType: null,
  initialDistanceMeters: 10000,
  distanceLimitMeters: 800000,
  isDefault: true,
  retiredAt: null,
  totalDistanceMeters: 42000,
  activityCount: 2,
  createdAt: '2026-01-01T00:00:00.000Z',
};
const activities = [
  {
    id: 'activity-1',
    title: 'Easy run',
    date: '2026-01-02T00:00:00.000Z',
    sport: 'run',
    distance: 12000,
    duration: 3600000,
  },
];

describe('EquipmentDetailPage', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockErrorToast.mockReset();
    mockEquipmentId = 'gear-1';
    mockStore.dispatch(runichApi.util.resetApiState());
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
    mockStore.dispatch(setMockUserId('equipment-owner'));
  });

  it('shows the mileage summary and linked workouts, and opens a workout', async () => {
    server.use(
      http.get(`${BASE_URL}/equipment/gear-1`, () => HttpResponse.json(equipment)),
      http.get(`${BASE_URL}/equipment/gear-1/activities`, () =>
        HttpResponse.json({ activities, hasMore: false, nextCursor: null }),
      ),
    );
    await renderWithProviders(<EquipmentDetailPage />);

    expect(await screen.findByText('ASICS Novablast')).toBeOnTheScreen();
    expect(await screen.findByText('Easy run')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('equipment-activity-activity-1'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: `/${ROUTES.activity}/[id]`, params: { id: 'activity-1' } });
  });

  it('requires an explicit confirmation before retiring equipment', async () => {
    let retired = false;
    let updateBody: unknown;
    server.use(
      http.get(`${BASE_URL}/equipment/gear-1`, () =>
        HttpResponse.json({
          ...equipment,
          retiredAt: retired ? '2026-12-03T00:00:00.000Z' : null,
          isDefault: !retired,
        }),
      ),
      http.get(`${BASE_URL}/equipment/gear-1/activities`, () =>
        HttpResponse.json({ activities, hasMore: false, nextCursor: null }),
      ),
      http.patch(`${BASE_URL}/equipment/gear-1`, async ({ request }) => {
        updateBody = await request.json();
        retired = true;
        return HttpResponse.json({ ...equipment, retiredAt: '2026-12-03T00:00:00.000Z', isDefault: false });
      }),
    );
    await renderWithProviders(<EquipmentDetailPage />);
    await screen.findByText('ASICS Novablast');

    await fireEvent.press(screen.getByTestId('equipment-actions-menu-trigger'));
    await fireEvent.press(await screen.findByText(EQUIPMENT_COPY.russian.retire));
    expect(await screen.findByText(EQUIPMENT_COPY.russian.retireConfirmTitle)).toBeOnTheScreen();
    expect(updateBody).toBeUndefined();
    await fireEvent.press(screen.getByTestId('confirm-dialog-confirm-button'));

    await waitFor(() => expect(updateBody).toEqual({ isRetired: true }));
    expect(await screen.findByText(EQUIPMENT_COPY.russian.retired)).toBeOnTheScreen();
  });

  it('restores retired gear directly when the user chooses the restore action', async () => {
    let updateBody: unknown;
    server.use(
      http.get(`${BASE_URL}/equipment/gear-1`, () =>
        HttpResponse.json({ ...equipment, retiredAt: '2026-10-01T00:00:00.000Z', isDefault: false }),
      ),
      http.get(`${BASE_URL}/equipment/gear-1/activities`, () =>
        HttpResponse.json({ activities: [], hasMore: false, nextCursor: null }),
      ),
      http.patch(`${BASE_URL}/equipment/gear-1`, async ({ request }) => {
        updateBody = await request.json();
        return HttpResponse.json({ ...equipment, retiredAt: null, isDefault: false });
      }),
    );
    await renderWithProviders(<EquipmentDetailPage />);

    await screen.findByText('ASICS Novablast');
    await fireEvent.press(screen.getByTestId('equipment-actions-menu-trigger'));
    await fireEvent.press(await screen.findByText(EQUIPMENT_COPY.russian.restore));
    await waitFor(() => expect(updateBody).toEqual({ isRetired: false }));
    expect(await screen.findByText(EQUIPMENT_COPY.russian.noHistory)).toBeOnTheScreen();
  });

  it('opens the edit form for the selected equipment', async () => {
    server.use(
      http.get(`${BASE_URL}/equipment/gear-1`, () => HttpResponse.json(equipment)),
      http.get(`${BASE_URL}/equipment/gear-1/activities`, () =>
        HttpResponse.json({ activities: [], hasMore: false, nextCursor: null }),
      ),
    );
    await renderWithProviders(<EquipmentDetailPage />);
    await screen.findByText('ASICS Novablast');
    await fireEvent.press(screen.getByTestId('equipment-actions-menu-trigger'));
    await fireEvent.press(await screen.findByText(EQUIPMENT_COPY.russian.edit));

    expect(mockPush).toHaveBeenCalledWith({
      pathname: `/${ROUTES.equipment}/${ROUTES.newEquipment}`,
      params: { id: 'gear-1', type: 'shoes' },
    });
  });

  it('shows a paginated activity history', async () => {
    let activityCalls = 0;
    server.use(
      http.get(`${BASE_URL}/equipment/gear-1`, () => HttpResponse.json(equipment)),
      http.get(`${BASE_URL}/equipment/gear-1/activities`, () => {
        activityCalls += 1;
        return activityCalls === 1
          ? HttpResponse.json({ activities, hasMore: true, nextCursor: 'activity-1' })
          : HttpResponse.json({
              activities: [{ ...activities[0], id: 'activity-2', title: 'Long run' }],
              hasMore: false,
              nextCursor: null,
            });
      }),
    );
    await renderWithProviders(<EquipmentDetailPage />);
    await screen.findByText('Easy run');
    await fireEvent.press(screen.getByText('Показать ещё'));

    expect(await screen.findByText('Long run')).toBeOnTheScreen();
    expect(activityCalls).toBeGreaterThan(1);
  });

  it('shows an error and retry action when equipment cannot be loaded', async () => {
    let attempts = 0;
    server.use(
      http.get(`${BASE_URL}/equipment/gear-1`, () => {
        attempts += 1;
        return attempts === 1 ? new HttpResponse(null, { status: 500 }) : HttpResponse.json(equipment);
      }),
      http.get(`${BASE_URL}/equipment/gear-1/activities`, () =>
        HttpResponse.json({ activities: [], hasMore: false, nextCursor: null }),
      ),
    );
    await renderWithProviders(<EquipmentDetailPage />);
    expect(await screen.findByText('Статус 500')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Повторить'));
    await waitFor(() => expect(attempts).toBeGreaterThan(1));
    expect(await screen.findByText('ASICS Novablast')).toBeOnTheScreen();
  });
});
