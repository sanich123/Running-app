import type React from 'react';
import { afterEach } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import type * as ReactNativeTypes from 'react-native';
import { LANGUAGES } from '@const/enums';
import { renderWithProviders } from '@T/utils/test-utils';
import { GROUPS_COPY } from '../../../const';
import GroupEventLocationPicker from './group-event-location-picker';
import type { MockNativeViewProps } from '@T/utils/mock-native-view';
import type * as MockNativeViewTools from '@T/utils/mock-native-view';

const mockGetForegroundPermissions = jest.fn();
const mockRequestForegroundPermissions = jest.fn();
const mockReverseGeocode = jest.fn();

jest.mock('@rnmapbox/maps', () => {
  const ReactModule = jest.requireActual('react') as typeof React;
  const { createMockNativeView } = jest.requireActual('@T/utils/mock-native-view') as typeof MockNativeViewTools;
  const MockMapView = ReactModule.forwardRef<unknown, MockNativeViewProps>(
    ({ children, ...props }: MockNativeViewProps, ref) =>
      createMockNativeView(props, children as React.ReactNode, 'group-event-location-map', ref),
  );
  const MockCamera = ReactModule.forwardRef<unknown, MockNativeViewProps>((props, ref) =>
    createMockNativeView(props, undefined, 'group-event-location-camera', ref),
  );
  return {
    Camera: MockCamera,
    MapView: MockMapView,
    MarkerView: ({ children, ...props }: MockNativeViewProps) => createMockNativeView(props, children),
  };
});
jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: (...args: unknown[]) => mockGetForegroundPermissions(...args),
  requestForegroundPermissionsAsync: (...args: unknown[]) => mockRequestForegroundPermissions(...args),
  reverseGeocodeAsync: (...args: unknown[]) => mockReverseGeocode(...args),
}));
jest.mock('react-native/Libraries/Components/Keyboard/KeyboardAvoidingView', () => {
  const ReactModule = jest.requireActual('react') as typeof React;
  const ReactNative = jest.requireActual('react-native') as typeof ReactNativeTypes;
  return {
    __esModule: true,
    default: ({ children, ...props }: MockNativeViewProps) =>
      ReactModule.createElement(ReactNative.View, props, children),
  };
});

