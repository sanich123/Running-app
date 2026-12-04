import { act, fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import * as Speech from 'expo-speech';
import { LANGUAGES } from '@const/enums';
import {
  addActivityReminder,
  setCustomMaxTrackingSpeedKmh,
  setActivityReminderEnabled,
  setActivityVoiceEnabled,
  setActivityVoiceMetrics,
} from '@R/slices/activity-settings/activity-settings';
import { changeLanguage } from '@R/slices/settings/settings';
import { createMockBottomSheetModalRef } from '@T/utils/mock-ref';
import { mockStore, resetMockActivityReminders } from '@T/utils/mock-store';
import { renderWithProviders } from '@T/utils/test-utils';
import ActivityLocationInfoModal from './activity-location-info-modal/activity-location-info-modal';
import ActivitySettings from './activity-settings';
import { ACTIVITY_SETTINGS, ACTIVITY_VOICE_PREVIEW } from './const';

describe('ActivitySettings', () => {
  beforeEach(() => {
    mockStore.dispatch(resetMockActivityReminders());
    mockStore.dispatch(setCustomMaxTrackingSpeedKmh(null));
    mockStore.dispatch(setActivityVoiceEnabled(true));
    mockStore.dispatch(setActivityVoiceMetrics(['pace', 'movingTime', 'elevation']));
    mockStore.dispatch(setActivityReminderEnabled(false));
  });

  it('shows settings under the corresponding enabled switch', async () => {
    await renderWithProviders(<ActivitySettings settingsModalRef={{ current: null }} />);

    expect(screen.getByText(ACTIVITY_SETTINGS[LANGUAGES.russian].title)).toBeOnTheScreen();
    expect(screen.getByTestId('navigation-alert-distance-value')).toBeOnTheScreen();
    expect(screen.getByTestId('navigation-alert-repeat-interval-value')).toBeOnTheScreen();
    expect(screen.getByTestId('navigation-alerts-enabled')).toBeOnTheScreen();
    expect(screen.getByTestId('activity-location-info-button')).toBeOnTheScreen();
    expect(screen.getByText(ACTIVITY_SETTINGS[LANGUAGES.russian].locationTrackingInfoTitle)).toBeOnTheScreen();
    expect(screen.getByText(ACTIVITY_SETTINGS[LANGUAGES.russian].locationTrackingInfoDescription)).toBeOnTheScreen();
    expect(screen.getByTestId('activity-voice-enabled')).toBeOnTheScreen();
    expect(screen.getByTestId('activity-voice-metric-pace')).toBeOnTheScreen();
    expect(screen.getByTestId('activity-reminders-enabled')).toBeOnTheScreen();
    expect(screen.queryByTestId('activity-reminder-interval')).toBeNull();
    expect(screen.queryByTestId('activity-reminder-text-input')).toBeNull();

    await act(async () => {
      screen.getByTestId('activity-voice-enabled').props.onChange({ nativeEvent: { value: false } });
    });
    expect(screen.queryByTestId('activity-voice-metric-pace')).toBeNull();

    await act(async () => {
      screen.getByTestId('activity-reminders-enabled').props.onChange({ nativeEvent: { value: true } });
    });
    expect(screen.getByTestId('activity-reminder-interval')).toBeOnTheScreen();
    expect(screen.getByTestId('activity-reminder-text-input')).toBeOnTheScreen();
    expect(screen.getByTestId('activity-reminder-install')).toBeOnTheScreen();
    expect(screen.getByText(ACTIVITY_SETTINGS[LANGUAGES.russian].noReminders)).toBeOnTheScreen();
  });

  it('opens the location information modal from its settings row', async () => {
    const present = jest.fn();
    await renderWithProviders(
      <ActivitySettings
        settingsModalRef={{ current: null }}
        locationInfoModalRef={createMockBottomSheetModalRef({ present })}
      />,
    );

    fireEvent.press(screen.getByTestId('activity-location-info-button'));

    expect(present).toHaveBeenCalledTimes(1);
  });

  it('keeps the detailed location guidance in a separate modal', async () => {
    await renderWithProviders(<ActivityLocationInfoModal modalRef={{ current: null }} />);

    expect(screen.getByTestId('activity-location-info-details')).toBeOnTheScreen();
    expect(screen.getByText(/Доступ к геопозиции в фоне нужен только во время активной тренировки/)).toBeOnTheScreen();
    expect(screen.getByText(/Точки с нереалистично высокой скоростью не записываются/)).toBeOnTheScreen();
    expect(
      screen.getByText(/На Android нельзя гарантировать, что фоновый процесс не будет завершён/),
    ).toBeOnTheScreen();
    expect(screen.getByText(/Важно: иногда возникает редкий сбой/)).toBeOnTheScreen();
    expect(screen.getByText(/Это известный баг библиотеки, которая отвечает за запуск отслеживания/)).toBeOnTheScreen();
    expect(screen.getByText(/Карта продолжает получать геопозицию и менять своё положение/)).toBeOnTheScreen();
    expect(screen.getByText(/Что делать: на практике срабатывал только такой способ/)).toBeOnTheScreen();
  });

  it('updates voice announcements and reminders from native switch events', async () => {
    await renderWithProviders(<ActivitySettings settingsModalRef={{ current: null }} />);

    await act(async () => {
      screen.getByTestId('activity-voice-enabled').props.onChange({ nativeEvent: { value: false } });
    });
    expect(mockStore.getState().activitySettings.activityVoiceEnabled).toBe(false);

    await act(async () => {
      screen.getByTestId('activity-voice-enabled').props.onChange({ nativeEvent: { value: true } });
    });
    expect(mockStore.getState().activitySettings.activityVoiceEnabled).toBe(true);

    await act(async () => {
      screen.getByTestId('activity-reminders-enabled').props.onChange({ nativeEvent: { value: true } });
    });
    expect(mockStore.getState().activitySettings.activityReminderEnabled).toBe(true);

    await act(async () => {
      screen.getByTestId('activity-reminders-enabled').props.onChange({ nativeEvent: { value: false } });
    });
    expect(mockStore.getState().activitySettings.activityReminderEnabled).toBe(false);
  });

  it('shows and removes a saved reminder', async () => {
    mockStore.dispatch(setActivityReminderEnabled(true));
    mockStore.dispatch(addActivityReminder({ id: 'water-reminder', intervalMinutes: 20, text: 'Пора попить воды.' }));
    await renderWithProviders(<ActivitySettings settingsModalRef={{ current: null }} />);

    expect(screen.getByText('20 мин')).toBeOnTheScreen();
    expect(screen.getByText('Пора попить воды.')).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId('activity-reminder-delete-water-reminder'));

    expect(mockStore.getState().activitySettings.activityReminders).toEqual([]);
  });

  it('saves the draft only after confirming installation', async () => {
    mockStore.dispatch(setActivityReminderEnabled(true));
    await renderWithProviders(<ActivitySettings settingsModalRef={{ current: null }} />);

    await act(async () => {
      screen.getByTestId('activity-reminder-interval').props.onChangeText('20');
      screen.getByTestId('activity-reminder-text-input').props.onChangeText('Пора сделать глоток воды.');
    });

    expect(mockStore.getState().activitySettings.activityReminders).toEqual([]);
    fireEvent.press(screen.getByTestId('activity-reminder-install'));

    expect(mockStore.getState().activitySettings.activityReminders).toEqual([
      expect.objectContaining({ intervalMinutes: 20, text: 'Пора сделать глоток воды.' }),
    ]);
  });

  it('installs a reminder from the keyboard action', async () => {
    mockStore.dispatch(setActivityReminderEnabled(true));
    await renderWithProviders(<ActivitySettings settingsModalRef={{ current: null }} />);

    await act(async () => {
      screen.getByTestId('activity-reminder-interval').props.onChangeText('20');
      screen.getByTestId('activity-reminder-text-input').props.onChangeText('Пора сделать глоток воды.');
    });
    await act(async () => {
      screen.getByTestId('activity-reminder-text-input').props.onSubmitEditing();
    });

    expect(mockStore.getState().activitySettings.activityReminders).toEqual([
      expect.objectContaining({ intervalMinutes: 20, text: 'Пора сделать глоток воды.' }),
    ]);
  });

  it('persists selected voice metrics', async () => {
    await renderWithProviders(<ActivitySettings settingsModalRef={{ current: null }} />);

    await act(async () => {
      screen.getByTestId('activity-voice-metric-elevation').props.onChange({ nativeEvent: { value: false } });
    });

    expect(mockStore.getState().activitySettings.activityVoiceMetrics).toEqual(['pace', 'movingTime']);
  });

  it('accepts a valid GPS speed limit and clears invalid or empty input on submit', async () => {
    await renderWithProviders(<ActivitySettings settingsModalRef={{ current: null }} />);

    const speedLimitInput = screen.getByTestId('activity-custom-gps-speed-limit');
    await fireEvent.changeText(speedLimitInput, '45');
    await fireEvent(speedLimitInput, 'endEditing', { nativeEvent: { text: '45' } });
    expect(mockStore.getState().activitySettings.customMaxTrackingSpeedKmh).toBe(45);
    expect(screen.queryByText(ACTIVITY_SETTINGS[LANGUAGES.russian].customGpsSpeedLimitRange)).toBeNull();

    await fireEvent.changeText(speedLimitInput, '101');
    await fireEvent(speedLimitInput, 'endEditing', { nativeEvent: { text: '101' } });
    expect(mockStore.getState().activitySettings.customMaxTrackingSpeedKmh).toBe(45);
    expect(screen.getByText(ACTIVITY_SETTINGS[LANGUAGES.russian].customGpsSpeedLimitRange)).toBeOnTheScreen();

    await fireEvent.changeText(speedLimitInput, '45x');
    await fireEvent(speedLimitInput, 'endEditing', { nativeEvent: { text: '45x' } });
    expect(screen.getByText(ACTIVITY_SETTINGS[LANGUAGES.russian].customGpsSpeedLimitRange)).toBeOnTheScreen();

    await fireEvent.changeText(speedLimitInput, '');
    await fireEvent(speedLimitInput, 'endEditing', { nativeEvent: { text: ' ' } });
    expect(mockStore.getState().activitySettings.customMaxTrackingSpeedKmh).toBeNull();
    expect(screen.queryByText(ACTIVITY_SETTINGS[LANGUAGES.russian].customGpsSpeedLimitRange)).toBeNull();
  });

  it('previews the selected voice', async () => {
    await renderWithProviders(<ActivitySettings settingsModalRef={{ current: null }} />);

    const voiceButton = await screen.findByTestId('activity-voice-mock-russian-voice');
    const user = userEvent.setup();
    await user.press(voiceButton);

    await waitFor(() =>
      expect(Speech.speak).toHaveBeenCalledWith(ACTIVITY_VOICE_PREVIEW[LANGUAGES.russian], {
        language: 'ru-RU',
        voice: 'mock-russian-voice',
        rate: 0.9,
        useApplicationAudioSession: false,
      }),
    );
  });

  it('falls back to voices from another locale and supports selecting the system voice', async () => {
    mockStore.dispatch(changeLanguage('english'));
    mockStore.dispatch(setActivityVoiceMetrics([]));
    (Speech.getAvailableVoicesAsync as jest.Mock).mockResolvedValue([
      { identifier: 'russian-only-voice', language: 'ru-RU', name: 'Russian only', quality: 'Default' },
    ]);
    await renderWithProviders(<ActivitySettings settingsModalRef={{ current: null }} />);

    const voice = await screen.findByTestId('activity-voice-russian-only-voice');
    expect(voice).toBeOnTheScreen();
    await userEvent.setup().press(screen.getByTestId('activity-system-voice'));
    expect(Speech.speak).toHaveBeenCalledWith(
      ACTIVITY_VOICE_PREVIEW[LANGUAGES.english],
      expect.objectContaining({ language: 'en-US', voice: undefined }),
    );

    await act(async () => {
      screen.getByTestId('activity-voice-metric-pace').props.onChange({ nativeEvent: { value: true } });
    });
    expect(mockStore.getState().activitySettings.activityVoiceMetrics).toEqual(['pace']);
  });

  it('shows unavailable voices, ignores invalid reminders and survives preview errors', async () => {
    mockStore.dispatch(changeLanguage('english'));
    mockStore.dispatch(setActivityReminderEnabled(true));
    (Speech.getAvailableVoicesAsync as jest.Mock).mockRejectedValue(new Error('voices unavailable'));
    (Speech.stop as jest.Mock).mockRejectedValue(new Error('stop unavailable'));
    (Speech.speak as jest.Mock).mockImplementation(() => {
      throw new Error('speech unavailable');
    });
    await renderWithProviders(<ActivitySettings settingsModalRef={{ current: null }} />);

    await waitFor(() =>
      expect(screen.getByText(ACTIVITY_SETTINGS[LANGUAGES.english].voicesUnavailable)).toBeOnTheScreen(),
    );
    await act(async () => {
      screen.getByTestId('activity-reminder-interval').props.onChangeText('0');
      screen.getByTestId('activity-reminder-text-input').props.onChangeText('   ');
    });
    fireEvent.press(screen.getByTestId('activity-reminder-install'));
    expect(mockStore.getState().activitySettings.activityReminders).toEqual([]);
    const user = userEvent.setup();
    await expect(user.press(screen.getByTestId('activity-system-voice'))).resolves.toBeUndefined();
  });
});
