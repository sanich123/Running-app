import { act, renderHook, screen, userEvent, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { LANGUAGES } from '@const/enums';
import { resetAuthSlice } from '@R/slices/auth/auth';
import { changeLanguage } from '@R/slices/settings/settings';
import { mockStore, setMockUserId } from '@T/utils/mock-store';
import { renderWithProviders } from '@T/utils/test-utils';
import { PROFILE_WATCH_IMPORT } from '../../profile/const';
import { IOS_WATCH_IMPORT_COPY, WATCH_IMPORT_COPY } from '../const';
import { getHealthConnectConsentKey } from '../workout-import/helpers';
import type * as HealthConnectAccessModule from './android-watch-import-page/use-health-connect-access';
import type * as WatchImportModule from './watch-import-page';

const mockOpenExternalLink = jest.fn();
const mockRequestPermissions = jest.fn();
const mockGetPermissions = jest.fn();
const mockSecureStoreValues = new Map<string, string>();
const originalPlatformOS = Platform.OS;

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
}));
jest.mock('../utils', () => ({
  ...jest.requireActual('../utils'),
  openExternalLink: mockOpenExternalLink,
}));
jest.mock('../workout-import-content/workout-import-content', () => ({ __esModule: true, default: () => null }));
jest.mock('../../../modules/runich-health/src/RunichHealth', () => ({
  RunichHealth: { getPermissions: mockGetPermissions, requestPermissions: mockRequestPermissions },
}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: (key: string) => Promise.resolve(mockSecureStoreValues.get(key) ?? null),
  setItemAsync: (key: string, value: string) => {
    mockSecureStoreValues.set(key, value);
    return Promise.resolve();
  },
  deleteItemAsync: (key: string) => {
    mockSecureStoreValues.delete(key);
    return Promise.resolve();
  },
}));

const WatchImportPage = require('./watch-import-page').default as typeof WatchImportModule.default;
const { useHealthConnectAccess } =
  require('./android-watch-import-page/use-health-connect-access') as typeof HealthConnectAccessModule;

