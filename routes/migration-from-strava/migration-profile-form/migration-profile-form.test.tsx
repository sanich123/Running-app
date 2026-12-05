import { act, fireEvent, screen } from '@testing-library/react-native';
import { LANGUAGES } from '@const/enums';
import * as errorToastModule from '@S/error-toast/error-toast';
import { MOCK_SERVER_IDS } from '@T/responses/runich';
import { setMockUserId, mockStore } from '@T/utils/mock-store';
import { renderWithProviders } from '@T/utils/test-utils';
import { MIGRATION_STATES } from '../const';
import MigrationProfileForm from './migration-profile-form';
import type { ProfileType } from '@S/card/types';

const mockUpdateProfile = jest.fn();
jest.mock('@R/services/profile/profile', () => ({
  useUpdateProfileByUserIdMutation: () => [mockUpdateProfile, { isLoading: false }],
}));

const profile: ProfileType = {
  age: '35',
  gender: 'MALE',
  height: '180',
  maxHeartRate: '190',
  restingHeartRate: '55',
  weight: '74',
};

describe('MigrationProfileForm', () => {
  beforeEach(() => {
    mockUpdateProfile.mockReset().mockImplementation(() => ({ unwrap: () => Promise.resolve(profile) }));
    mockStore.dispatch(setMockUserId(MOCK_SERVER_IDS.userId));
  });

  it('prefills and saves profile values before continuing', async () => {
    let resolveReady: (() => void) | undefined;
    const ready = new Promise<void>((resolve) => {
      resolveReady = resolve;
    });
    const onReady = jest.fn(() => resolveReady?.());
    await renderWithProviders(
      <MigrationProfileForm
        profile={profile}
        isLoading={false}
        copy={MIGRATION_STATES[LANGUAGES.english]}
        onReady={onReady}
      />,
    );

    expect(screen.getByTestId('migration-profile-age').props.value).toBe('35');
    expect(screen.getByTestId('migration-profile-max-heart-rate').props.value).toBe('190');

    await act(async () => {
      fireEvent.press(screen.getByTestId('migration-profile-continue'));
      await ready;
    });

    expect(onReady).toHaveBeenCalledTimes(1);
    expect(mockUpdateProfile).toHaveBeenCalledWith({
      id: MOCK_SERVER_IDS.userId,
      body: {
        age: '35',
        gender: 'male',
        height: '180',
        maxHeartRate: '190',
        restingHeartRate: '55',
        weight: '74',
      },
    });
  });

  it('reports an error and does not continue when saving the profile fails', async () => {
    const onReady = jest.fn();
    let resolveFailure: (() => void) | undefined;
    const failed = new Promise<void>((resolve) => {
      resolveFailure = resolve;
    });
    const errorToast = jest.spyOn(errorToastModule, 'errorToast').mockImplementation(() => resolveFailure?.());
    mockUpdateProfile.mockImplementation(() => ({ unwrap: () => Promise.reject(new Error('profile update failed')) }));

    await renderWithProviders(
      <MigrationProfileForm
        profile={profile}
        isLoading={false}
        copy={MIGRATION_STATES[LANGUAGES.english]}
        onReady={onReady}
      />,
    );
    await act(async () => {
      fireEvent.press(screen.getByTestId('migration-profile-continue'));
      await failed;
    });

    expect(errorToast).toHaveBeenCalled();
    expect(onReady).not.toHaveBeenCalled();
    errorToast.mockRestore();
  });

  it('lets a user continue with an empty profile while keeping optional zone inputs blank', async () => {
    const onReady = jest.fn();
    await renderWithProviders(
      <MigrationProfileForm
        profile={undefined}
        isLoading={false}
        copy={MIGRATION_STATES[LANGUAGES.english]}
        onReady={onReady}
      />,
    );

    for (const testID of [
      'migration-profile-age',
      'migration-profile-weight',
      'migration-profile-height',
      'migration-profile-resting-heart-rate',
      'migration-profile-max-heart-rate',
    ]) {
      expect(screen.getByTestId(testID).props.value).toBe('');
    }

    await act(async () => {
      fireEvent.press(screen.getByTestId('migration-profile-continue'));
      await Promise.resolve();
    });

    expect(mockUpdateProfile).toHaveBeenCalledWith({
      id: MOCK_SERVER_IDS.userId,
      body: {
        age: undefined,
        weight: undefined,
        height: undefined,
        restingHeartRate: undefined,
        maxHeartRate: undefined,
        gender: undefined,
      },
    });
    expect(onReady).toHaveBeenCalledTimes(1);
  });
});