describe('GroupEventLocationPicker', () => {
  const originalPlatformOS = Platform.OS;
  const copy = GROUPS_COPY[LANGUAGES.english];

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetForegroundPermissions.mockResolvedValue({ granted: true, canAskAgain: true });
    mockRequestForegroundPermissions.mockResolvedValue({ granted: true, canAskAgain: true });
    mockReverseGeocode.mockResolvedValue([{ name: 'Gorky Park' }]);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalPlatformOS });
  });

  it('lets Android resize the map for the keyboard without a second height adjustment', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    await renderWithProviders(
      <GroupEventLocationPicker
        visible
        initialCoordinate={[37.6, 55.7]}
        copy={copy}
        onDismiss={jest.fn()}
        onConfirm={jest.fn()}
      />,
    );

    expect(screen.getByTestId('group-event-location-picker-screen').props.behavior).toBeUndefined();
  });

  it('requests Android location permission before resolving a selected map point', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    mockGetForegroundPermissions.mockResolvedValue({ granted: false, canAskAgain: true });
    await renderWithProviders(
      <GroupEventLocationPicker
        visible
        initialCoordinate={[37.6, 55.7]}
        copy={copy}
        onDismiss={jest.fn()}
        onConfirm={jest.fn()}
      />,
    );

    await act(async () => {
      fireEvent(screen.getByTestId('group-event-location-map'), 'press', {
        geometry: { coordinates: ['37.61', '55.75'] },
      });
      for (let attempt = 0; attempt < 5 && !mockReverseGeocode.mock.results.length; attempt += 1) {
        await Promise.resolve();
      }
      await mockReverseGeocode.mock.results[0]?.value;
    });

    expect(mockReverseGeocode).toHaveBeenCalledWith({ latitude: 55.75, longitude: 37.61 });
    expect(mockRequestForegroundPermissions).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('group-event-location-address')).toHaveProp('value', 'Gorky Park');
  });

  it('keeps a selected point usable when Android location permission is denied', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    mockGetForegroundPermissions.mockResolvedValue({ granted: false, canAskAgain: false });
    mockRequestForegroundPermissions.mockResolvedValue({ granted: false, canAskAgain: false });
    const onConfirm = jest.fn();
    await renderWithProviders(
      <GroupEventLocationPicker
        visible
        initialCoordinate={[37.6, 55.7]}
        copy={copy}
        onDismiss={jest.fn()}
        onConfirm={onConfirm}
      />,
    );

    await act(async () => {
      fireEvent(screen.getByTestId('group-event-location-map'), 'press', {
        geometry: { coordinates: ['37.61', '55.75'] },
      });
      for (let attempt = 0; attempt < 5; attempt += 1) await Promise.resolve();
    });

    expect(mockReverseGeocode).not.toHaveBeenCalled();
    expect(screen.getByTestId('group-event-location-address')).toHaveProp('value', '55.75000, 37.61000');
    fireEvent.press(screen.getByTestId('group-event-location-confirm'));
    expect(onConfirm).toHaveBeenCalledWith([37.61, 55.75], '55.75000, 37.61000');
  });

  it('uses the selected coordinates when reverse geocoding fails', async () => {
    mockReverseGeocode.mockRejectedValueOnce(new Error('Geocoder unavailable'));
    await renderWithProviders(
      <GroupEventLocationPicker
        visible
        initialCoordinate={[37.6, 55.7]}
        copy={copy}
        onDismiss={jest.fn()}
        onConfirm={jest.fn()}
      />,
    );

    await act(async () => {
      fireEvent(screen.getByTestId('group-event-location-map'), 'press', {
        geometry: { coordinates: [37.61, 55.75] },
      });
      for (let attempt = 0; attempt < 5 && !mockReverseGeocode.mock.results.length; attempt += 1) {
        await Promise.resolve();
      }
      await mockReverseGeocode.mock.results[0]?.value.catch(() => undefined);
    });

    expect(screen.getByTestId('group-event-location-address')).toHaveProp('value', '55.75000, 37.61000');
    expect(screen.getByTestId('group-event-location-confirm')).not.toBeDisabled();
  });

  it('uses coordinates when the geocoder returns no address', async () => {
    mockReverseGeocode.mockResolvedValueOnce([]);
    await renderWithProviders(
      <GroupEventLocationPicker
        visible
        initialCoordinate={[37.6, 55.7]}
        copy={copy}
        onDismiss={jest.fn()}
        onConfirm={jest.fn()}
      />,
    );

    await act(async () => {
      fireEvent(screen.getByTestId('group-event-location-map'), 'press', {
        geometry: { coordinates: [37.61, 55.75] },
      });
      for (let attempt = 0; attempt < 5 && !mockReverseGeocode.mock.results.length; attempt += 1) {
        await Promise.resolve();
      }
      await mockReverseGeocode.mock.results[0]?.value;
    });

    expect(screen.getByTestId('group-event-location-address')).toHaveProp('value', '55.75000, 37.61000');
  });

  it('ignores a map point with invalid coordinates', async () => {
    await renderWithProviders(
      <GroupEventLocationPicker
        visible
        initialCoordinate={[37.6, 55.7]}
        copy={copy}
        onDismiss={jest.fn()}
        onConfirm={jest.fn()}
      />,
    );

    fireEvent(screen.getByTestId('group-event-location-map'), 'press', {
      geometry: { coordinates: ['not-longitude', 55.75] },
    });

    expect(mockReverseGeocode).not.toHaveBeenCalled();
    expect(screen.getByTestId('group-event-location-address')).toHaveProp('value', '');
    expect(screen.getByTestId('group-event-location-confirm')).toBeDisabled();
  });

  it('keeps keyboard padding on iOS', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    await renderWithProviders(
      <GroupEventLocationPicker
        visible
        initialCoordinate={[37.6, 55.7]}
        copy={copy}
        onDismiss={jest.fn()}
        onConfirm={jest.fn()}
      />,
    );

    expect(screen.getByTestId('group-event-location-picker-screen')).toHaveProp('behavior', 'padding');
  });
});
