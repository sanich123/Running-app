import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { LANGUAGES } from '@const/enums';
import { runichApi } from '@R/runich-api/runich-api';
import { changeLanguage } from '@R/slices/settings/settings';
import { MAP_PAGE_COPY } from '@Routes/map-page/const';
import { ERROR_COMPONENT_TEST_ID } from '@S/error-component/const';
import { MOCK_SERVER_ACTIVITY, MOCK_SERVER_IDS } from '@T/responses/runich';
import { BASE_URL } from '@T/utils/handlers';
import { mockStore, setMockUserId } from '@T/utils/mock-store';
import { errorResponse, loadingResponse } from '@T/utils/response-states';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import MapPage from './map-page';

const mockSearchParams: { id?: string; replay?: string; userId?: string; recordCategory?: string } = {
  id: MOCK_SERVER_IDS.activityId,
};

jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockSearchParams }));
jest.mock('@S/display-activity-map/display-activity-map', () => {
  const { View } = jest.requireActual('react-native');
  return () => <View testID="display-activity-map" />;
});
jest.mock('@S/activity-route-replay/activity-route-replay', () => {
  const { View } = jest.requireActual('react-native');
  return () => <View testID="activity-route-replay" />;
});

describe('MapPage', () => {
  beforeEach(() => {
    mockSearchParams.id = MOCK_SERVER_IDS.activityId;
    delete mockSearchParams.replay;
    delete mockSearchParams.userId;
    delete mockSearchParams.recordCategory;
    mockStore.dispatch(runichApi.util.resetApiState());
    mockStore.dispatch(setMockUserId('map-page-viewer'));
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
  });

  it('renders loading state', async () => {
    server.use(http.get(`${BASE_URL}/activity/${MOCK_SERVER_IDS.activityId}/locations`, loadingResponse));
    await renderWithProviders(<MapPage />);
    expect(screen.getByTestId('map-page-loading')).toBeOnTheScreen();
  });

  it('renders map with server locations', async () => {
    await renderWithProviders(<MapPage />);
    expect(await screen.findByTestId('display-activity-map')).toBeOnTheScreen();
  });

  it('shows a record segment with its time and lets the owner clean and restore the route', async () => {
    mockSearchParams.recordCategory = '1k';
    mockStore.dispatch(setMockUserId(MOCK_SERVER_IDS.userId));
    let routeIsNormalized = false;
    let normalizeRequested = false;
    let restoreRequested = false;
    server.use(
      http.get(`${BASE_URL}/activity/activityId/${MOCK_SERVER_IDS.activityId}`, () =>
        HttpResponse.json({
          ...MOCK_SERVER_ACTIVITY,
          userId: MOCK_SERVER_IDS.userId,
          sport: 'run',
          timeZone: 'UTC',
          hideMap: false,
          routeIsNormalized,
        }),
      ),
      http.get(`${BASE_URL}/activity/${MOCK_SERVER_IDS.activityId}/locations`, () =>
        HttpResponse.json({
          locations: [
            { timestamp: 0, coords: { latitude: 55, longitude: 37 } },
            { timestamp: 10_000, coords: { latitude: 55.001, longitude: 37.001 } },
          ],
          kilometresSplit: [],
          gpsAnomalies: [
            {
              startPointIndex: 0,
              endPointIndex: 1,
              reason: 'speed',
              observedSpeedKmh: 40,
              thresholdSpeedKmh: 30,
              startTimestamp: 0,
              endTimestamp: 10_000,
              coordinates: [
                { latitude: 55, longitude: 37, timestamp: 0 },
                { latitude: 55.001, longitude: 37.001, timestamp: 10_000 },
              ],
            },
          ],
          recordSegment: {
            category: '1k',
            durationMilliseconds: 300_000,
            startAt: '2026-10-01T10:00:00.000Z',
            endAt: '2026-10-01T10:05:00.000Z',
            coordinates: [
              { latitude: 55, longitude: 37, timestamp: 0 },
              { latitude: 55.001, longitude: 37.001, timestamp: 10_000 },
            ],
          },
        }),
      ),
      http.post(`${BASE_URL}/activity/${MOCK_SERVER_IDS.activityId}/normalize-route`, () => {
        normalizeRequested = true;
        routeIsNormalized = true;
        return HttpResponse.json({ normalized: true, routeIsNormalized: true, removedPointCount: 1 });
      }),
      http.post(`${BASE_URL}/activity/${MOCK_SERVER_IDS.activityId}/restore-original-route`, () => {
        restoreRequested = true;
        routeIsNormalized = false;
        return HttpResponse.json({ restored: true, routeIsNormalized: false });
      }),
    );

    await renderWithProviders(<MapPage />);

    expect(await screen.findByText('Рекордный отрезок · 5:00')).toBeOnTheScreen();
    expect(screen.getByText('10:00:00 – 10:05:00')).toBeOnTheScreen();
    expect(screen.getByText('Подозрительные GPS-сегменты: 1')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('normalize-route-button'));
    await waitFor(() => expect(normalizeRequested).toBe(true));
    expect(await screen.findByText(MAP_PAGE_COPY[LANGUAGES.russian].normalized)).toBeOnTheScreen();
    await fireEvent.press(await screen.findByTestId('restore-original-route-button'));
    await waitFor(() => expect(restoreRequested).toBe(true));
    expect(await screen.findByText(MAP_PAGE_COPY[LANGUAGES.russian].restored)).toBeOnTheScreen();
  });

  it('renders error state', async () => {
    server.use(http.get(`${BASE_URL}/activity/${MOCK_SERVER_IDS.activityId}/locations`, errorResponse));
    await renderWithProviders(<MapPage />);
    expect(await screen.findByTestId(ERROR_COMPONENT_TEST_ID)).toBeOnTheScreen();
  });

  it('renders route replay when requested with a profile id', async () => {
    mockSearchParams.replay = '1';
    mockSearchParams.userId = MOCK_SERVER_IDS.userId;
    await renderWithProviders(<MapPage />);

    expect(await screen.findByTestId('activity-route-replay')).toBeOnTheScreen();
    expect(screen.queryByTestId('display-activity-map')).toBeNull();
  });

  it('renders nothing when no activity id is provided', async () => {
    delete mockSearchParams.id;
    await renderWithProviders(<MapPage />);

    expect(screen.queryByTestId('map-page-loading')).toBeNull();
    expect(screen.queryByTestId('display-activity-map')).toBeNull();
    expect(screen.queryByTestId('activity-route-replay')).toBeNull();
  });
});
