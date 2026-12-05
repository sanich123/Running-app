import { Camera, MapView, MarkerView } from '@rnmapbox/maps';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, useTheme } from 'react-native-paper';
import { ACTIVITY_ROUTE_REPLAY_MAP_STYLES } from '@S/activity-route-replay/const';
import type { GroupEventMapPreviewProps } from './types';

export default function GroupEventMapPreview({ coordinate, locationName, onPress }: GroupEventMapPreviewProps) {
  const { colors } = useTheme();

  return (
    <View testID="group-event-map-preview" style={styles.preview}>
      <MapView
        testID="group-event-map-preview-map"
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        styleURL={ACTIVITY_ROUTE_REPLAY_MAP_STYLES.map}
        scaleBarEnabled={false}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}>
        <Camera defaultSettings={{ centerCoordinate: coordinate, zoomLevel: 14 }} />
        <MarkerView
          testID="group-event-map-preview-marker"
          coordinate={coordinate}
          anchor={{ x: 0.5, y: 1 }}
          allowOverlap>
          <Icon source="map-marker" size={32} color={colors.primary} />
        </MarkerView>
      </MapView>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={locationName}
        testID="group-event-map-preview-open"
        onPress={onPress}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { borderRadius: 14, height: 128, overflow: 'hidden', position: 'relative' },
});
