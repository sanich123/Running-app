import type * as ReactTypes from 'react';
import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http, HttpResponse } from 'msw';
import type * as ReactNativeTypes from 'react-native';
import type * as ReactNativePaperTypes from 'react-native-paper';
import { LANGUAGES } from '@const/enums';
import { setLastPosition } from '@R/slices/location/location';
import { changeLanguage } from '@R/slices/settings/settings';
import { MOCK_LOCATION } from '@T/mocks/mock-location';
import { BASE_URL } from '@T/utils/handlers';
import { mockStore, resetMockLocation } from '@T/utils/mock-store';
import { server } from '@T/utils/server';
import { renderWithProviders } from '@T/utils/test-utils';
import { GROUPS_COPY, GROUP_SPORT_LABELS } from '../../const';
import GroupEventForm from './group-event-form';

const mockErrorToast = jest.fn();
const eventRequests: { groupId: string; body: Record<string, unknown> }[] = [];
let eventRequestError = false;
let mockLocationCoordinate: [number | string, number | string] = [37.61, 55.75];

async function selectEventLocation(user: ReturnType<typeof userEvent.setup>) {
  await user.press(screen.getByTestId('group-event-location-input'));
  await user.press(screen.getByTestId('group-event-location-confirm'));
  await waitFor(() => expect(screen.getByTestId('group-event-location-display')).toHaveProp('value', 'Gorky Park'));
}

jest.mock('react-native-paper-dates', () => {
  const ReactModule = jest.requireActual('react') as typeof ReactTypes;
  const { View } = jest.requireActual('react-native') as typeof ReactNativeTypes;
  const { Button } = jest.requireActual('react-native-paper') as typeof ReactNativePaperTypes;
  interface MockDatePickerProps {
    visible: boolean;
    onConfirm: (value: { date: Date | null }) => void;
    onDismiss: () => void;
  }
  interface MockTimePickerProps {
    visible: boolean;
    onConfirm: (value: { hours: number; minutes: number }) => void;
    onDismiss: () => void;
  }
  return {
    DatePickerModal: ({ visible, onConfirm, onDismiss }: MockDatePickerProps) =>
      visible
        ? ReactModule.createElement(
            View,
            null,
            ReactModule.createElement(Button, {
              testID: 'group-event-date-confirm',
              onPress: () => onConfirm({ date: new Date(Date.now() + 3 * 86400000) }),
              children: 'Select date',
            }),
            ReactModule.createElement(Button, {
              testID: 'group-event-date-empty',
              onPress: () => onConfirm({ date: null }),
              children: 'Skip date',
            }),
            ReactModule.createElement(Button, {
              testID: 'group-event-date-dismiss',
              onPress: onDismiss,
              children: 'Close date',
            }),
          )
        : null,
    TimePickerModal: ({ visible, onConfirm, onDismiss }: MockTimePickerProps) =>
      visible
        ? ReactModule.createElement(
            View,
            null,
            ReactModule.createElement(Button, {
              testID: 'group-event-time-confirm',
              onPress: () => onConfirm({ hours: 10, minutes: 30 }),
              children: 'Select time',
            }),
            ReactModule.createElement(Button, {
              testID: 'group-event-time-dismiss',
              onPress: onDismiss,
              children: 'Close time',
            }),
          )
        : null,
    en: {},
    ru: {},
    registerTranslation: jest.fn(),
  };
});
jest.mock('@S/error-toast/error-toast', () => ({ errorToast: (...args: unknown[]) => mockErrorToast(...args) }));
jest.mock('./group-event-location-picker/group-event-location-picker', () => {
  const ReactModule = jest.requireActual('react') as typeof ReactTypes;
  const { View } = jest.requireActual('react-native') as typeof ReactNativeTypes;
  const { Button } = jest.requireActual('react-native-paper') as typeof ReactNativePaperTypes;
  interface MockLocationPickerProps {
    visible: boolean;
    initialCoordinate: [number, number];
    onConfirm: (coordinate: [number, number], locationName: string) => void;
  }
  return {
    __esModule: true,
    default: ({ visible, initialCoordinate, onConfirm }: MockLocationPickerProps) =>
      visible
        ? ReactModule.createElement(
            View,
            { testID: 'group-event-location-picker', accessibilityLabel: initialCoordinate.join(',') },
            ReactModule.createElement(Button, {
              testID: 'group-event-location-confirm',
              onPress: () => onConfirm(mockLocationCoordinate as [number, number], 'Gorky Park'),
              children: 'Select location',
            }),
          )
        : null,
  };
});

