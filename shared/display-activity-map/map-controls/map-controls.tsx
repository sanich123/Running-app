import MapControlStack from '@S/map-control-stack/map-control-stack';
import type { MapControlsProps } from './types';

export default function MapControls({
  mapStyle,
  copy,
  onZoomIn,
  onZoomOut,
  onMapStyleChange,
  canZoomIn,
  canZoomOut,
  isDisabled = false,
  testIdPrefix = 'activity-route',
  children,
}: MapControlsProps) {
  return (
    <MapControlStack
      testID={`${testIdPrefix}-controls`}
      actions={[
        {
          androidIcon: 'layers-outline',
          iosSymbol: 'square.3.layers.3d',
          onPress: () => onMapStyleChange(mapStyle === 'map' ? 'satellite' : 'map'),
          disabled: isDisabled,
          accessibilityLabel: mapStyle === 'map' ? copy.satellite : copy.map,
          selected: mapStyle === 'satellite',
          testID: `${testIdPrefix}-style-toggle`,
        },
        {
          androidIcon: 'plus',
          iosSymbol: 'plus',
          onPress: onZoomIn,
          disabled: isDisabled || !canZoomIn,
          accessibilityLabel: copy.zoomIn,
          testID: `${testIdPrefix}-zoom-in`,
        },
        {
          androidIcon: 'minus',
          iosSymbol: 'minus',
          onPress: onZoomOut,
          disabled: isDisabled || !canZoomOut,
          accessibilityLabel: copy.zoomOut,
          testID: `${testIdPrefix}-zoom-out`,
        },
      ]}>
      {children}
    </MapControlStack>
  );
}
