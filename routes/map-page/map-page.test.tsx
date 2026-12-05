import { fireEvent, screen } from '@testing-library/react-native';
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

const mockSearchParams: { id?: string; replay?: string; userId?: string; recordCategory?: string; raw?: string } = {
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
    delete mockSearchParams.raw;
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

  it('requests every raw route point when opened from the route picker', async () => {
    let requestedRaw: string | null = null;
    mockSearchParams.raw = 'true';
    server.use(
      http.get(`${BASE_URL}/activity/${MOCK_SERVER_IDS.activityId}/locations`, ({ request }) => {
        requestedRaw = new URL(request.url).searchParams.get('raw');
        return HttpResponse.json({
          locations: [
            { timestamp: 0, coords: { latitude: 55, longitude: 37 } },
            { timestamp: 10_000, coords: { latitude: 55.001, longitude: 37.001 } },
          ],
          kilometresSplit: [],
          gpsAnomalies: [],
        });
      }),
    );

    await renderWithProviders(<MapPage />);

    expect(await screen.findByTestId('display-activity-map')).toBeOnTheScreen();
    expect(requestedRaw).toBe('true');
  });

  it('shows a record segment and keeps the GPS cleanup action hidden for now', async () => {
    const copy = MAP_PAGE_COPY[LANGUAGES.russian];
    mockSearchParams.recordCategory = '1k';
    mockStore.dispatch(setMockUserId(MOCK_SERVER_IDS.userId));
    server.use(
      http.get(`${BASE_URL}/activity/activityId/${MOCK_SERVER_IDS.activityId}`, () =>
        HttpResponse.json({
          ...MOCK_SERVER_ACTIVITY,
          userId: MOCK_SERVER_IDS.userId,
          sport: 'run',
          timeZone: 'UTC',
          hideMap: false,
          routeIsNormalized: false,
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
            {
              startPointIndex: 1,
              endPointIndex: 2,
              reason: 'time-gap',
              observedSpeedKmh: null,
              thresholdSpeedKmh: 30,
              startTimestamp: 10_000,
              endTimestamp: 40_000,
              coordinates: [
                { latitude: 55.001, longitude: 37.001, timestamp: 10_000 },
                { latitude: 55.002, longitude: 37.002, timestamp: 40_000 },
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
    );

    await renderWithProviders(<MapPage />);

    expect(await screen.findByText(MAP_PAGE_COPY[LANGUAGES.russian].recordSegment)).toBeOnTheScreen();
    expect(screen.getByText('5:00 · 10:00:00 – 10:05:00')).toBeOnTheScreen();
    expect(screen.getByText(copy.gpsAnomalies.replace('{count}', '2'))).toBeOnTheScreen();
    expect(screen.queryByTestId('normalize-route-button')).toBeNull();
    expect(screen.queryByTestId('restore-original-route-button')).toBeNull();

    const recordSegmentToggle = screen.getByTestId('record-segment-highlight-toggle');
    const gpsAnomaliesToggle = screen.getByTestId('gps-anomalies-highlight-toggle');
    expect(recordSegmentToggle.props.accessibilityState.selected).toBe(false);
    expect(gpsAnomaliesToggle.props.accessibilityState.selected).toBe(false);

    await fireEvent.press(recordSegmentToggle);
    expect(recordSegmentToggle.props.accessibilityState.selected).toBe(true);

    await fireEvent.press(gpsAnomaliesToggle);
    expect(recordSegmentToggle.props.accessibilityState.selected).toBe(false);
    expect(gpsAnomaliesToggle.props.accessibilityState.selected).toBe(true);
    expect(screen.getByTestId('gps-anomaly-focus-count')).toHaveTextContent('1/2');
    expect(screen.getByTestId('gps-anomaly-explanation')).toHaveTextContent(
      copy.gpsAnomalySpeedReason.replace('{speed}', '40').replace('{threshold}', '30'),
    );

    await fireEvent.press(screen.getByTestId('gps-anomaly-focus-next'));
    expect(screen.getByTestId('gps-anomaly-focus-count')).toHaveTextContent('2/2');
    expect(screen.getByTestId('gps-anomaly-explanation')).toHaveTextContent(
      copy.gpsAnomalyTimeGapReason.replace('{gap}', '0:30'),
    );

    await fireEvent.press(screen.getByTestId('gps-anomaly-focus-next'));
    expect(screen.getByTestId('gps-anomaly-focus-count')).toHaveTextContent('1/2');
    await fireEvent.press(screen.getByTestId('gps-anomaly-focus-previous'));
    expect(screen.getByTestId('gps-anomaly-focus-count')).toHaveTextContent('2/2');

    await fireEvent.press(gpsAnomaliesToggle);
    expect(gpsAnomaliesToggle.props.accessibilityState.selected).toBe(false);
  });

  it('hides another user’s map when the activity owner disables map sharing', async () => {
    mockStore.dispatch(changeLanguage(LANGUAGES.english));
    let locationsRequestCount = 0;
    server.use(
      http.get(`${BASE_URL}/activity/activityId/${MOCK_SERVER_IDS.activityId}`, () =>
        HttpResponse.json({ ...MOCK_SERVER_ACTIVITY, userId: 'another-owner', hideMap: true }),
      ),
      http.get(`${BASE_URL}/activity/${MOCK_SERVER_IDS.activityId}/locations`, () => {
        locationsRequestCount += 1;
        return HttpResponse.json({ locations: [], kilometresSplit: [] });
      }),
    );

    await renderWithProviders(<MapPage />);

    expect(await screen.findByText(MAP_PAGE_COPY[LANGUAGES.english].hiddenMap)).toBeOnTheScreen();
    expect(screen.queryByTestId('display-activity-map')).toBeNull();
    expect(locationsRequestCount).toBe(0);
  });

  it('restores a normalized route for its owner', async () => {
    mockStore.dispatch(setMockUserId(MOCK_SERVER_IDS.userId));
    let restoreRequestCount = 0;
    server.use(
      http.get(`${BASE_URL}/activity/activityId/${MOCK_SERVER_IDS.activityId}`, () =>
        HttpResponse.json({
          ...MOCK_SERVER_ACTIVITY,
          userId: MOCK_SERVER_IDS.userId,
          hideMap: false,
          routeIsNormalized: true,
        }),
      ),
      http.post(`${BASE_URL}/activity/${MOCK_SERVER_IDS.activityId}/restore-original-route`, () => {
        restoreRequestCount += 1;
        return HttpResponse.json({ routeIsNormalized: false, restored: true });
      }),
    );

    await renderWithProviders(<MapPage />);
    await fireEvent.press(await screen.findByTestId('restore-original-route-button'));

    expect(await screen.findByText(MAP_PAGE_COPY[LANGUAGES.russian].restored)).toBeOnTheScreen();
    expect(restoreRequestCount).toBe(1);
  });

  it('renders error state', async () => {
    server.use(http.get(`${BASE_URL}/activity/${MOCK_SERVER_IDS.activityId}/locations`, errorResponse));
    await renderWithProviders(<MapPage />);
    expect(await screen.findByTestId(ERROR_COMPONENT_TEST_ID)).toBeOnTheScreen();
  });

  it('renders the activity details error state', async () => {
    server.use(http.get(`${BASE_URL}/activity/activityId/${MOCK_SERVER_IDS.activityId}`, errorResponse));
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

  it('uses the current user profile for replay when no profile id is provided', async () => {
    mockSearchParams.replay = '1';
    await renderWithProviders(<MapPage />);

    expect(await screen.findByTestId('activity-route-replay')).toBeOnTheScreen();
  });

  it('renders nothing when no activity id is provided', async () => {
    delete mockSearchParams.id;
    await renderWithProviders(<MapPage />);

    expect(screen.queryByTestId('map-page-loading')).toBeNull();
    expect(screen.queryByTestId('display-activity-map')).toBeNull();
    expect(screen.queryByTestId('activity-route-replay')).toBeNull();
  });
});
