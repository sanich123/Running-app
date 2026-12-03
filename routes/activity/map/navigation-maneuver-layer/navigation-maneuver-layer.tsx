import { MarkerView } from '@rnmapbox/maps';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { LANGUAGES } from '@const/enums';
import { useAppSelector } from '@R/typed-hooks';
import { getNavigationManeuverGlyph } from '@Routes/activity/navigation/guidance-const';
import { useActivityNavigationContext } from '../../navigation-context';

export default function NavigationManeuverLayer() {
  const { colors } = useTheme();
  const { language } = useAppSelector(({ settings }) => settings);
  const navigation = useActivityNavigationContext();
  const progressMeters = navigation?.navigationProgressMeters ?? null;
  const visibleManeuvers = (navigation?.navigationManeuvers ?? [])
    .filter(({ direction, distanceAlongRouteMeters }) => {
      if (direction === 'straight') return false;
      return progressMeters === null || distanceAlongRouteMeters >= progressMeters - 20;
    })
    .slice(0, 40);

  if (!navigation?.isNavigationRouteVisible || !visibleManeuvers.length) return null;

  return visibleManeuvers.map(({ coordinate, direction, id }) => (
    <MarkerView key={id} coordinate={coordinate} anchor={{ x: 0.5, y: 0.5 }} allowOverlap>
      <View
        accessibilityLabel={language === LANGUAGES.russian ? 'Поворот на маршруте' : 'Route turn'}
        pointerEvents="none"
        style={[styles.marker, { backgroundColor: colors.surface, borderColor: colors.primary }]}
        testID={`navigation-maneuver-${id}`}>
        <Text variant="labelLarge" style={{ color: colors.primary, fontWeight: '700' }}>
          {getNavigationManeuverGlyph(direction)}
        </Text>
      </View>
    </MarkerView>
  ));
}

const styles = StyleSheet.create({
  marker: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 2,
    elevation: 3,
    height: 30,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    width: 30,
  },
});
