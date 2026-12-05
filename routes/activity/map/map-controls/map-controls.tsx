import { useRouter } from 'expo-router';
import { ROUTES } from '@const/enums';
import { useAppSelector } from '@R/typed-hooks';
import MapControlStack from '@S/map-control-stack/map-control-stack';
import { useActivityMapContext } from '../activity-map-context';

export default function MapControls() {
  const { push } = useRouter();
  const { language } = useAppSelector(({ settings }) => settings);
  const {
    mapControls: {
      mapZoomLevel,
      isCenteringOnCurrentLocation,
      isSatellite,
      onZoomIn,
      onZoomOut,
      onCenterOnCurrentLocation,
      onToggleMapStyle,
    },
  } = useActivityMapContext();
  const labels =
    language === 'russian'
      ? {
          routes: 'Сохранённые маршруты',
          satellite: 'Переключить на спутниковую карту',
          street: 'Переключить на обычную карту',
          center: 'Текущее местоположение',
          zoomIn: 'Увеличить масштаб карты',
          zoomOut: 'Уменьшить масштаб карты',
        }
      : {
          routes: 'Saved routes',
          satellite: 'Switch to satellite map',
          street: 'Switch to street map',
          center: 'Current location',
          zoomIn: 'Zoom in on map',
          zoomOut: 'Zoom out on map',
        };

  return (
    <MapControlStack
      testID="activity-map-controls"
      actions={[
        {
          testID: 'activity-routes-button',
          androidIcon: 'map',
          iosSymbol: 'map',
          onPress: () => push(`/${ROUTES.routes}`),
          accessibilityLabel: labels.routes,
          androidAppearance: 'light',
        },
        {
          testID: 'toggle-activity-map-style',
          androidIcon: 'layers-outline',
          iosSymbol: 'square.3.layers.3d',
          selected: isSatellite,
          onPress: onToggleMapStyle,
          accessibilityLabel: isSatellite ? labels.street : labels.satellite,
          androidAppearance: 'light',
        },
        {
          testID: 'move-to-current-location',
          androidIcon: 'crosshairs-gps',
          iosSymbol: 'scope',
          loading: isCenteringOnCurrentLocation,
          loadingTestID: 'current-location-loading',
          onPress: () => void onCenterOnCurrentLocation(),
          accessibilityLabel: labels.center,
          androidAppearance: 'light',
        },
        {
          testID: 'increase-map-zoom',
          androidIcon: 'plus',
          iosSymbol: 'plus',
          disabled: mapZoomLevel >= 20,
          onPress: onZoomIn,
          accessibilityLabel: labels.zoomIn,
          androidAppearance: 'light',
        },
        {
          testID: 'decrease-map-zoom',
          androidIcon: 'minus',
          iosSymbol: 'minus',
          disabled: mapZoomLevel <= 3,
          onPress: onZoomOut,
          accessibilityLabel: labels.zoomOut,
          androidAppearance: 'light',
        },
      ]}
    />
  );
}