describe('GroupEventForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    eventRequests.length = 0;
    eventRequestError = false;
    mockLocationCoordinate = [37.61, 55.75];
    mockStore.dispatch(resetMockLocation());
    server.use(
      http.post(`${BASE_URL}/groups/:groupId/events`, async ({ params, request }) => {
        eventRequests.push({
          groupId: String(params.groupId),
          body: (await request.json()) as Record<string, unknown>,
        });
        return eventRequestError
          ? HttpResponse.json({ message: 'offline' }, { status: 500 })
          : HttpResponse.json({ id: 'event-1' }, { status: 201 });
      }),
    );
    mockStore.dispatch(changeLanguage(LANGUAGES.english));
  });

  it('submits a future event with trimmed required details and no distance', async () => {
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventForm groupId="group-1" copy={copy} />);
    const user = userEvent.setup();
    await user.type(screen.getByTestId('group-event-title-input'), 'Sunday long run');
    await user.type(screen.getByTestId(copy.eventDescription), '  Meet by the river  ');
    await selectEventLocation(user);
    await user.press(screen.getByTestId('group-event-submit'));

    await waitFor(() => expect(eventRequests).toHaveLength(1));
    expect(eventRequests[0]).toEqual({
      groupId: 'group-1',
      body: {
        title: 'Sunday long run',
        description: 'Meet by the river',
        locationName: 'Gorky Park',
        latitude: 55.75,
        longitude: 37.61,
        sport: 'run',
        startsAt: expect.any(String),
      },
    });
    const startsAt = new Date(String(eventRequests[0].body.startsAt));
    expect(startsAt.toString()).not.toBe('Invalid Date');
    expect(startsAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('sends location coordinates as numbers when the map returns numeric strings', async () => {
    mockLocationCoordinate = ['37.61', '55.75'];
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventForm groupId="group-1" copy={copy} />);
    const user = userEvent.setup();
    await user.type(screen.getByTestId('group-event-title-input'), 'Sunday long run');
    await user.type(screen.getByTestId(copy.eventDescription), 'Meet by the river');
    await selectEventLocation(user);
    await user.press(screen.getByTestId('group-event-submit'));

    await waitFor(() => expect(eventRequests).toHaveLength(1));
    expect(eventRequests[0].body.latitude).toBe(55.75);
    expect(eventRequests[0].body.longitude).toBe(37.61);
  });

  it('shows an error when event submission fails', async () => {
    eventRequestError = true;
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventForm groupId="group-1" copy={copy} />);
    const user = userEvent.setup();
    await user.type(screen.getByTestId('group-event-title-input'), 'Sunday long run');
    await user.type(screen.getByTestId(copy.eventDescription), 'Meet by the river');
    await selectEventLocation(user);
    await user.press(screen.getByTestId('group-event-submit'));

    await waitFor(() =>
      expect(mockErrorToast).toHaveBeenCalledWith(copy.eventError, expect.objectContaining({ status: 500 })),
    );
  });

  it('uses the group sport without showing a redundant activity picker', async () => {
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventForm groupId="group-1" groupSports={['run']} copy={copy} />);

    expect(screen.queryByText(copy.eventSport)).not.toBeOnTheScreen();
    expect(screen.queryByText(GROUP_SPORT_LABELS.run.en)).not.toBeOnTheScreen();
  });

  it('uses the first group sport for an event when the group supports multiple sports', async () => {
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventForm groupId="group-1" groupSports={['walk', 'run']} copy={copy} />);
    const user = userEvent.setup();
    await user.type(screen.getByTestId('group-event-title-input'), 'Park walk');
    await user.type(screen.getByTestId(copy.eventDescription), 'A walk in the park');
    await selectEventLocation(user);
    await user.press(screen.getByTestId('group-event-submit'));

    await waitFor(() => expect(eventRequests[0]?.body).toEqual(expect.objectContaining({ sport: 'walk' })));
  });

  it('falls back to the supported sports when the group has none configured', async () => {
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventForm groupId="group-1" groupSports={[]} copy={copy} />);
    const user = userEvent.setup();
    await user.type(screen.getByTestId('group-event-title-input'), 'Park run');
    await user.type(screen.getByTestId(copy.eventDescription), 'A run in the park');
    await selectEventLocation(user);
    await user.press(screen.getByTestId('group-event-submit'));

    await waitFor(() => expect(eventRequests[0]?.body).toEqual(expect.objectContaining({ sport: 'run' })));
  });

  it('requires a meaningful title before submitting', async () => {
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventForm groupId="group-1" copy={copy} />);
    await userEvent.press(screen.getByTestId('group-event-submit'));

    expect(mockErrorToast).toHaveBeenCalledWith(copy.eventTitleInvalid);
    expect(eventRequests).toHaveLength(0);
  });

  it('requires a description before submitting', async () => {
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventForm groupId="group-1" copy={copy} />);
    const user = userEvent.setup();
    await user.type(screen.getByTestId('group-event-title-input'), 'Park run');
    await selectEventLocation(user);
    await user.press(screen.getByTestId('group-event-submit'));

    expect(mockErrorToast).toHaveBeenCalledWith(copy.eventDescriptionInvalid);
    expect(eventRequests).toHaveLength(0);
  });

  it('requires a selected location before submitting', async () => {
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventForm groupId="group-1" copy={copy} />);
    const user = userEvent.setup();
    await user.type(screen.getByTestId('group-event-title-input'), 'Park run');
    await user.type(screen.getByTestId(copy.eventDescription), 'A run in the park');
    await user.press(screen.getByTestId('group-event-submit'));

    expect(mockErrorToast).toHaveBeenCalledWith(copy.eventLocationInvalid);
    expect(eventRequests).toHaveLength(0);
  });

  it('uses the last known location as the map starting point', async () => {
    mockStore.dispatch(setLastPosition(MOCK_LOCATION));
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventForm groupId="group-1" copy={copy} />);
    await userEvent.press(screen.getByTestId('group-event-location-input'));

    expect(screen.getByTestId('group-event-location-picker')).toHaveProp(
      'accessibilityLabel',
      `${MOCK_LOCATION.coords.longitude},${MOCK_LOCATION.coords.latitude}`,
    );
  });

  it('rejects a date that has passed since the form opened', async () => {
    const now = Date.now();
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(now);
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventForm groupId="group-1" copy={copy} />);
    nowSpy.mockReturnValue(now + 2 * 86400000);

    const user = userEvent.setup();
    await user.type(screen.getByTestId('group-event-title-input'), 'Park run');
    await user.type(screen.getByTestId(copy.eventDescription), 'A run in the park');
    await selectEventLocation(user);
    await user.press(screen.getByTestId('group-event-submit'));
    nowSpy.mockRestore();

    expect(mockErrorToast).toHaveBeenCalledWith(copy.eventDateInvalid);
    expect(eventRequests).toHaveLength(0);
  });

  it('rejects distances outside the supported range', async () => {
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventForm groupId="group-1" copy={copy} />);
    const user = userEvent.setup();
    await user.type(screen.getByTestId('group-event-title-input'), 'Park run');
    await user.type(screen.getByTestId(copy.eventDescription), 'A run in the park');
    await selectEventLocation(user);
    await user.type(screen.getByTestId('group-event-distance-input'), '501');
    await user.press(screen.getByTestId('group-event-submit'));

    expect(mockErrorToast).toHaveBeenCalledWith(copy.eventDistanceInvalid);
    expect(eventRequests).toHaveLength(0);
  });

  it('selects a date and time before publishing an event', async () => {
    const copy = GROUPS_COPY[LANGUAGES.english];
    const onCreated = jest.fn();
    const selectedDate = new Date(Date.now() + 3 * 86400000);
    const startsAt = new Date(selectedDate);
    startsAt.setHours(10, 30, 0, 0);
    await renderWithProviders(<GroupEventForm groupId="group-1" copy={copy} onCreated={onCreated} />);
    const user = userEvent.setup();
    await user.press(screen.getByTestId('group-event-date-input'));
    await user.press(screen.getByTestId('group-event-date-confirm'));
    await user.press(screen.getByTestId('group-event-time-confirm'));
    await user.type(screen.getByTestId('group-event-title-input'), 'Park run');
    await user.type(screen.getByTestId('group-event-distance-input'), '4,5');
    await user.type(screen.getByTestId(copy.eventDescription), '  Meet by the river  ');
    await selectEventLocation(user);
    await user.press(screen.getByTestId('group-event-submit'));

    await waitFor(() => expect(eventRequests).toHaveLength(1));
    expect(eventRequests[0]).toEqual({
      groupId: 'group-1',
      body: expect.objectContaining({
        title: 'Park run',
        sport: 'run',
        distanceKm: 4.5,
        description: 'Meet by the river',
        locationName: 'Gorky Park',
        latitude: 55.75,
        longitude: 37.61,
        startsAt: startsAt.toISOString(),
      }),
    });
    expect(onCreated).toHaveBeenCalledTimes(1);
  });

  it('keeps date selection open when no date is selected and can dismiss the picker', async () => {
    const copy = GROUPS_COPY[LANGUAGES.english];
    await renderWithProviders(<GroupEventForm groupId="group-1" copy={copy} />);
    const user = userEvent.setup();
    await user.press(screen.getByTestId('group-event-date-input'));
    await user.press(screen.getByTestId('group-event-date-empty'));

    expect(screen.getByTestId('group-event-date-confirm')).toBeOnTheScreen();
    await user.press(screen.getByTestId('group-event-date-dismiss'));

    expect(screen.queryByTestId('group-event-date-confirm')).not.toBeOnTheScreen();
  });

  it('uses Russian labels in the date and time pickers', async () => {
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
    await renderWithProviders(<GroupEventForm groupId="group-1" copy={GROUPS_COPY[LANGUAGES.russian]} />);
    const user = userEvent.setup();
    await user.press(screen.getByTestId('group-event-date-input'));
    await user.press(screen.getByTestId('group-event-date-confirm'));

    expect(screen.getByTestId('group-event-time-confirm')).toBeOnTheScreen();
  });
});
