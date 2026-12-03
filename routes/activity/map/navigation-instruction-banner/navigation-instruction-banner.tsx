import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useAppSelector } from '@R/typed-hooks';
import {
  formatNavigationDistance,
  getNavigationManeuverGlyph,
  NAVIGATION_GUIDANCE_COPY,
} from '@Routes/activity/navigation/guidance-const';
import { useActivityNavigationContext } from '../../navigation-context';

export default function NavigationInstructionBanner() {
  const { colors } = useTheme();
  const { language } = useAppSelector(({ settings }) => settings);
  const navigation = useActivityNavigationContext();
  const nextManeuver = navigation?.nextNavigationManeuver;
  const distanceMeters = navigation?.nextNavigationManeuverDistanceMeters;

  if (!navigation?.isNavigationActive || !nextManeuver) return null;

  return (
    <View
      accessibilityLabel={`${NAVIGATION_GUIDANCE_COPY[language].next}: ${nextManeuver.instruction}`}
      pointerEvents="none"
      style={[styles.banner, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}
      testID="navigation-instruction-banner">
      <View style={[styles.direction, { backgroundColor: colors.primaryContainer }]}>
        <Text variant="headlineSmall" style={{ color: colors.onPrimaryContainer, fontWeight: '700' }}>
          {getNavigationManeuverGlyph(nextManeuver.direction)}
        </Text>
      </View>
      <View style={styles.instruction}>
        <Text variant="labelMedium" style={{ color: colors.primary, fontWeight: '700' }}>
          {NAVIGATION_GUIDANCE_COPY[language].next}
          {typeof distanceMeters === 'number' ? ` · ${formatNavigationDistance(distanceMeters, language)}` : ''}
        </Text>
        <Text numberOfLines={2} variant="titleSmall" style={{ color: colors.onSurface }}>
          {nextManeuver.instruction}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 5,
    flexDirection: 'row',
    gap: 12,
    left: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    position: 'absolute',
    right: 12,
    shadowColor: '#000',
    shadowOffset: { height: 3, width: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    top: 12,
    zIndex: 2,
  },
  direction: {
    alignItems: 'center',
    borderRadius: 12,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  instruction: { flex: 1, gap: 2 },
});
