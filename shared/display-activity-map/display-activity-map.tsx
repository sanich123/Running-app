import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, LineLayer, MapView, ShapeSource } from '@rnmapbox/maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useAppSelector } from '@R/typed-hooks';
import {
  ACTIVITY_ROUTE_REPLAY_MAPBOX_ANDROID_ATTRIBUTION_LEFT_INSET,
  ACTIVITY_ROUTE_REPLAY_MAPBOX_ATTRIBUTION_LEFT_INSET,
  ACTIVITY_ROUTE_REPLAY_MAPBOX_LOGO_LEFT_INSET,
  getActivityRouteReplayMapboxBrandingBottomOffset,
} from '@S/activity-route-replay/const';
import ActivityMapMarkers from './activity-map-markers/activity-map-markers';
import {
  DISPLAY_ACTIVITY_MAP_CAMERA_PADDING,
  DISPLAY_ACTIVITY_MAP_FOCUS_PADDING,
  DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_COLOR,
  DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_HIGHLIGHT_COLOR,
  DISPLAY_ACTIVITY_MAP_HIGHLIGHT_OUTLINE_COLOR,
  DISPLAY_ACTIVITY_MAP_INITIAL_ZOOM,
  DISPLAY_ACTIVITY_MAP_MAX_ZOOM,
  DISPLAY_ACTIVITY_MAP_MIN_ZOOM,
  DISPLAY_ACTIVITY_MAP_RECORD_SEGMENT_COLOR,
  DISPLAY_ACTIVITY_MAP_STYLES,
  DISPLAY_ACTIVITY_MAP_TEXT,
} from './const';
import MapControls from './map-controls/map-controls';
import RouteLine from './map-route-line/map-route-line';
import MapboxWeb from './mapbox-web/mapbox-web';
import RouteKilometreMarkers from './route-kilometre-markers/route-kilometre-markers';
import { getActivityMapBounds, getCoordinatesBounds, getRouteSpeedColors } from './utils';
import type { DisplayMapStyle, WebMapControlsHandle } from './map-controls/types';
import type { DisplayActivityMapProps } from '@S/card/types';

