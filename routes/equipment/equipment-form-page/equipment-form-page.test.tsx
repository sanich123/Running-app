import type { PropsWithChildren } from 'react';
import type * as ReactTypes from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import type * as NativeTypes from 'react-native';
import { LANGUAGES } from '@const/enums';
import { runichApi } from '@R/runich-api/runich-api';
import { changeLanguage } from '@R/slices/settings/settings';
import { BASE_URL } from '@T/utils/handlers';
import { mockStore, setMockUserId } from '@T/utils/mock-store';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import EquipmentFormPage from './equipment-form-page';

const mockBack = jest.fn();
let mockSearchParams: Record<string, string> = {};

jest.mock('@expo/ui', () => {
  const ReactRuntime = jest.requireActual('react') as typeof ReactTypes;
  const Native = jest.requireActual('react-native') as typeof NativeTypes;
  return {
    Host: ({ children, style }: PropsWithChildren<{ style?: object }>) =>
      ReactRuntime.createElement(Native.View, { style }, children),
    Switch: ({
      value,
      onValueChange,
      label,
      testID,
    }: {
      value: boolean;
      onValueChange: (value: boolean) => void;
      label: string;
      testID?: string;
    }) => ReactRuntime.createElement(Native.Switch, { value, onValueChange, accessibilityLabel: label, testID }),
  };
});

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ back: mockBack }),
  useLocalSearchParams: () => mockSearchParams,
}));
jest.mock('@S/error-toast/error-toast', () => ({
  ...jest.requireActual('@S/error-toast/error-toast'),
  errorToast: jest.fn(),
}));

const mockErrorToast = (jest.requireMock('@S/error-toast/error-toast') as { errorToast: jest.Mock }).errorToast;
const existingEquipment = {
  id: 'gear-1',
  type: 'shoes',
  name: 'Daily pair',
  brand: 'ASICS',
  model: 'Novablast',
  bikeType: null,
  initialDistanceMeters: 12000,
  distanceLimitMeters: 800000,
  isDefault: true,
  retiredAt: null,
  totalDistanceMeters: 92000,
  activityCount: 8,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('EquipmentFormPage', () => {
  beforeEach(() => {
    mockBack.mockReset();
    mockErrorToast.mockReset();
    mockSearchParams = { type: 'shoes' };
    mockStore.dispatch(runichApi.util.resetApiState());
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
    mockStore.dispatch(setMockUserId('equipment-owner'));
  });

  it('creates running shoes from brand suggestions and saves mileage settings', async () => {
    let createBody: unknown;
    server.use(
      http.get(`${BASE_URL}/equipment`, () => HttpResponse.json([])),
      http.post(`${BASE_URL}/equipment`, async ({ request }) => {
        createBody = await request.json();
        return HttpResponse.json({ ...existingEquipment, id: 'gear-new' });
      }),
    );
    await renderWithProviders(<EquipmentFormPage />);

    await fireEvent.press(await screen.findByText('ASICS'));
    await fireEvent.changeText(screen.getByTestId('equipment-model-input'), 'Novablast 5');
    await fireEvent.changeText(screen.getByTestId('equipment-initial-distance-input'), '12,5');
    await fireEvent.changeText(screen.getByTestId('equipment-distance-limit-input'), '800');
    await fireEvent.press(screen.getByTestId('equipment-save-button'));

    await waitFor(() =>
      expect(createBody).toEqual(
        expect.objectContaining({
          type: 'shoes',
          brand: 'ASICS',
          model: 'Novablast 5',
          initialDistanceMeters: 12500,
          distanceLimitMeters: 800000,
          isDefault: true,
        }),
      ),
    );
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('shows bicycle-specific options on bicycle creation', async () => {
    mockSearchParams = { type: 'bike' };
    server.use(
      http.get(`${BASE_URL}/equipment`, () => HttpResponse.json([])),
      http.post(`${BASE_URL}/equipment`, () =>
        HttpResponse.json({ ...existingEquipment, type: 'bike', bikeType: 'gravel' }),
      ),
    );
    await renderWithProviders(<EquipmentFormPage />);

    expect(await screen.findByText('Тип велосипеда')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Гравийный'));
    await fireEvent.press(screen.getByTestId('equipment-save-button'));
    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  });

  it('validates negative mileage before sending a request', async () => {
    server.use(http.get(`${BASE_URL}/equipment`, () => HttpResponse.json([])));
    await renderWithProviders(<EquipmentFormPage />);
    await fireEvent.changeText(await screen.findByTestId('equipment-initial-distance-input'), '-1');
    await fireEvent.press(screen.getByTestId('equipment-save-button'));

    expect(mockErrorToast).toHaveBeenCalledWith('Пробег до Runich, км');
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('loads existing values and updates an item', async () => {
    mockSearchParams = { id: 'gear-1', type: 'shoes' };
    let updateBody: unknown;
    server.use(
      http.get(`${BASE_URL}/equipment`, () => HttpResponse.json([existingEquipment])),
      http.get(`${BASE_URL}/equipment/gear-1`, () => HttpResponse.json(existingEquipment)),
      http.patch(`${BASE_URL}/equipment/gear-1`, async ({ request }) => {
        updateBody = await request.json();
        return HttpResponse.json(existingEquipment);
      }),
    );
    await renderWithProviders(<EquipmentFormPage />);

    await waitFor(() => expect(screen.getByTestId('equipment-brand-input').props.value).toBe('ASICS'));
    expect(screen.getByTestId('equipment-initial-distance-input').props.value).toBe('12');
    await fireEvent.changeText(screen.getByTestId('equipment-name-input'), 'Race pair');
    await fireEvent.press(screen.getByTestId('equipment-save-button'));

    await waitFor(() =>
      expect(updateBody).toEqual(expect.objectContaining({ name: 'Race pair', initialDistanceMeters: 12000 })),
    );
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('shows a retry state when an item cannot be loaded', async () => {
    mockSearchParams = { id: 'gear-1' };
    let attempts = 0;
    server.use(
      http.get(`${BASE_URL}/equipment`, () => HttpResponse.json([])),
      http.get(`${BASE_URL}/equipment/gear-1`, () => {
        attempts += 1;
        return attempts === 1 ? new HttpResponse(null, { status: 500 }) : HttpResponse.json(existingEquipment);
      }),
    );
    await renderWithProviders(<EquipmentFormPage />);

    expect(await screen.findByText('Статус 500')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Повторить'));
    await waitFor(() => expect(attempts).toBeGreaterThan(1));
    expect(await screen.findByTestId('equipment-save-button')).toBeOnTheScreen();
  });
});
