import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { clearSubscriptionSnapshot, setSubscriptionSnapshot } from '@R/slices/subscription/subscription';
import { MOCK_LOCATION } from '@T/mocks/mock-location';
import { mockStore, setMockUserId } from '@T/utils/mock-store';
import { renderWithProviders } from '@T/utils/test-utils';
import {
  appendLocationToJournal,
  createLocationJournal,
  readLocationJournal,
  removeLocationJournal,
} from '@U/location/location-journal';
import { MANUAL_ACTIVITY_ROUTE_IMPORT } from '../const';
import SaveResult from './save-result';
import type { ImportedActivityRouteDraft } from '../import-route';

let mockManualActivityParams: Record<string, string> = { mode: 'tracked', cameraVisible: 'false' };
const mockSetParams = jest.fn();
const mockPickManualActivityRoute = jest.fn<Promise<ImportedActivityRouteDraft | null>, []>();
const mockErrorToast = jest.fn();
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockManualActivityParams,
  useRouter: () => ({ replace: jest.fn(), setParams: mockSetParams }),
}));
jest.mock('../date-picker/date-time-picker/date-time-picker', () => ({ __esModule: true, default: () => null }));
jest.mock('../date-picker-web/date-picker-web', () => ({ __esModule: true, default: () => null }));
jest.mock('../import-route', () => ({
  pickManualActivityRoute: () => mockPickManualActivityRoute(),
  UNSUPPORTED_ACTIVITY_ROUTE_FORMAT: 'unsupported-activity-route-format',
}));
jest.mock('@S/error-toast/error-toast', () => ({ errorToast: (...args: unknown[]) => mockErrorToast(...args) }));

function createRouteJournal() {
  const routeJournalId = createLocationJournal({ activate: false });
  appendLocationToJournal(routeJournalId, MOCK_LOCATION);
  appendLocationToJournal(routeJournalId, {
    ...MOCK_LOCATION,
    timestamp: MOCK_LOCATION.timestamp + 1_000,
    coords: { ...MOCK_LOCATION.coords, longitude: MOCK_LOCATION.coords.longitude + 0.01 },
  });
  return routeJournalId;
}

