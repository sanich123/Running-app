import type React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '@T/utils/test-utils';
import GroupEventMapPreview from './group-event-map-preview';
import type { MockNativeViewProps } from '@T/utils/mock-native-view';
import type * as MockNativeViewTools from '@T/utils/mock-native-view';

jest.mock('@rnmapbox/maps', () => {
  const { createMockNativeView } = jest.requireActual('@T/utils/mock-native-view') as typeof MockNativeViewTools;
  return {
    Camera: (props: MockNativeViewProps) => createMockNativeView(props, undefined, 'group-event-map-preview-camera'),
    MapView: (props: MockNativeViewProps) =>
      createMockNativeView(props, props.children as React.ReactNode, 'group-event-map-preview-map'),
    MarkerView: ({ children, ...props }: MockNativeViewProps) =>
      createMockNativeView(props, children as React.ReactNode, 'group-event-map-preview-marker'),
  };
});

describe('GroupEventMapPreview', () => {
  it('centers a compact preview on the event and opens its map when pressed', async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <GroupEventMapPreview
        coordinate={[37.61731234567891, 55.75581123456789]}
        locationName="Tverskaya Street, Moscow"
        onPress={onPress}
      />,
    );

    expect(screen.getByTestId('group-event-map-preview')).toBeOnTheScreen();
    expect(screen.getByTestId('group-event-map-preview-camera')).toHaveProp('defaultSettings', {
      centerCoordinate: [37.61731234567891, 55.75581123456789],
      zoomLevel: 14,
    });
    expect(screen.getByTestId('group-event-map-preview-marker')).toHaveProp(
      'coordinate',
      [37.61731234567891, 55.75581123456789],
    );

    fireEvent.press(screen.getByTestId('group-event-map-preview-open'));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('group-event-map-preview-open')).toHaveAccessibleName('Tverskaya Street, Moscow');
  });
});
