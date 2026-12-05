import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useAppSelector } from '@R/typed-hooks';
import { ACTIVITY_HEADER_BUTTON_SIZE } from '@Routes/activity/const';
import MapControlButton from '@S/map-control-button/map-control-button';
import { useActivityNavigationContext } from '../../navigation-context';
import { useActivityMapContext } from '../activity-map-context';
import {
  getNavigationRouteBounds,
  getNavigationRouteOfflineBounds,
  getOfflineMapBoundsCenter,
} from '../navigation/utils';
import type { OfflineBounds } from '@Routes/maps-page/const';

export default function NavigationControls() {
  const navigation = useActivityNavigationContext();
  const { language } = useAppSelector(({ settings }) => settings);
  const { readVisibleBounds } = useActivityMapContext();
  const routeBounds = useMemo(
    () => getNavigationRouteBounds(navigation?.navigationRoute ?? null),
    [navigation?.navigationRoute],
  );
  const routeOfflineBounds = useMemo(
    () => (routeBounds && routeBounds.pointCount >= 2 ? getNavigationRouteOfflineBounds(routeBounds) : null),
    [routeBounds],
  );

  if (!navigation?.navigationTrackId) return null;
  const activeNavigation = navigation;
  const navigationToggleLabel = activeNavigation.isNavigationActive
    ? activeNavigation.pauseNavigationLabel
    : activeNavigation.hasNavigationStarted
      ? activeNavigation.resumeNavigationLabel
      : activeNavigation.startNavigationLabel;
  const actionLabels =
    language === 'russian'
      ? {
          toggle: activeNavigation.isNavigationActive
            ? 'Пауза'
            : activeNavigation.hasNavigationStarted
              ? 'Далее'
              : 'Старт',
          finish: 'Завершить',
          route: activeNavigation.isNavigationRouteVisible ? 'Скрыть трек' : 'Показать трек',
          offlineMap: 'Скачать',
        }
      : {
          toggle: activeNavigation.isNavigationActive
            ? 'Pause'
            : activeNavigation.hasNavigationStarted
              ? 'Resume'
              : 'Start',
          finish: 'Finish',
          route: activeNavigation.isNavigationRouteVisible ? 'Hide route' : 'Show route',
          offlineMap: 'Download',
        };

  async function openOfflineMapDownloader() {
    if (!routeOfflineBounds) return;
    const centerCoordinate = getOfflineMapBoundsCenter(routeOfflineBounds);
    let visibleBounds: OfflineBounds | null = null;
    try {
      visibleBounds = (await readVisibleBounds?.()) ?? null;
    } catch {
      // Use the route bounds when the map view is not ready to report its viewport.
    }
    activeNavigation.onDownloadOfflineMap(visibleBounds ?? routeOfflineBounds, centerCoordinate);
  }

  return (
    <View style={styles.navigationActions} testID="navigation-actions">
      <View style={styles.navigationAction}>
        <Text numberOfLines={1} style={styles.actionLabel}>
          {actionLabels.toggle}
        </Text>
        <MapControlButton
          testID="toggle-navigation-active"
          buttonSize={ACTIVITY_HEADER_BUTTON_SIZE}
          iconSize={24}
          androidIcon={activeNavigation.isNavigationActive ? 'pause' : 'play'}
          androidAppearance="light"
          iosSymbol={activeNavigation.isNavigationActive ? 'pause.fill' : 'play.fill'}
          accessibilityLabel={navigationToggleLabel}
          onPress={activeNavigation.onToggleNavigationActive}
          selected={activeNavigation.isNavigationActive}
        />
      </View>
      <View style={styles.navigationAction}>
        <Text numberOfLines={1} style={styles.actionLabel}>
          {actionLabels.finish}
        </Text>
        <MapControlButton
          testID="finish-route-navigation"
          buttonSize={ACTIVITY_HEADER_BUTTON_SIZE}
          iconSize={24}
          androidIcon="close"
          androidAppearance="light"
          iosSymbol="xmark"
          accessibilityLabel={activeNavigation.finishNavigationLabel}
          onPress={activeNavigation.onFinishNavigation}
        />
      </View>
      <View style={styles.navigationAction}>
        <Text numberOfLines={1} style={styles.actionLabel}>
          {actionLabels.route}
        </Text>
        <MapControlButton
          testID="toggle-imported-route-visibility"
          buttonSize={ACTIVITY_HEADER_BUTTON_SIZE}
          iconSize={24}
          androidIcon={activeNavigation.isNavigationRouteVisible ? 'map' : 'map-outline'}
          androidAppearance="light"
          iosSymbol="map"
          accessibilityLabel={
            activeNavigation.isNavigationRouteVisible
              ? activeNavigation.hideImportedRouteLabel
              : activeNavigation.showImportedRouteLabel
          }
          onPress={activeNavigation.onToggleNavigationRouteVisibility}
          selected={activeNavigation.isNavigationRouteVisible}
        />
      </View>
      {routeOfflineBounds ? (
        <View style={styles.navigationAction}>
          <Text numberOfLines={1} style={styles.actionLabel}>
            {actionLabels.offlineMap}
          </Text>
          <MapControlButton
            testID="download-offline-map-for-route"
            buttonSize={ACTIVITY_HEADER_BUTTON_SIZE}
            iconSize={24}
            androidIcon="map"
            androidOverlayIcon="download"
            androidAppearance="light"
            iosSymbol="map"
            iosOverlaySymbol="arrow.down"
            accessibilityLabel={activeNavigation.downloadOfflineMapLabel}
            onPress={() => void openOfflineMapDownloader()}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  navigationActions: { alignItems: 'flex-start', flexDirection: 'row', gap: 4, justifyContent: 'space-between' },
  navigationAction: { alignItems: 'center', flex: 1, gap: 4, minWidth: 0 },
  actionLabel: { fontSize: 11, lineHeight: 14, minHeight: 14, textAlign: 'center' },
});
