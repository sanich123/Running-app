import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet';
import { MapView, Camera, UserLocation } from '@rnmapbox/maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform, View, StyleSheet } from 'react-native';
import { ActivityIndicator, useTheme } from 'react-native-paper';
import BatteryOptimizationModal from '@Routes/activity/battery-optimization-modal/battery-optimization-modal';
import { ACTIVITY_ROUTE_REPLAY_MAP_STYLES } from '@S/activity-route-replay/const';
import MapRouteLine from '@S/display-activity-map/map-route-line/map-route-line';
import RouteKilometreMarkers from '@S/display-activity-map/route-kilometre-markers/route-kilometre-markers';
import { getMapControlStackTopOffset } from '@S/map-control-stack/const';
import { useActivityNavigationContext } from '../navigation-context';
import ActivityMapContext from './activity-map-context';
import LocationPermissions from './location-permissions/location-permissions';
import LocationSourceNotice from './location-source-notice/location-source-notice';
import MapControls from './map-controls/map-controls';
import MapNavIcon from './map-nav-icon/map-nav-icon';
import NavigationControls from './navigation-controls/navigation-controls';
import NavigationInstructionBanner from './navigation-instruction-banner/navigation-instruction-banner';
import NavigationManeuverLayer from './navigation-maneuver-layer/navigation-maneuver-layer';
import NavigationRouteLayer from './navigation-route-layer/navigation-route-layer';
import PauseMarkers from './pause-markers/pause-markers';
import useActivityMap from './use-activity-map';
import type { BottomSheetMethods } from '@gorhom/bottom-sheet/lib/typescript/types';
import type { OfflineBounds } from '@Routes/maps-page/const';

export default function Map({
  onLocationReadinessChange,
  allowSheetExpansion = true,
  children,
}: {
  onLocationReadinessChange: (isReady: boolean) => void;
  allowSheetExpansion?: boolean;
  children?: (isSheetExpanded: boolean) => { content: ReactNode; footer: ReactNode };
}) {
  const { colors } = useTheme();
  const { top: safeAreaTop } = useSafeAreaInsets();
  const {
    canRenderMap,
    isLoadingLocationPrerequisites,
    locationSourceMessage,
    activityMapContext,
    mapViewProps: { currentPosition, cameraRef, cameraDefaultSettings },
  } = useActivityMap(onLocationReadinessChange);
  const navigation = useActivityNavigationContext();
  const hasNavigationRoute = Boolean(navigation?.navigationTrackId);
  const sheetRef = useRef<BottomSheetMethods>(null);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [isSatellite, setIsSatellite] = useState(false);
  const sheetContent = children?.(sheetIndex > 0);
  const snapPoints = useMemo(
    () => [allowSheetExpansion && navigation?.isNavigationActive ? '48%' : '38%'],
    [allowSheetExpansion, navigation?.isNavigationActive],
  );
  const onToggleMapStyle = useCallback(() => setIsSatellite((current) => !current), []);
  const [hasMapLoaded, setHasMapLoaded] = useState(false);
  const mapRef = useRef<MapView>(null);
  const mapContextValue = useMemo(
    () => ({
      ...activityMapContext,
      mapControls: {
        ...activityMapContext.mapControls,
        isSatellite,
        onToggleMapStyle,
      },
      readVisibleBounds: async (): Promise<OfflineBounds | null> => {
        const bounds = await mapRef.current?.getVisibleBounds();
        if (!bounds || bounds.length < 2) return null;
        const [northEast, southWest] = bounds;
        if (!northEast || !southWest || northEast.length < 2 || southWest.length < 2) return null;
        return [
          [northEast[0], northEast[1]],
          [southWest[0], southWest[1]],
        ];
      },
    }),
    [activityMapContext, isSatellite, onToggleMapStyle],
  );

  useEffect(() => {
    sheetRef.current?.snapToIndex(allowSheetExpansion && navigation?.isNavigationActive ? 1 : 0);
  }, [allowSheetExpansion, navigation?.isNavigationActive]);

  return (
    <ActivityMapContext.Provider value={mapContextValue}>
      {isLoadingLocationPrerequisites ? (
        <View style={[styles.permissionLoading, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" testID="activity-permissions-loading" />
        </View>
      ) : canRenderMap ? (
        <View style={styles.mapWrapper}>
          <View testID="activity-map-layer" style={styles.mapLayer}>
            <MapView
              ref={mapRef}
              style={styles.mapView}
              styleURL={isSatellite ? ACTIVITY_ROUTE_REPLAY_MAP_STYLES.satellite : ACTIVITY_ROUTE_REPLAY_MAP_STYLES.map}
              scaleBarEnabled={false}
              onDidFinishLoadingMap={() => setHasMapLoaded(true)}>
              <UserLocation
                visible={!currentPosition}
                animated
                {...(Platform.OS === 'android' ? { androidRenderMode: 'compass' as const } : {})}
              />
              <MapNavIcon />
              <Camera ref={cameraRef} defaultSettings={cameraDefaultSettings} followUserLocation={false} />
              <MapRouteLine />
              <NavigationRouteLayer cameraRef={cameraRef} canRenderMap={canRenderMap} hasMapLoaded={hasMapLoaded} />
              <NavigationManeuverLayer />
              <PauseMarkers />
              <RouteKilometreMarkers />
            </MapView>
          </View>
          <LocationSourceNotice message={locationSourceMessage} />
          <View pointerEvents="box-none" style={styles.mapActions}>
            <MapControls />
            <View
              pointerEvents="box-none"
              style={[styles.batteryAction, { top: getMapControlStackTopOffset(safeAreaTop) }]}>
              <BatteryOptimizationModal />
            </View>
          </View>
          <BottomSheet
            ref={sheetRef}
            index={0}
            snapPoints={snapPoints}
            enableDynamicSizing
            enableHandlePanningGesture={allowSheetExpansion}
            enableContentPanningGesture={allowSheetExpansion}
            handleStyle={[styles.sheetHandle, { backgroundColor: colors.surface, borderColor: 'transparent' }]}
            backgroundStyle={[styles.sheetBackground, { backgroundColor: colors.surface }]}
            handleIndicatorStyle={{ backgroundColor: colors.onSurfaceVariant }}
            onChange={setSheetIndex}>
            <BottomSheetView style={styles.sheetContent}>
              {sheetIndex > 0 ? <NavigationInstructionBanner /> : null}
              <NavigationControls />
              {hasNavigationRoute && sheetIndex === 0 ? null : sheetContent?.content}
              {sheetContent?.footer}
            </BottomSheetView>
          </BottomSheet>
        </View>
      ) : (
        <LocationPermissions />
      )}
    </ActivityMapContext.Provider>
  );
}

const styles = StyleSheet.create({
  mapWrapper: { flex: 1, position: 'relative' },
  mapLayer: { flex: 1 },
  mapView: { flex: 1 },
  permissionLoading: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  mapActions: { ...StyleSheet.absoluteFill, zIndex: 1 },
  batteryAction: { left: 16, position: 'absolute' },
  sheetHandle: {
    borderColor: 'transparent',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 0,
    height: 24,
    paddingTop: 8,
    paddingBottom: 8,
  },
  sheetBackground: { borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  sheetContent: { gap: 8, paddingHorizontal: 16, paddingTop: 2, paddingBottom: 16 },
});
