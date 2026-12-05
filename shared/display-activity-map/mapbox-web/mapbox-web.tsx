import { useMemo, useRef, useEffect, useState } from 'react';
import { AttributionControl, Map as MapboxMap, Marker as MapboxMarker, Popup as MapboxPopup } from 'mapbox-gl';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from 'react-native-paper';
import {
  ACTIVITY_ROUTE_REPLAY_TERRAIN_EXAGGERATION,
  ACTIVITY_ROUTE_REPLAY_TERRAIN_SOURCE_URL,
} from '@S/activity-route-replay/const';
import {
  DISPLAY_ACTIVITY_MAP_CAMERA_PADDING,
  DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_COLOR,
  DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_HIGHLIGHT_COLOR,
  DISPLAY_ACTIVITY_MAP_HIGHLIGHT_OUTLINE_COLOR,
  DISPLAY_ACTIVITY_MAP_RECORD_SEGMENT_COLOR,
} from '../const';
import {
  EMPTY_MAPBOX_LINE_COORDINATES,
  EMPTY_MAPBOX_LINE_SEGMENTS,
  getRouteSpeedGradient,
  getKilometreSplitFeatures,
  getRouteBaseFeatures,
  getRouteFeatures,
  loadMapboxStyles,
  updateMapboxBrandingPosition,
  styleKilometrePopup,
  updateWebAvatarMarker,
} from './utils';
import type { MapboxWebProps } from './types';