describe('save activity page', () => {
  beforeEach(() => {
    mockManualActivityParams = { mode: 'tracked', cameraVisible: 'false' };
    mockPickManualActivityRoute.mockReset();
    mockErrorToast.mockReset();
    mockSetParams.mockReset();
    mockStore.dispatch(clearSubscriptionSnapshot());
    mockStore.dispatch(setMockUserId('save-page-user'));
  });

  it('renders the activity editor controls', async () => {
    mockManualActivityParams = { mode: 'manual', cameraVisible: 'false' };
    await renderWithProviders(<SaveResult />);
    expect(screen.getByTestId('activity-title-input')).toBeOnTheScreen();
  });

  it('keeps the editor visible when the camera mode parameter is enabled', async () => {
    mockManualActivityParams = { mode: 'manual', cameraVisible: 'true' };
    await renderWithProviders(<SaveResult />);
    expect(screen.getByTestId('activity-title-input')).toBeOnTheScreen();
  });

  it('shows the media picker without a subscription', async () => {
    await renderWithProviders(<SaveResult />);

    expect(screen.queryByText('Фото и видео доступны по подписке Runich Plus')).not.toBeOnTheScreen();
    expect(screen.getByTestId('upload-gallery-button')).toBeOnTheScreen();
  });

  it('shows the media picker for an active subscription', async () => {
    mockStore.dispatch(
      setSubscriptionSnapshot({
        userId: 'save-page-user',
        isPremium: true,
        status: 'active',
        provider: 'manual',
        productId: 'annual',
        startsAt: '2026-01-01T00:00:00.000Z',
        expiresAt: '2099-01-01T00:00:00.000Z',
        cancelAtPeriodEnd: false,
      }),
    );

    await renderWithProviders(<SaveResult />);

    expect(screen.getByTestId('upload-gallery-button')).toBeOnTheScreen();
    expect(screen.queryByText('Фото и видео доступны по подписке Runich Plus')).not.toBeOnTheScreen();
  });

  it('replaces an imported route and applies its distance, date, and capped duration', async () => {
    const previousRouteJournalId = createRouteJournal();
    const routeJournalId = createRouteJournal();
    mockManualActivityParams = {
      mode: 'manual',
      cameraVisible: 'false',
      importedRouteJournalId: previousRouteJournalId,
    };
    mockPickManualActivityRoute.mockResolvedValue({
      routeJournalId,
      pointCount: 2,
      distanceMeters: 450_000,
      startedAt: Date.parse('2025-06-30T22:17:10Z'),
      durationMilliseconds: 49 * 60 * 60 * 1000,
    });
    const user = userEvent.setup();

    await renderWithProviders(<SaveResult />);
    expect(screen.getByText(MANUAL_ACTIVITY_ROUTE_IMPORT.russian.replaceRoute)).toBeOnTheScreen();
    expect(screen.getByText(MANUAL_ACTIVITY_ROUTE_IMPORT.russian.routeImported(2))).toBeOnTheScreen();
    await user.press(screen.getByTestId('manual-activity-import-route'));

    await waitFor(() =>
      expect(mockSetParams).toHaveBeenCalledWith({
        importedRouteJournalId: routeJournalId,
        manualDistance: '300.00',
        manualDate: '2025-06-30T22:17:10.000Z',
        manualHours: '48',
        manualMinutes: '0',
        manualSeconds: '0',
      }),
    );
    expect(readLocationJournal(previousRouteJournalId)).toBeNull();
    removeLocationJournal(routeJournalId);
  });

  it('removes an imported route from the manual editor', async () => {
    const routeJournalId = createRouteJournal();
    mockManualActivityParams = { mode: 'manual', cameraVisible: 'false', importedRouteJournalId: routeJournalId };
    const user = userEvent.setup();

    await renderWithProviders(<SaveResult />);
    await user.press(screen.getByLabelText(MANUAL_ACTIVITY_ROUTE_IMPORT.russian.removeRoute));

    expect(readLocationJournal(routeJournalId)).toBeNull();
    expect(mockSetParams).toHaveBeenCalledWith({ importedRouteJournalId: '' });
  });

  it('keeps the existing editor values when route picking is cancelled', async () => {
    mockManualActivityParams = { mode: 'manual', cameraVisible: 'false' };
    mockPickManualActivityRoute.mockResolvedValue(null);
    const user = userEvent.setup();

    await renderWithProviders(<SaveResult />);
    await user.press(screen.getByTestId('manual-activity-import-route'));

    await waitFor(() => expect(mockPickManualActivityRoute).toHaveBeenCalledTimes(1));
    expect(mockSetParams).not.toHaveBeenCalled();
    expect(mockErrorToast).not.toHaveBeenCalled();
  });

  it('shows a format-specific message for unsupported route files', async () => {
    mockManualActivityParams = { mode: 'manual', cameraVisible: 'false' };
    mockPickManualActivityRoute.mockRejectedValue(new Error('unsupported-activity-route-format'));
    const user = userEvent.setup();

    await renderWithProviders(<SaveResult />);
    await user.press(screen.getByTestId('manual-activity-import-route'));

    await waitFor(() =>
      expect(mockErrorToast).toHaveBeenCalledWith(MANUAL_ACTIVITY_ROUTE_IMPORT.russian.unsupportedFormat, undefined),
    );
  });

  it('shows the generic message when an imported route cannot be read', async () => {
    mockManualActivityParams = { mode: 'manual', cameraVisible: 'false' };
    const error = new Error('read failed');
    mockPickManualActivityRoute.mockRejectedValue(error);
    const user = userEvent.setup();

    await renderWithProviders(<SaveResult />);
    await user.press(screen.getByTestId('manual-activity-import-route'));

    await waitFor(() =>
      expect(mockErrorToast).toHaveBeenCalledWith(MANUAL_ACTIVITY_ROUTE_IMPORT.russian.importFailed, error),
    );
  });
});