describe('WatchImportPage', () => {
  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    mockStore.dispatch(changeLanguage(LANGUAGES.russian));
    mockStore.dispatch(setMockUserId('user-1'));
    mockSecureStoreValues.clear();
    mockOpenExternalLink.mockReset();
    mockGetPermissions.mockReset();
    mockRequestPermissions.mockReset();
    mockGetPermissions.mockResolvedValue({ available: true, granted: false });
    mockRequestPermissions.mockResolvedValue({ available: true, granted: true });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalPlatformOS });
  });

  it('shows the experimental and revised setup copy', () => {
    const copy = WATCH_IMPORT_COPY.ru;

    expect(PROFILE_WATCH_IMPORT[LANGUAGES.russian].title).toBe('Часы');
    expect(PROFILE_WATCH_IMPORT[LANGUAGES.russian].iosTitle).toBe('Подключить часы');
    expect(PROFILE_WATCH_IMPORT[LANGUAGES.russian].subtitle).toBe('(экспериментально)');
    expect(copy.warning.title).toBe(WATCH_IMPORT_COPY.ru.warning.title);
    expect(copy.warning.description).toBe(WATCH_IMPORT_COPY.ru.warning.description);
    expect(copy.steps.healthConnect.title).toBe(WATCH_IMPORT_COPY.ru.steps.healthConnect.title);
    expect(copy.steps.healthConnect.actions.grantAccess).toBe(
      WATCH_IMPORT_COPY.ru.steps.healthConnect.actions.grantAccess,
    );
    expect(copy.steps.healthConnect.description).toBe(WATCH_IMPORT_COPY.ru.steps.healthConnect.description);
    expect(copy.steps.healthSyncInstall.description).not.toContain('Для прямого варианта');
    expect(copy.steps.healthSyncInstall.description).toContain('синхронизацию тренировок из желаемого источника');
    expect(copy.steps.healthSyncInstall.description).toContain(
      'Не все приложения поддерживают выгрузку тренировки с маршрутами. Тестировалось на Strava и Suunto — они могут выгружать тренировки с маршрутами.',
    );
    expect(copy.steps.healthSyncInstall.description).toContain(
      'из которого будут выгружаться тренировки.\nНе все приложения поддерживают',
    );
    expect(copy.steps.healthSyncInstall.description).toContain(
      'Если Health Sync или приложение-источник позволяет отдельно настроить выгрузку пульса, включите её.',
    );
    expect(copy.steps.healthSyncInstall.description).toContain(
      'наличие самой тренировки не подтверждает, что пульс тоже выгрузился.',
    );
    expect(copy.steps.healthSyncInstall.description).not.toContain('Эта часть интуитивно понятна');
    expect(WATCH_IMPORT_COPY.en.steps.healthSyncInstall.description).toContain(
      'the workouts will be exported from.\nNot all apps support exporting workouts with routes.',
    );
    expect(WATCH_IMPORT_COPY.en.steps.healthSyncInstall.description).toContain(
      'If Health Sync or the source app offers a separate heart-rate export option, enable it too.',
    );
    expect(WATCH_IMPORT_COPY.en.steps.healthSyncInstall.description).toContain(
      'seeing the workout alone does not confirm that heart rate was exported.',
    );
    expect(WATCH_IMPORT_COPY.en.steps.healthSyncInstall.description).not.toContain('This part is intuitive');
    expect(copy.steps.healthSyncInstall.description).not.toContain('раз в 12 часов');
    expect(copy.steps.finish.title).toBe(WATCH_IMPORT_COPY.ru.steps.finish.title);
    expect(copy.screenshots.description).not.toContain('Для прямого варианта');
  });

  it('keeps setup steps collapsed and expands the selected step', async () => {
    const user = userEvent.setup();
    const copy = WATCH_IMPORT_COPY.ru;
    await renderWithProviders(<WatchImportPage />);

    const step = screen.getByLabelText(copy.steps.healthConnect.title);
    expect(screen.queryByRole('link', { name: 'Откройте Health Connect' })).not.toBeOnTheScreen();

    await user.press(step);
    expect(screen.getByRole('link', { name: 'Откройте Health Connect' })).toBeOnTheScreen();
    expect(screen.getByTestId('watch-import-health-connect-access')).toBeOnTheScreen();
    expect(screen.getByText(/Также у Runich должно быть включено дополнительное разрешение/)).toBeOnTheScreen();
  });

  it('routes external setup actions through the shared link handler', async () => {
    const user = userEvent.setup();
    const copy = WATCH_IMPORT_COPY.ru;
    await renderWithProviders(<WatchImportPage />);

    await user.press(screen.getByLabelText(copy.steps.healthSyncInstall.title));
    await user.press(screen.getByText(copy.steps.healthSyncInstall.actions.installAppGallery));

    expect(mockOpenExternalLink).toHaveBeenCalledWith(expect.any(String));
  });

  it('requests Runich access from the Health Connect step', async () => {
    const user = userEvent.setup();
    const copy = WATCH_IMPORT_COPY.ru;
    await renderWithProviders(<WatchImportPage />);

    await user.press(screen.getByLabelText(copy.steps.healthConnect.title));
    await user.press(screen.getByTestId('watch-import-health-connect-consent'));
    await user.press(screen.getByTestId('watch-import-health-connect-access'));

    expect(mockRequestPermissions).toHaveBeenCalledTimes(1);
    expect(screen.getByText(copy.steps.healthConnect.actions.accessGranted)).toBeOnTheScreen();
  });

  it('requires explicit consent before the Health Connect system permission request', async () => {
    const user = userEvent.setup();
    const copy = WATCH_IMPORT_COPY.ru;
    await renderWithProviders(<WatchImportPage />);

    await user.press(screen.getByLabelText(copy.steps.healthConnect.title));

    const accessButton = screen.getByTestId('watch-import-health-connect-access');
    expect(accessButton.props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByTestId('watch-import-health-connect-consent')).toBeOnTheScreen();

    await user.press(accessButton);

    expect(mockRequestPermissions).not.toHaveBeenCalled();
  });

  it('does not save consent or request Health Connect access without a signed-in account', async () => {
    mockStore.dispatch(resetAuthSlice());
    const user = userEvent.setup();
    const copy = WATCH_IMPORT_COPY.ru;
    await renderWithProviders(<WatchImportPage />);

    await user.press(screen.getByLabelText(copy.steps.healthConnect.title));

    const consentCheckbox = screen.getByTestId('watch-import-health-connect-consent');
    const accessButton = screen.getByTestId('watch-import-health-connect-access');
    expect(consentCheckbox.props.accessibilityState).toMatchObject({ disabled: true });
    expect(accessButton.props.accessibilityState).toMatchObject({ disabled: true });

    await user.press(consentCheckbox);
    await user.press(accessButton);

    expect(mockSecureStoreValues.size).toBe(0);
    expect(mockRequestPermissions).not.toHaveBeenCalled();
  });

  it('guards consent actions when no user key can be stored', async () => {
    const actions = WATCH_IMPORT_COPY.ru.steps.healthConnect.actions;
    const { result } = await renderHook(() => useHealthConnectAccess({ ...actions, userId: null }));

    await waitFor(() => expect(result.current.isConsentLoading).toBe(false));

    await act(async () => {
      await result.current.toggleConsent();
      await result.current.requestAccess();
    });

    expect(result.current.error).toBe(actions.consentRequired);
    expect(mockSecureStoreValues.size).toBe(0);
    expect(mockRequestPermissions).not.toHaveBeenCalled();
  });

  it('withdraws Health Connect consent when the checkbox is unchecked', async () => {
    const user = userEvent.setup();
    const copy = WATCH_IMPORT_COPY.ru;
    await renderWithProviders(<WatchImportPage />);

    await user.press(screen.getByLabelText(copy.steps.healthConnect.title));
    const consentCheckbox = screen.getByTestId('watch-import-health-connect-consent');
    await user.press(consentCheckbox);
    expect(mockSecureStoreValues.get(getHealthConnectConsentKey('user-1') ?? '')).toBe('true');

    await user.press(consentCheckbox);

    expect(mockSecureStoreValues.has(getHealthConnectConsentKey('user-1') ?? '')).toBe(false);
    expect(screen.getByTestId('watch-import-health-connect-access').props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });

  it('restores the granted state when Health Connect access already exists', async () => {
    const user = userEvent.setup();
    const copy = WATCH_IMPORT_COPY.ru;
    mockGetPermissions.mockResolvedValue({ available: true, granted: true });

    await renderWithProviders(<WatchImportPage />);
    await user.press(screen.getByLabelText(copy.steps.healthConnect.title));

    expect(await screen.findByText(copy.steps.healthConnect.actions.accessGranted)).toBeOnTheScreen();
    expect(screen.getByTestId('watch-import-health-connect-access').props.accessibilityState).toEqual({
      disabled: true,
    });
  });

  it('shows the Russian Apple Health setup and its links on iOS', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    const user = userEvent.setup();
    const copy = IOS_WATCH_IMPORT_COPY.ru;

    await renderWithProviders(<WatchImportPage />);

    expect(screen.getByText(copy.intro)).toBeOnTheScreen();
    expect(screen.getAllByRole('link', { name: 'Apple Health' }).length).toBeGreaterThan(0);
    await user.press(screen.getByLabelText(copy.sourceApp.title));
    expect(screen.getByText(copy.sourceApp.description)).toBeOnTheScreen();
    expect(screen.getByLabelText(copy.runich.title)).toBeOnTheScreen();
  });

  it('shows the English Apple Health setup on iOS', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    mockStore.dispatch(changeLanguage(LANGUAGES.english));

    await renderWithProviders(<WatchImportPage />);

    expect(screen.getByText(IOS_WATCH_IMPORT_COPY.en.intro)).toBeOnTheScreen();
    expect(screen.getByLabelText(IOS_WATCH_IMPORT_COPY.en.sourceApp.title)).toBeOnTheScreen();
  });

  it('shows an actionable message when the user denies Health Connect access', async () => {
    const user = userEvent.setup();
    const copy = WATCH_IMPORT_COPY.ru;
    mockRequestPermissions.mockResolvedValue({ available: true, granted: false });

    await renderWithProviders(<WatchImportPage />);
    await user.press(screen.getByLabelText(copy.steps.healthConnect.title));
    await user.press(screen.getByTestId('watch-import-health-connect-consent'));
    await user.press(screen.getByTestId('watch-import-health-connect-access'));

    expect(screen.getByText(copy.steps.healthConnect.actions.accessDenied)).toBeOnTheScreen();
  });
});