export default function DisplayActivityMap({
  locations,
  kilometresSplit,
  gpsAnomalies,
  recordSegment,
  highlightRecordSegment = false,
  highlightGpsAnomalies = false,
  focusedGpsAnomalyIndex = 0,
}: DisplayActivityMapProps) {
  const { colors } = useTheme();
  const { bottom: safeAreaBottomInset } = useSafeAreaInsets();
  const { language } = useAppSelector(({ settings }) => settings);
  const copy = DISPLAY_ACTIVITY_MAP_TEXT[language];
  const cameraRef = useRef<Camera>(null);
  const webMapControlsRef = useRef<WebMapControlsHandle>(null);
  const [zoomLevel, setZoomLevel] = useState(DISPLAY_ACTIVITY_MAP_INITIAL_ZOOM);
  const [mapStyle, setMapStyle] = useState<DisplayMapStyle>('map');
  const validLocations = useMemo(
    () =>
      locations.filter(({ coords: { longitude, latitude } }) => {
        return Number.isFinite(longitude) && Number.isFinite(latitude);
      }),
    [locations],
  );
  const mapData = useMemo(
    () => (validLocations.length >= 2 ? getActivityMapBounds(validLocations) : null),
    [validLocations],
  );
  const routeSegmentColors = useMemo(() => getRouteSpeedColors(validLocations), [validLocations]);
  const anomalyCoordinates = useMemo(
    () =>
      gpsAnomalies?.flatMap(({ coordinates }) => {
        const points = coordinates.map(({ longitude, latitude }) => [longitude, latitude]);
        return points.length > 1 ? [points] : [];
      }) ?? [],
    [gpsAnomalies],
  );
  const recordCoordinates = useMemo(
    () => recordSegment?.coordinates.map(({ longitude, latitude }) => [longitude, latitude]) ?? [],
    [recordSegment],
  );
  const focusedAnomalyCoordinates = anomalyCoordinates[focusedGpsAnomalyIndex] ?? [];
  const recordBounds = useMemo(() => getCoordinatesBounds(recordCoordinates), [recordCoordinates]);
  const anomalyBounds = useMemo(
    () => anomalyCoordinates.map((coordinates) => getCoordinatesBounds(coordinates)),
    [anomalyCoordinates],
  );
  const focusedMapBounds = highlightRecordSegment
    ? recordBounds
    : highlightGpsAnomalies
      ? (anomalyBounds[focusedGpsAnomalyIndex] ?? null)
      : null;
  const focusKey = highlightRecordSegment
    ? 'record-segment'
    : highlightGpsAnomalies
      ? `gps-anomaly-${focusedGpsAnomalyIndex}`
      : 'route';
  const previousFocusKeyRef = useRef(focusKey);

  useEffect(() => {
    if (previousFocusKeyRef.current === focusKey) return;
    previousFocusKeyRef.current = focusKey;
    if (Platform.OS === 'web') return;
    const bounds = focusedMapBounds?.bounds ?? mapData?.bounds;
    if (!bounds) return;
    cameraRef.current?.fitBounds(
      bounds.ne,
      bounds.sw,
      [
        focusedMapBounds
          ? DISPLAY_ACTIVITY_MAP_FOCUS_PADDING.paddingTop
          : DISPLAY_ACTIVITY_MAP_CAMERA_PADDING.paddingTop,
        focusedMapBounds
          ? DISPLAY_ACTIVITY_MAP_FOCUS_PADDING.paddingRight
          : DISPLAY_ACTIVITY_MAP_CAMERA_PADDING.paddingRight,
        focusedMapBounds
          ? DISPLAY_ACTIVITY_MAP_FOCUS_PADDING.paddingBottom
          : DISPLAY_ACTIVITY_MAP_CAMERA_PADDING.paddingBottom,
        focusedMapBounds
          ? DISPLAY_ACTIVITY_MAP_FOCUS_PADDING.paddingLeft
          : DISPLAY_ACTIVITY_MAP_CAMERA_PADDING.paddingLeft,
      ],
      700,
    );
  }, [focusKey, focusedMapBounds, mapData]);

  return (
    <View style={styles.mapWrapper}>
      {mapData ? (
        <>
          {Platform.OS === 'web' ? (
            <MapboxWeb
              boundBox={focusedMapBounds?.boundBox ?? mapData.boundBox}
              routeCoordinates={mapData.routeCoordinates}
              routeSegmentColors={routeSegmentColors}
              anomalyCoordinates={anomalyCoordinates}
              recordCoordinates={recordCoordinates}
              highlightRecordSegment={highlightRecordSegment}
              highlightGpsAnomalies={highlightGpsAnomalies}
              focusedGpsAnomalyIndex={focusedGpsAnomalyIndex}
              fitBoundsPadding={
                focusedMapBounds ? DISPLAY_ACTIVITY_MAP_FOCUS_PADDING : DISPLAY_ACTIVITY_MAP_CAMERA_PADDING
              }
              kilometresSplit={kilometresSplit}
              kilometreUnit={copy.kilometreUnit}
              mapStyleURL={DISPLAY_ACTIVITY_MAP_STYLES[mapStyle]}
              mapControlsRef={webMapControlsRef}
            />
          ) : (
            <MapView
              style={styles.map}
              styleURL={DISPLAY_ACTIVITY_MAP_STYLES[mapStyle]}
              logoPosition={{
                bottom:
                  Platform.OS === 'ios' ? 0 : getActivityRouteReplayMapboxBrandingBottomOffset(safeAreaBottomInset),
                left: ACTIVITY_ROUTE_REPLAY_MAPBOX_LOGO_LEFT_INSET,
              }}
              attributionPosition={{
                bottom:
                  Platform.OS === 'ios' ? 0 : getActivityRouteReplayMapboxBrandingBottomOffset(safeAreaBottomInset),
                left:
                  Platform.OS === 'android'
                    ? ACTIVITY_ROUTE_REPLAY_MAPBOX_ANDROID_ATTRIBUTION_LEFT_INSET
                    : ACTIVITY_ROUTE_REPLAY_MAPBOX_ATTRIBUTION_LEFT_INSET,
              }}
              scaleBarEnabled={false}>
              <Camera
                ref={cameraRef}
                animationMode="flyTo"
                animationDuration={1000}
                bounds={mapData.bounds}
                padding={DISPLAY_ACTIVITY_MAP_CAMERA_PADDING}
              />
              <RouteLine locations={validLocations} segmentColors={routeSegmentColors} />
              {anomalyCoordinates.length ? (
                <ShapeSource
                  testID="activity-gps-anomalies"
                  id="activity-gps-anomalies"
                  shape={{
                    type: 'FeatureCollection',
                    features: anomalyCoordinates.map((coordinates, index) => ({
                      type: 'Feature' as const,
                      id: index,
                      properties: {},
                      geometry: { type: 'LineString' as const, coordinates },
                    })),
                  }}>
                  <LineLayer
                    id="activity-gps-anomalies-line"
                    aboveLayerID="activity-route-line"
                    style={{
                      lineColor: DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_COLOR,
                      lineWidth: 7,
                      lineCap: 'round',
                      lineJoin: 'round',
                      lineDasharray: [1.5, 1],
                    }}
                  />
                </ShapeSource>
              ) : null}
              {highlightGpsAnomalies && focusedAnomalyCoordinates.length > 1 ? (
                <ShapeSource
                  id="activity-focused-gps-anomaly"
                  shape={{
                    type: 'Feature',
                    properties: {},
                    geometry: { type: 'LineString', coordinates: focusedAnomalyCoordinates },
                  }}>
                  <LineLayer
                    id="activity-focused-gps-anomaly-outline"
                    aboveLayerID="activity-gps-anomalies-line"
                    style={{
                      lineColor: DISPLAY_ACTIVITY_MAP_HIGHLIGHT_OUTLINE_COLOR,
                      lineWidth: 13,
                      lineCap: 'round',
                      lineJoin: 'round',
                      lineDasharray: [1.5, 1],
                    }}
                  />
                  <LineLayer
                    id="activity-focused-gps-anomaly-line"
                    aboveLayerID="activity-focused-gps-anomaly-outline"
                    style={{
                      lineColor: DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_HIGHLIGHT_COLOR,
                      lineWidth: 9,
                      lineCap: 'round',
                      lineJoin: 'round',
                    }}
                  />
                </ShapeSource>
              ) : null}
              {recordCoordinates.length > 1 ? (
                <ShapeSource
                  testID="activity-record-segment"
                  id="activity-record-segment"
                  shape={{
                    type: 'Feature',
                    properties: {},
                    geometry: { type: 'LineString', coordinates: recordCoordinates },
                  }}>
                  <LineLayer
                    id="activity-record-segment-outline"
                    aboveLayerID={anomalyCoordinates.length ? 'activity-gps-anomalies-line' : 'activity-route-line'}
                    style={{
                      lineColor: DISPLAY_ACTIVITY_MAP_HIGHLIGHT_OUTLINE_COLOR,
                      lineWidth: highlightRecordSegment ? 13 : 7,
                      lineCap: 'round',
                      lineJoin: 'round',
                    }}
                  />
                  <LineLayer
                    id="activity-record-segment-line"
                    aboveLayerID="activity-record-segment-outline"
                    style={{
                      lineColor: DISPLAY_ACTIVITY_MAP_RECORD_SEGMENT_COLOR,
                      lineWidth: highlightRecordSegment ? 8 : 4,
                      lineCap: 'round',
                      lineJoin: 'round',
                    }}
                  />
                </ShapeSource>
              ) : null}
              <RouteKilometreMarkers kilometresSplit={kilometresSplit} kilometreUnit={copy.kilometreUnit} />
              <ActivityMapMarkers locations={validLocations} />
            </MapView>
          )}
          <MapControls
            mapStyle={mapStyle}
            copy={copy}
            onZoomIn={() => {
              const nextZoomLevel = Math.min(DISPLAY_ACTIVITY_MAP_MAX_ZOOM, zoomLevel + 1);
              setZoomLevel(nextZoomLevel);
              if (Platform.OS === 'web') {
                webMapControlsRef.current?.zoomTo(nextZoomLevel, 250);
              } else {
                cameraRef.current?.zoomTo(nextZoomLevel, 250);
              }
            }}
            onZoomOut={() => {
              const nextZoomLevel = Math.max(DISPLAY_ACTIVITY_MAP_MIN_ZOOM, zoomLevel - 1);
              setZoomLevel(nextZoomLevel);
              if (Platform.OS === 'web') {
                webMapControlsRef.current?.zoomTo(nextZoomLevel, 250);
              } else {
                cameraRef.current?.zoomTo(nextZoomLevel, 250);
              }
            }}
            onMapStyleChange={setMapStyle}
            canZoomIn={zoomLevel < DISPLAY_ACTIVITY_MAP_MAX_ZOOM}
            canZoomOut={zoomLevel > DISPLAY_ACTIVITY_MAP_MIN_ZOOM}
            testIdPrefix="activity-map"
          />
        </>
      ) : (
        <View style={[styles.emptyState, { backgroundColor: colors.background }]}>
          <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>
            {copy.insufficientData}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyState: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: 24 },
  map: { flex: 1 },
  mapWrapper: { flex: 1, position: 'relative' },
});
