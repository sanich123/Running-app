import type React from 'react';
import { act, fireEvent, screen } from '@testing-library/react-native';
import type * as ReactNativeTypes from 'react-native';
import { LANGUAGES } from '@const/enums';
import { renderWithProviders } from '@T/utils/test-utils';
import { GROUPS_COPY } from '../../../../const';
import GroupEventLocationPickerContent from './group-event-location-picker-content';
import type { MockNativeViewProps } from '@T/utils/mock-native-view';
import type * as MockNativeViewTools from '@T/utils/mock-native-view';

const mockReverseGeocode = jest.fn();

jest.mock('@rnmapbox/maps', () => {
  const ReactModule = jest.requireActual('react') as typeof React;
  const { createMockNativeView } = jest.requireActual('@T/utils/mock-native-view') as typeof MockNativeViewTools;
  const MockMapView = ReactModule.forwardRef<unknown, MockNativeViewProps>(
    ({ children, ...props }: MockNativeViewProps, ref) =>
      createMockNativeView(props, children as React.ReactNode, 'group-event-location-map', ref),
  );
  const MockCamera = ReactModule.forwardRef<unknown, MockNativeViewProps>((props: MockNativeViewProps, ref) =>
    createMockNativeView(props, undefined, 'group-event-location-camera', ref),
  );
  return {
    Camera: MockCamera,
    MapView: MockMapView,
    MarkerView: ({ children, ...props }: MockNativeViewProps) => createMockNativeView(props, children),
  };
});
jest.mock('expo-location', () => ({ reverseGeocodeAsync: (...args: unknown[]) => mockReverseGeocode(...args) }));
jest.mock('react-native/Libraries/Components/Keyboard/KeyboardAvoidingView', () => {
  const ReactModule = jest.requireActual('react') as typeof React;
  const ReactNative = jest.requireActual('react-native') as typeof ReactNativeTypes;
  return {
    __esModule: true,
    default: ({ children, ...props }: MockNativeViewProps) =>
      ReactModule.createElement(ReactNative.View, props, children),
  };
});

describe('GroupEventLocationPickerContent', () => {
  beforeEach(() => {
    mockReverseGeocode.mockReset();
    mockReverseGeocode.mockResolvedValue([{ name: 'Gorky Park' }]);
  });

  it('resolves a tapped map point and confirms its address', async () => {
    const onConfirm = jest.fn();
    await renderWithProviders(
      <GroupEventLocationPickerContent
        initialCoordinate={[37.6, 55.7]}
        copy={GROUPS_COPY[LANGUAGES.english]}
        onDismiss={jest.fn()}
        onConfirm={onConfirm}
      />,
    );

    await act(async () => {
      fireEvent(screen.getByTestId('group-event-location-map'), 'press', {
        geometry: { coordinates: [37.61, 55.75] },
      });
      await mockReverseGeocode.mock.results[0]?.value;
    });

    expect(screen.getByTestId('group-event-location-address')).toHaveProp('value', 'Gorky Park');
    fireEvent.press(screen.getByTestId('group-event-location-confirm'));
    expect(onConfirm).toHaveBeenCalledWith([37.61, 55.75], 'Gorky Park');
  });
});
