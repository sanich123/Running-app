import type React from 'react';
import type { ReactNode } from 'react';
import { act, fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import { ACTIVITY_SAVE_BTN_TEST_ID } from '@const/activity-save-btn';
import { SPORTS_BTNS_VALUES } from '@const/sports';
import { runichApi } from '@R/runich-api/runich-api';
import { resetFinishedActivity, addPhotoUrl, resetActivityDraft } from '@R/slices/activity/activity';
import { resetAuthSlice } from '@R/slices/auth/auth';
import { setDistance, setLocationsFromBackground, setDurationAt, stopDurationTimer } from '@R/slices/location/location';
import ActivitySaveBtn from '@Routes/activity/save-btn/save-btn';
import StartBtn from '@Routes/activity/start-btn/start-btn';
import ActivityActionsMenu from '@Routes/activity-details/activity-actions-menu/activity-actions-menu';
import { MOCK_LOCATION } from '@T/mocks/mock-location';
import { MOCK_SERVER_ACTIVITY, MOCK_SERVER_IDS } from '@T/responses/runich';
import { BASE_URL } from '@T/utils/handlers';
import { mockStore, setMockUserId, resetMockLocation } from '@T/utils/mock-store';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import { getSpeedInMinsInKm } from '@U/location/activity-metrics';
import * as backgroundLocation from '@U/location/expo-task-manager/background-location';
import { getReducedLocations } from '@U/location/location-geometry';
import { getMillisecondsFromHoursMinutesSeconds } from '@U/time-formatter';
import { getDeviceTimeZone } from '@U/time-zone';
import { DATE_TIME_PICKER_BTN_ID } from './date-picker/const';
import { EMOTIONS_BTNS_TEST_IDS, EMOTIONS_BTNS_VALUES } from './emotion-btns/const';
import { INPUT_DISTANCE_ID, INPUT_HOURS_ID, INPUT_MINUTES_ID, INPUT_SECONDS_ID } from './inputs-distance-time/const';
import SaveResult from './save-result/save-result';
import { TEXT_INPUTS_DESCRIPTION_TEST_ID, TEXT_INPUTS_TITLE_TEST_ID } from './text-inputs/const';
import type { ActivityResponse } from '@R/runich-api/activity-types';

const mockUserId = 'activity-flow-user';
const mockActivityPhoto = { url: 'https://images.example.test/manual.jpg', thumbnail: null };
const mockStartLocationTracking = jest.spyOn(backgroundLocation, 'startLocationTracking').mockResolvedValue();
const mockStopLocationTracking = jest.spyOn(backgroundLocation, 'stopLocationTracking').mockResolvedValue();

type RouteParams = Record<string, string>;

jest.mock('expo-router', () => {
  const routeParams: Record<string, string> = {};
  const back = jest.fn();
  const dismissTo = jest.fn();
  const replace = jest.fn();
  const push = jest.fn((route: { params?: Record<string, string> }) => {
    if (route.params) {
      Object.assign(routeParams, route.params);
    }
  });

  return {
    Stack: { Screen: () => null },
    useLocalSearchParams: () => routeParams,
    useGlobalSearchParams: () => routeParams,
    usePathname: () => `/activity/${routeParams.id ?? 'bad3520c-c795-439c-ae9b-474625b4b200'}`,
    useRouter: () => ({
      back,
      dismissTo,
      replace,
      push,
      setParams: (params: Record<string, string>) => Object.assign(routeParams, params),
    }),
    router: { replace },
    __getRouteParams: () => routeParams,
    __setRouteParams: (params: Record<string, string>) => {
      Object.keys(routeParams).forEach((key) => delete routeParams[key]);
      Object.assign(routeParams, params);
    },
    __back: back,
    __dismissTo: dismissTo,
    __replace: replace,
    __push: push,
  };
});
jest.mock('@expo/ui/swift-ui', () => {
  const ReactRuntime = jest.requireActual('react') as typeof React;
  const { Pressable, Text, View } = jest.requireActual('react-native');

  return {
    Button: ({ label, onPress, testID }: { label: ReactNode; onPress?: () => void; testID?: string }) =>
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
    Menu: ({ children, label, testID }: { children: ReactNode; label: ReactNode; testID?: string }) =>
      ReactRuntime.createElement(
        View,
        null,
        ReactRuntime.createElement(Pressable, { accessibilityRole: 'button', testID }, label),
        children,
      ),
    Text: ({ children }: { children: ReactNode }) => ReactRuntime.createElement(Text, null, children),
  };
});
jest.mock('@expo/ui/swift-ui/modifiers', () => ({
  accessibilityLabel: (label: string) => ({ accessibilityLabel: label }),
  foregroundStyle: (color: string) => ({ color }),
  frame: () => ({}),
  lineLimit: () => ({}),
  truncationMode: () => ({}),
}));

const mockExpoRouter = jest.requireMock('expo-router') as {
  __getRouteParams: () => RouteParams;
  __setRouteParams: (params: RouteParams) => void;
  __back: jest.Mock;
  __dismissTo: jest.Mock;
  __replace: jest.Mock;
  __push: jest.Mock;
};
const mockRouteParams = mockExpoRouter.__getRouteParams();
const mockBack = mockExpoRouter.__back;
const mockDismissTo = mockExpoRouter.__dismissTo;
const mockReplace = mockExpoRouter.__replace;
const mockPush = mockExpoRouter.__push;

function setMockRouteParams(params: RouteParams) {
  mockExpoRouter.__setRouteParams(params);
}

jest.mock('react-native-paper-dates', () => {
  const { View } = jest.requireActual('react-native');
  return {
    DatePickerModal: (props: Record<string, unknown>) => <View testID="integration-date-picker" {...props} />,
    TimePickerModal: (props: Record<string, unknown>) => <View testID="integration-time-picker" {...props} />,
    en: {},
    registerTranslation: jest.fn(),
    ru: {},
  };
});

jest.mock('@S/choose-sport-modal/choose-sport-modal', () => {
  const { TouchableOpacity } = jest.requireActual('react-native');
  return ({ onSportChange }: { onSportChange: (sport: string) => void }) => (
    <TouchableOpacity testID="integration-sport-bike" onPress={() => onSportChange('bike')} />
  );
});

function ActivityEditorHarness() {
  return (
    <>
      <SaveResult />
      <ActivitySaveBtn />
    </>
  );
}

function TrackedActivityHarness() {
  return (
    <>
      <StartBtn isReadyToRecordLocation isGettingLocation={false} />
      {mockRouteParams.mode === 'tracked' && (
        <>
          <SaveResult />
          <ActivitySaveBtn />
        </>
      )}
    </>
  );
}

function EditActivityHarness() {
  return (
    <>
      <ActivityActionsMenu activity={{ ...MOCK_SERVER_ACTIVITY, userId: mockUserId } as unknown as ActivityResponse} />
      <SaveResult />
      <ActivitySaveBtn />
    </>
  );
}

function resetActivityFlowState() {
  mockStore.dispatch(resetAuthSlice());
  mockStore.dispatch(resetFinishedActivity());
  mockStore.dispatch(resetActivityDraft());
  mockStore.dispatch(resetMockLocation());
  mockStore.dispatch(runichApi.util.resetApiState());
}

async function fillActivityFields(includeManualFields: boolean) {
  await fireEvent.changeText(screen.getByTestId(TEXT_INPUTS_TITLE_TEST_ID), 'Morning activity');
  await fireEvent.changeText(screen.getByTestId(TEXT_INPUTS_DESCRIPTION_TEST_ID), 'Felt strong and consistent');

  await fireEvent.press(screen.getByTestId('manual-activity-sport-picker'));
  await fireEvent.press(screen.getByTestId('integration-sport-bike'));
  await fireEvent.press(screen.getByTestId(EMOTIONS_BTNS_TEST_IDS.goodInput));
  await fireEvent.press(screen.getByText(/Подписчики|Followers/));

  if (includeManualFields) {
    await fireEvent.changeText(screen.getByTestId(INPUT_DISTANCE_ID), '12.5');
    await fireEvent.changeText(screen.getByTestId(INPUT_HOURS_ID), '1');
    await fireEvent.changeText(screen.getByTestId(INPUT_MINUTES_ID), '35');
    await fireEvent.changeText(screen.getByTestId(INPUT_SECONDS_ID), '12');

    const selectedDate = new Date('2026-08-18T12:30:00.000Z');
    await fireEvent.press(screen.getByTestId(DATE_TIME_PICKER_BTN_ID));
    await act(async () => screen.getByTestId('integration-date-picker').props.onConfirm({ date: selectedDate }));
    await act(async () =>
      screen.getByTestId('integration-time-picker').props.onConfirm({
        hours: selectedDate.getHours(),
        minutes: selectedDate.getMinutes(),
      }),
    );
  }
}

async function pressAsync(testId: string) {
  const element = screen.getByTestId(testId);
  if (testId === 'startButton') {
    await userEvent.press(element);
    return;
  }

  const pressabilityConfig = element.props.onStartShouldSetResponder?.testOnly_pressabilityConfig?.();
  const onPress = pressabilityConfig?.onPress ?? element.props.onPress;

  if (!onPress) {
    throw new Error(`No press handler found for ${testId}`);
  }

  await act(async () => onPress());
}

describe('activity save flows', () => {
  beforeEach(() => {
    resetActivityFlowState();
    setMockRouteParams({});
    mockBack.mockClear();
    mockDismissTo.mockClear();
    mockReplace.mockClear();
    mockPush.mockClear();
    mockStartLocationTracking.mockClear();
    mockStopLocationTracking.mockClear();
  });

  it('creates a manual activity with every editor field in the POST payload', async () => {
    let requestBody: unknown;
    server.use(
      http.get(`${BASE_URL}/equipment`, () =>
        HttpResponse.json([
          {
            id: 'bike-gear-1',
            type: 'bike',
            name: 'Road bike',
            brand: 'Trek',
            model: 'Domane',
            bikeType: 'road',
            initialDistanceMeters: 0,
            distanceLimitMeters: null,
            isDefault: true,
            retiredAt: null,
            totalDistanceMeters: 0,
            activityCount: 0,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ]),
      ),
      http.post(`${BASE_URL}/activity/${mockUserId}`, async ({ request }) => {
        requestBody = await request.json();
        return HttpResponse.json({ id: 'manual-activity-id' }, { status: 201 });
      }),
    );

    mockStore.dispatch(setMockUserId(mockUserId));
    mockStore.dispatch(addPhotoUrl(mockActivityPhoto));
    setMockRouteParams({
      cameraVisible: 'false',
      description: '',
      emotion: EMOTIONS_BTNS_VALUES.normal,
      visibility: 'public',
      manualDate: '2026-08-17T10:00:00.000Z',
      manualDistance: '0',
      manualHours: '0',
      manualMinutes: '0',
      manualSeconds: '0',
      mode: 'manual',
      sport: SPORTS_BTNS_VALUES.bike,
      equipmentId: 'bike-gear-1',
      title: '',
    });

    const view = await renderWithProviders(<ActivityEditorHarness />);
    await fillActivityFields(true);
    await view.rerender(<ActivityEditorHarness key="filled" />);
    await waitFor(() => expect(screen.getByTestId(TEXT_INPUTS_TITLE_TEST_ID).props.value).toBe('Morning activity'));
    await pressAsync(ACTIVITY_SAVE_BTN_TEST_ID);

    const duration = getMillisecondsFromHoursMinutesSeconds(1, 35, 12);
    await waitFor(() => {
      expect(requestBody).toEqual({
        title: 'Morning activity',
        description: 'Felt strong and consistent',
        sport: SPORTS_BTNS_VALUES.bike,
        equipmentId: 'bike-gear-1',
        emotion: EMOTIONS_BTNS_VALUES.good,
        visibility: 'followers',
        hideMap: false,
        media: [mockActivityPhoto],
        date: '2026-08-18T12:30:00.000Z',
        timeZone: getDeviceTimeZone(),
        distance: 12_500,
        duration,
        speed: getSpeedInMinsInKm(12_500, duration).paceAsNumber,
        locations: [],
      });
      expect(mockDismissTo).toHaveBeenCalledWith('/');
    });
  });

  it('saves a tracked activity after the complete tracking flow and editor completion', async () => {
    let activityRequestBody: unknown;
    let sessionLocationBody: unknown;
    server.use(
      http.post(`${BASE_URL}/activity/${mockUserId}`, async ({ request }) => {
        activityRequestBody = await request.json();
        return HttpResponse.json({ id: 'tracked-activity-id' }, { status: 201 });
      }),
      http.patch(`${BASE_URL}/auth/session/location`, async ({ request }) => {
        sessionLocationBody = await request.json();
        return HttpResponse.json({ updated: true });
      }),
    );

    mockStore.dispatch(setMockUserId(mockUserId));
    setMockRouteParams({
      cameraVisible: 'false',
      mode: 'recording',
      sport: SPORTS_BTNS_VALUES.run,
    });

    const view = await renderWithProviders(<TrackedActivityHarness />);

    await pressAsync('startButton');
    await waitFor(() => expect(mockStore.getState().location.activityStatus).toBe('started'));

    const trackedDuration = 90_007;
    const trackedDistance = 2_500;
    await act(async () => {
      mockStore.dispatch(setDurationAt(trackedDuration));
      mockStore.dispatch(stopDurationTimer());
      mockStore.dispatch(setDistance(trackedDistance));
      mockStore.dispatch(setLocationsFromBackground(MOCK_LOCATION));
    });

    await pressAsync('startButton');
    await waitFor(() => expect(mockStore.getState().location.activityStatus).toBe('paused'));

    await pressAsync('startButton');
    await waitFor(() => expect(mockRouteParams.mode).toBe('tracked'));
    await view.rerender(<TrackedActivityHarness key="tracked" />);

    await act(async () => mockStore.dispatch(addPhotoUrl(mockActivityPhoto)));
    await fillActivityFields(false);
    expect(mockRouteParams.title).toBe('Morning activity');
    await view.rerender(<TrackedActivityHarness key="filled" />);
    await waitFor(() => expect(screen.getByTestId(TEXT_INPUTS_TITLE_TEST_ID).props.value).toBe('Morning activity'));
    await pressAsync(ACTIVITY_SAVE_BTN_TEST_ID);

    const trackedLocations = getReducedLocations([MOCK_LOCATION]);
    await waitFor(() => {
      expect(activityRequestBody).toEqual({
        locations: trackedLocations,
        date: expect.any(String),
        timeZone: getDeviceTimeZone(),
        duration: trackedDuration,
        speed: getSpeedInMinsInKm(trackedDistance, trackedDuration).paceAsNumber,
        distance: trackedDistance,
        kilometresSplit: [],
        title: 'Morning activity',
        description: 'Felt strong and consistent',
        sport: SPORTS_BTNS_VALUES.bike,
        equipmentId: null,
        emotion: EMOTIONS_BTNS_VALUES.good,
        visibility: 'followers',
        hideMap: false,
        media: [mockActivityPhoto],
      });
      expect(sessionLocationBody).toEqual({
        latitude: MOCK_LOCATION.coords.latitude,
        longitude: MOCK_LOCATION.coords.longitude,
      });
      expect(mockDismissTo).toHaveBeenCalledWith('/');
    });
  });

  it('loads an existing activity, edits every field and sends the complete PATCH payload', async () => {
    let requestBody: unknown;
    server.use(
      http.patch(`${BASE_URL}/activity/${MOCK_SERVER_IDS.activityId}`, async ({ request }) => {
        requestBody = await request.json();
        return HttpResponse.json({ id: MOCK_SERVER_IDS.activityId });
      }),
    );

    mockStore.dispatch(setMockUserId(mockUserId));
    setMockRouteParams({
      cameraVisible: 'false',
      id: MOCK_SERVER_IDS.activityId,
      mode: 'recording',
    });

    const view = await renderWithProviders(<EditActivityHarness />);
    await pressAsync('activity-actions-menu-trigger');
    await pressAsync('activity-actions-menu-edit');
    await waitFor(() => expect(mockRouteParams.mode).toBe('edit'));
    await view.rerender(<EditActivityHarness key="loaded" />);
    expect(screen.getByTestId(TEXT_INPUTS_TITLE_TEST_ID).props.value).toBe(MOCK_SERVER_ACTIVITY.title);

    await fillActivityFields(true);
    await view.rerender(<EditActivityHarness key="filled" />);
    await pressAsync(ACTIVITY_SAVE_BTN_TEST_ID);

    const duration = getMillisecondsFromHoursMinutesSeconds(1, 35, 12);
    await waitFor(() => {
      expect(requestBody).toEqual({
        title: 'Morning activity',
        description: 'Felt strong and consistent',
        sport: SPORTS_BTNS_VALUES.bike,
        equipmentId: null,
        emotion: EMOTIONS_BTNS_VALUES.good,
        visibility: 'followers',
        hideMap: false,
        date: '2026-08-18T12:30:00.000Z',
        distance: 12_500,
        duration,
        speed: getSpeedInMinsInKm(12.5, duration).paceAsNumber,
      });
      expect(mockBack).toHaveBeenCalledTimes(1);
    });
  });
});