export default function MapboxWeb({
  boundBox,
  routeCoordinates,
  routeSegmentColors,
  anomalyCoordinates = EMPTY_MAPBOX_LINE_SEGMENTS,
  recordCoordinates = EMPTY_MAPBOX_LINE_COORDINATES,
  highlightRecordSegment = false,
  highlightGpsAnomalies = false,
  focusedGpsAnomalyIndex = 0,
  fitBoundsPadding = DISPLAY_ACTIVITY_MAP_CAMERA_PADDING,
  kilometresSplit,
  kilometreUnit = 'km',
  showPlaybackMarker = false,
  playbackCoordinate,
  playbackHeading = 0,
  playbackCameraUpdateRef,
  playbackProfile,
  mapControlsRef,
  mapStyleURL = 'mapbox://styles/mapbox/standard',
  cameraPitch = 0,
  cameraZoomLevel = 14.5,
  enable3DTerrain = false,
  followPlaybackCamera = false,
}: MapboxWebProps) {
  const { colors, dark } = useTheme();
  const { bottom: safeAreaBottomInset } = useSafeAreaInsets();
  const [mapboxStylesLoaded, setMapboxStylesLoaded] = useState(false);
  const mapRef = useRef<MapboxMap | null>(null);
  const brandingBottomInsetRef = useRef(safeAreaBottomInset);
  const mapNode = useRef<HTMLDivElement | null>(null);
  const playbackCoordinateRef = useRef(playbackCoordinate);
  const playbackHeadingRef = useRef(playbackHeading);
  const playbackProfileRef = useRef(playbackProfile);
  const playbackMarkerRef = useRef<MapboxMarker | null>(null);
  const playbackMarkerElementRef = useRef<HTMLDivElement | null>(null);
  const kilometrePopupRef = useRef<MapboxPopup | null>(null);
  const kilometreSplitFeatures = useMemo(() => getKilometreSplitFeatures(kilometresSplit), [kilometresSplit]);
  const routeBaseFeatures = useMemo(
    () => getRouteBaseFeatures(routeCoordinates, routeSegmentColors),
    [routeCoordinates, routeSegmentColors],
  );
  const routeFeatures = useMemo(() => getRouteFeatures(routeCoordinates), [routeCoordinates]);
  const routeSpeedGradient = useMemo(
    () => getRouteSpeedGradient(routeCoordinates, routeSegmentColors),
    [routeCoordinates, routeSegmentColors],
  );

  useEffect(() => {
    playbackCoordinateRef.current = playbackCoordinate;
    playbackHeadingRef.current = playbackHeading;
  }, [playbackCoordinate, playbackHeading]);

  useEffect(() => {
    playbackProfileRef.current = playbackProfile;
    updateWebAvatarMarker(playbackMarkerElementRef.current, playbackProfile);
  }, [playbackProfile]);

  useEffect(() => {
    let isMounted = true;
    void loadMapboxStyles().then(
      () => {
        if (isMounted) setMapboxStylesLoaded(true);
      },
      (error: unknown) => {
        console.error('Failed to load Mapbox styles', error);
      },
    );

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!mapboxStylesLoaded) return;
    const node = mapNode.current;
    if (typeof window === 'undefined' || node === null) return;
    const mapboxMap = new MapboxMap({
      container: node,
      style: mapStyleURL,
      accessToken: process.env.EXPO_PUBLIC_MAPBOX_TOKEN || '',
      attributionControl: false,
      logoPosition: 'bottom-left',
      config: {
        basemap: {
          lightPreset: dark ? 'night' : 'day',
        },
      },
      ...(followPlaybackCamera && playbackCoordinateRef.current
        ? {
            center: playbackCoordinateRef.current,
            zoom: cameraZoomLevel,
            bearing: playbackHeadingRef.current,
          }
        : { bounds: boundBox }),
      pitch: cameraPitch,
      boxZoom: true,
      fitBoundsOptions: {
        padding: {
          top: fitBoundsPadding.paddingTop,
          bottom: fitBoundsPadding.paddingBottom,
          left: fitBoundsPadding.paddingLeft,
          right: fitBoundsPadding.paddingRight,
        },
      },
    });
    const mapResizeObserver =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            mapboxMap.resize();
          });
    mapResizeObserver?.observe(node);
    mapRef.current = mapboxMap;
    brandingBottomInsetRef.current = safeAreaBottomInset;
    mapboxMap.addControl(new AttributionControl({ compact: true }), 'bottom-left');
    const mapControls = {
      zoomTo(zoomLevel: number, durationMs = 250) {
        mapboxMap.zoomTo(zoomLevel, { duration: durationMs });
      },
    };
    if (mapControlsRef) mapControlsRef.current = mapControls;
    let playbackCameraZoomLevel = cameraZoomLevel;
    const updatePlaybackCamera = (
      coordinate: [number, number],
      heading: number,
      zoomLevel?: number,
      animationDurationMs = 0,
    ) => {
      playbackMarkerRef.current?.setLngLat(coordinate);
      if (zoomLevel !== undefined) playbackCameraZoomLevel = zoomLevel;
      const cameraOptions = {
        center: coordinate,
        bearing: heading,
        pitch: cameraPitch,
        zoom: playbackCameraZoomLevel,
      };
      if (animationDurationMs > 0) {
        mapboxMap.easeTo({ ...cameraOptions, duration: animationDurationMs });
      } else {
        mapboxMap.jumpTo(cameraOptions);
      }
    };
    if (followPlaybackCamera && playbackCameraUpdateRef) {
      playbackCameraUpdateRef.current = updatePlaybackCamera;
    }
    mapboxMap.on('load', () => {
      updateMapboxBrandingPosition(mapboxMap, brandingBottomInsetRef.current);
      if (enable3DTerrain) {
        mapboxMap.addSource('activity-route-replay-terrain', {
          type: 'raster-dem',
          url: ACTIVITY_ROUTE_REPLAY_TERRAIN_SOURCE_URL,
          tileSize: 512,
          maxzoom: 14,
        });
        mapboxMap.setTerrain({
          source: 'activity-route-replay-terrain',
          exaggeration: ACTIVITY_ROUTE_REPLAY_TERRAIN_EXAGGERATION,
        });
      }

      if (routeBaseFeatures.length) {
        mapboxMap.addSource('route-base', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: routeBaseFeatures,
          },
        });
        mapboxMap.addLayer({
          id: 'route-base-line',
          type: 'line',
          source: 'route-base',
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': colors.primary,
            'line-width': 4,
          },
        });
      }

      mapboxMap.addSource('route', {
        type: 'geojson',
        lineMetrics: Boolean(routeSpeedGradient),
        data: {
          type: 'FeatureCollection',
          features: routeFeatures,
        },
      });
      mapboxMap.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': colors.primary,
          'line-emissive-strength': 1,
          'line-width': 5,
          ...(routeSpeedGradient ? { 'line-gradient': routeSpeedGradient } : {}),
        },
      });

      if (anomalyCoordinates.length) {
        mapboxMap.addSource('activity-gps-anomalies', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: anomalyCoordinates.map((coordinates, index) => ({
              type: 'Feature' as const,
              id: index,
              properties: {},
              geometry: { type: 'LineString' as const, coordinates },
            })),
          },
        });
        mapboxMap.addLayer({
          id: 'activity-gps-anomalies-line',
          type: 'line',
          source: 'activity-gps-anomalies',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_COLOR, 'line-width': 7, 'line-dasharray': [1.5, 1] },
        });
        if (highlightGpsAnomalies) {
          const selectedSegmentFilter: ['==', ['id'], number] = ['==', ['id'], focusedGpsAnomalyIndex];
          mapboxMap.addLayer({
            id: 'activity-focused-gps-anomaly-outline',
            type: 'line',
            source: 'activity-gps-anomalies',
            filter: selectedSegmentFilter,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': DISPLAY_ACTIVITY_MAP_HIGHLIGHT_OUTLINE_COLOR,
              'line-width': 13,
              'line-dasharray': [1.5, 1],
            },
          });
          mapboxMap.addLayer({
            id: 'activity-focused-gps-anomaly-line',
            type: 'line',
            source: 'activity-gps-anomalies',
            filter: selectedSegmentFilter,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': DISPLAY_ACTIVITY_MAP_GPS_ANOMALY_HIGHLIGHT_COLOR,
              'line-width': 9,
            },
          });
        }
      }

      if (recordCoordinates.length > 1) {
        mapboxMap.addSource('activity-record-segment', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: recordCoordinates },
          },
        });
        mapboxMap.addLayer({
          id: 'activity-record-segment-outline',
          type: 'line',
          source: 'activity-record-segment',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': DISPLAY_ACTIVITY_MAP_HIGHLIGHT_OUTLINE_COLOR,
            'line-width': highlightRecordSegment ? 13 : 7,
          },
        });
        mapboxMap.addLayer({
          id: 'activity-record-segment-line',
          type: 'line',
          source: 'activity-record-segment',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': DISPLAY_ACTIVITY_MAP_RECORD_SEGMENT_COLOR,
            'line-width': highlightRecordSegment ? 8 : 4,
          },
        });
      }

      if (kilometreSplitFeatures.length) {
        mapboxMap.addSource('kilometre-splits', {
          type: 'geojson',
          data: {
            type: 'FeatureCollection',
            features: kilometreSplitFeatures,
          },
        });
        mapboxMap.addLayer({
          id: 'kilometre-split-hit-area',
          type: 'circle',
          source: 'kilometre-splits',
          layout: {
            'circle-sort-key': ['get', 'sortKey'],
          },
          paint: {
            'circle-color': colors.primary,
            'circle-opacity': 0.01,
            'circle-radius': 14,
          },
        });
        mapboxMap.addLayer({
          id: 'kilometre-split-background',
          type: 'circle',
          source: 'kilometre-splits',
          layout: {
            'circle-sort-key': ['get', 'sortKey'],
          },
          paint: {
            'circle-color': colors.primary,
            'circle-emissive-strength': 1,
            'circle-radius': 5.5,
            'circle-stroke-color': colors.primary,
            'circle-stroke-width': 1,
          },
        });

        mapboxMap.on('click', 'kilometre-split-hit-area', (event) => {
          const feature = event.features?.find(({ properties }) => properties?.label !== undefined);
          const kilometreNumber = Number(feature?.properties?.label);
          if (!feature || !Number.isFinite(kilometreNumber)) return;

          kilometrePopupRef.current?.remove();
          const popup = new MapboxPopup({ closeButton: false, closeOnClick: false, maxWidth: 'none', offset: 8 })
            .setLngLat(event.lngLat)
            .setText(`${kilometreNumber} ${kilometreUnit}`)
            .addTo(mapboxMap);
          kilometrePopupRef.current = popup;
          styleKilometrePopup(popup, colors.surface, colors.onSurface, colors.outlineVariant);
        });

        mapboxMap.on('click', (event) => {
          const tappedKilometre = mapboxMap.queryRenderedFeatures(event.point, {
            layers: ['kilometre-split-hit-area'],
          });
          if (tappedKilometre.length) return;

          kilometrePopupRef.current?.remove();
          kilometrePopupRef.current = null;
        });
      }

      if (showPlaybackMarker) {
        const [longitude, latitude] = routeCoordinates[0] ?? [];
        const routeStartCoordinate: [number, number] | undefined =
          longitude === undefined || latitude === undefined ? undefined : [longitude, latitude];
        const initialCoordinate = playbackCoordinateRef.current ?? routeStartCoordinate;
        if (initialCoordinate) {
          const markerElement = document.createElement('div');
          markerElement.style.alignItems = 'center';
          markerElement.style.backgroundColor = colors.surface;
          markerElement.style.border = `2px solid ${colors.primary}`;
          markerElement.style.borderRadius = '50%';
          markerElement.style.boxShadow = '0 2px 4px rgba(0, 0, 0, 0.2)';
          markerElement.style.display = 'flex';
          markerElement.style.height = '44px';
          markerElement.style.justifyContent = 'center';
          markerElement.style.overflow = 'hidden';
          markerElement.style.width = '44px';
          markerElement.setAttribute('aria-label', 'Activity route position');
          markerElement.setAttribute('data-testid', 'activity-route-moving-marker');
          updateWebAvatarMarker(markerElement, playbackProfileRef.current);
          playbackMarkerElementRef.current = markerElement;
          playbackMarkerRef.current = new MapboxMarker({ element: markerElement, anchor: 'center' })
            .setLngLat(initialCoordinate)
            .addTo(mapboxMap);
        }
      }
    });

    return () => {
      mapResizeObserver?.disconnect();
      if (playbackCameraUpdateRef?.current === updatePlaybackCamera) {
        playbackCameraUpdateRef.current = null;
      }
      if (mapControlsRef?.current === mapControls) mapControlsRef.current = null;
      kilometrePopupRef.current?.remove();
      kilometrePopupRef.current = null;
      playbackMarkerRef.current?.remove();
      playbackMarkerRef.current = null;
      playbackMarkerElementRef.current = null;
      mapboxMap.remove();
      mapRef.current = null;
    };
  }, [
    mapboxStylesLoaded,
    boundBox,
    fitBoundsPadding,
    colors.onSurface,
    colors.outlineVariant,
    colors.primary,
    colors.surface,
    dark,
    mapStyleURL,
    cameraPitch,
    cameraZoomLevel,
    enable3DTerrain,
    followPlaybackCamera,
    kilometreSplitFeatures,
    kilometreUnit,
    mapControlsRef,
    anomalyCoordinates,
    playbackCameraUpdateRef,
    routeBaseFeatures,
    routeCoordinates,
    routeFeatures,
    routeSpeedGradient,
    recordCoordinates,
    focusedGpsAnomalyIndex,
    highlightRecordSegment,
    highlightGpsAnomalies,
    safeAreaBottomInset,
    showPlaybackMarker,
  ]);

  useEffect(() => {
    brandingBottomInsetRef.current = safeAreaBottomInset;
    const map = mapRef.current;
    if (map) updateMapboxBrandingPosition(map, safeAreaBottomInset);
  }, [safeAreaBottomInset]);

  useEffect(() => {
    if (!playbackCoordinate) return;
    if (showPlaybackMarker) playbackMarkerRef.current?.setLngLat(playbackCoordinate);
  }, [playbackCoordinate, showPlaybackMarker]);

  return <div ref={mapNode} style={{ flex: 1, width: '100%', minHeight: 0 }} />;
}
