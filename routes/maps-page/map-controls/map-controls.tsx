import MapControlStack from '@S/map-control-stack/map-control-stack';
import type { MapControlsProps } from './types';

export default function MapControls({
  copy,
  isSatellite,
  is3d,
  onToggleMapStyle,
  onTogglePitch,
  onLocate,
  onSearch,
  onZoomIn,
  onZoomOut,
}: MapControlsProps) {
  return (
    <MapControlStack
      testID="routes-map-controls"
      actions={[
        {
          accessibilityLabel: isSatellite ? copy.satellite : copy.street,
          androidIcon: 'layers-outline',
          iosSymbol: 'square.3.layers.3d',
          onPress: onToggleMapStyle,
          selected: isSatellite,
          testID: 'toggle-map-style',
        },
        {
          accessibilityLabel: is3d ? copy.switchTo2d : copy.switchTo3d,
          androidIcon: is3d ? 'numeric-2-box-outline' : 'numeric-3-box-outline',
          iosSymbol: is3d ? '2.square' : '3.square',
          onPress: onTogglePitch,
          selected: is3d,
          testID: 'toggle-map-pitch',
        },
        {
          accessibilityLabel: copy.locate,
          androidIcon: 'crosshairs-gps',
          iosSymbol: 'scope',
          onPress: onLocate,
          testID: 'center-map-on-location',
        },
        {
          accessibilityLabel: copy.search,
          androidIcon: 'magnify',
          iosSymbol: 'magnifyingglass',
          onPress: onSearch,
          testID: 'open-map-search',
        },
        {
          accessibilityLabel: copy.zoomIn,
          androidIcon: 'plus',
          iosSymbol: 'plus',
          onPress: () => onZoomIn?.(),
          testID: 'zoom-map-in',
        },
        {
          accessibilityLabel: copy.zoomOut,
          androidIcon: 'minus',
          iosSymbol: 'minus',
          onPress: () => onZoomOut?.(),
          testID: 'zoom-map-out',
        },
      ]}
    />
  );
}
