import { useEffect, useRef, useState } from 'react';
import { Camera, MapView, MarkerView } from '@rnmapbox/maps';
import * as Location from 'expo-location';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Icon, Text, TextInput, useTheme } from 'react-native-paper';
import {
  ACTIVITY_HEADER_BUTTON_SIZE,
  ANDROID_ACTIVITY_HEADER_BACKGROUND_COLOR,
  ANDROID_ACTIVITY_HEADER_ICON_COLOR,
  ANDROID_ACTIVITY_HEADER_OUTLINE_COLOR,
  getActivityHeaderButtonStyle,
  IOS_ACTIVITY_HEADER_BUTTON_STYLE,
  IOS_ACTIVITY_HEADER_ICON_COLOR,
  isActivityHeaderButtonTap,
} from '@Routes/activity/const';
import { ACTIVITY_ROUTE_REPLAY_MAP_STYLES } from '@S/activity-route-replay/const';
import { errorToast } from '@S/error-toast/error-toast';
import MapControlStack from '@S/map-control-stack/map-control-stack';
import { areAddressPartsEquivalent, formatCoordinates } from '../utils';
import type { Coordinate, GroupEventLocationPickerProps } from '../types';

export default function GroupEventLocationPickerContent({
  initialCoordinate,
  copy,
  onDismiss,
  onConfirm,
}: Omit<GroupEventLocationPickerProps, 'visible'>) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const cameraRef = useRef<Camera>(null);
  const [coordinate, setCoordinate] = useState<Coordinate | null>(null);
  const [locationName, setLocationName] = useState<string | null>(null);
  const [isResolvingName, setIsResolvingName] = useState(false);
  const [isSatellite, setIsSatellite] = useState(false);
  const requestId = useRef(0);

  useEffect(
    () => () => {
      requestId.current += 1;
    },
    [],
  );

  const selectCoordinate = async (selectedCoordinate: Coordinate) => {
    const [rawLongitude, rawLatitude] = selectedCoordinate;
    const longitude = Number(rawLongitude);
    const latitude = Number(rawLatitude);
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return;
    const normalizedCoordinate: Coordinate = [longitude, latitude];
    const currentRequestId = ++requestId.current;
    setCoordinate(normalizedCoordinate);
    setLocationName(null);
    setIsResolvingName(true);
    try {
      if (Platform.OS === 'android') {
        const currentPermission = await Location.getForegroundPermissionsAsync();
        const permission = currentPermission.granted
          ? currentPermission
          : await Location.requestForegroundPermissionsAsync();
        if (!permission.granted) {
          if (requestId.current === currentRequestId) {
            setLocationName(formatCoordinates(normalizedCoordinate));
            errorToast(copy.eventMapPermissionDenied);
          }
          return;
        }
      }
      const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
      const street = [place?.streetNumber, place?.street].filter(Boolean).join(' ');
      const placeName = place?.name?.trim();
      const streetAddress = street.trim();
      const placeNameMatchesStreet = placeName && streetAddress && areAddressPartsEquivalent(placeName, streetAddress);
      const addressParts = [
        ...(placeName && !placeNameMatchesStreet ? [placeName] : []),
        streetAddress,
        place?.city,
        place?.region,
      ]
        .map((part) => part?.trim())
        .filter((part): part is string => Boolean(part));
      const resolvedName = addressParts
        .filter(
          (part, index) => !addressParts.slice(0, index).some((previous) => areAddressPartsEquivalent(previous, part)),
        )
        .join(', ');
      if (requestId.current === currentRequestId) {
        setLocationName(resolvedName || formatCoordinates(normalizedCoordinate));
        if (!resolvedName) errorToast(copy.eventMapAddressUnavailable);
      }
    } catch {
      if (requestId.current === currentRequestId) {
        setLocationName(formatCoordinates(normalizedCoordinate));
        errorToast(copy.eventMapAddressUnavailable);
      }
    } finally {
      if (requestId.current === currentRequestId) setIsResolvingName(false);
    }
  };

  const zoomMapBy = async (direction: 1 | -1) => {
    try {
      const currentZoom = await mapRef.current?.getZoom();
      if (typeof currentZoom === 'number') {
        cameraRef.current?.zoomTo(Math.min(20, Math.max(0, currentZoom + direction)), 250);
      }
    } catch {
      // The map may not be ready to report its zoom level yet.
    }
  };

  return (
    <KeyboardAvoidingView
      testID="group-event-location-picker-screen"
      style={[styles.page, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}>
      <View style={styles.page}>
        <MapView
          ref={mapRef}
          key={initialCoordinate.join(',')}
          testID="group-event-location-map"
          style={StyleSheet.absoluteFill}
          surfaceView={false}
          scaleBarEnabled={false}
          styleURL={isSatellite ? ACTIVITY_ROUTE_REPLAY_MAP_STYLES.satellite : ACTIVITY_ROUTE_REPLAY_MAP_STYLES.map}
          logoPosition={{ bottom: 12, left: 12 }}
          attributionPosition={{ bottom: 12, right: 12 }}
          onPress={(feature) => {
            const [longitude, latitude] = feature.geometry.coordinates;
            void selectCoordinate([Number(longitude), Number(latitude)]);
          }}>
          <Camera
            ref={cameraRef}
            defaultSettings={{ centerCoordinate: initialCoordinate, zoomLevel: 13 }}
            followUserLocation={false}
          />
          {coordinate ? (
            <MarkerView coordinate={coordinate} anchor={{ x: 0.5, y: 1 }} allowOverlap>
              <View style={styles.marker}>
                {isResolvingName ? (
                  <ActivityIndicator size="small" />
                ) : (
                  <Text
                    numberOfLines={1}
                    style={[styles.markerLabel, { backgroundColor: colors.surface, color: colors.onSurface }]}>
                    {locationName}
                  </Text>
                )}
                <Icon source="map-marker" size={38} color={colors.primary} />
              </View>
            </MarkerView>
          ) : null}
        </MapView>
        <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          <View style={[styles.header, { top: insets.top + 10 }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copy.eventMapCancel}
              onPress={(event) => {
                if (Platform.OS === 'ios' || isActivityHeaderButtonTap(event)) onDismiss();
              }}
              android_ripple={{ color: ANDROID_ACTIVITY_HEADER_OUTLINE_COLOR, radius: ACTIVITY_HEADER_BUTTON_SIZE / 2 }}
              style={
                Platform.OS === 'ios'
                  ? IOS_ACTIVITY_HEADER_BUTTON_STYLE
                  : getActivityHeaderButtonStyle(
                      ANDROID_ACTIVITY_HEADER_BACKGROUND_COLOR,
                      ANDROID_ACTIVITY_HEADER_OUTLINE_COLOR,
                    )
              }
              testID="group-event-map-close">
              {Platform.OS === 'ios' ? (
                <SymbolView name="xmark" size={24} tintColor={IOS_ACTIVITY_HEADER_ICON_COLOR} weight="regular" />
              ) : (
                <Icon source="close" size={22} color={ANDROID_ACTIVITY_HEADER_ICON_COLOR} />
              )}
            </Pressable>
          </View>
          <MapControlStack
            testID="group-event-map-controls"
            actions={[
              {
                accessibilityLabel: isSatellite ? copy.eventMapStyleStreet : copy.eventMapStyleSatellite,
                androidIcon: 'layers-outline',
                iosSymbol: 'square.3.layers.3d',
                onPress: () => setIsSatellite((current) => !current),
                selected: isSatellite,
                testID: 'group-event-map-style',
              },
              {
                accessibilityLabel: copy.eventMapZoomIn,
                androidIcon: 'plus',
                iosSymbol: 'plus',
                onPress: () => void zoomMapBy(1),
                testID: 'group-event-map-zoom-in',
              },
              {
                accessibilityLabel: copy.eventMapZoomOut,
                androidIcon: 'minus',
                iosSymbol: 'minus',
                onPress: () => void zoomMapBy(-1),
                testID: 'group-event-map-zoom-out',
              },
            ]}
          />
          <View
            style={[styles.footer, { backgroundColor: colors.surface, paddingBottom: Math.max(insets.bottom, 12) }]}>
            {isResolvingName ? <Text variant="bodySmall">{copy.eventMapResolving}</Text> : null}
            <TextInput
              testID="group-event-location-address"
              label={copy.eventLocation}
              placeholder={copy.eventMapHint}
              value={locationName ?? ''}
              onChangeText={setLocationName}
              mode="outlined"
              disabled={!coordinate || isResolvingName}
              right={<TextInput.Icon icon="map-marker-outline" />}
            />
            <Button
              mode="contained"
              testID="group-event-location-confirm"
              disabled={!coordinate || !locationName?.trim() || isResolvingName}
              onPress={() => coordinate && locationName?.trim() && onConfirm(coordinate, locationName.trim())}>
              {copy.eventMapConfirm}
            </Button>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: { left: 12, position: 'absolute' },
  marker: { alignItems: 'center', gap: 1 },
  markerLabel: {
    borderRadius: 8,
    elevation: 3,
    maxWidth: 220,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  footer: { bottom: 0, gap: 12, left: 0, paddingHorizontal: 16, paddingTop: 16, position: 'absolute', right: 0 },
});
