import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Icon, Menu, Text, TouchableRipple, useTheme } from 'react-native-paper';
import { getIconNameByTypeOfSport } from '@U/icon-utils';
import { GROUP_SPORTS } from '../../../const';
import type { GroupsSportFilterProps } from './types';

export default function GroupsSportFilter({ allActivities, sport, sportLabels, onChange }: GroupsSportFilterProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const [isVisible, setIsVisible] = useState(false);

  return (
    <Menu
      visible={isVisible}
      onDismiss={() => setIsVisible(false)}
      elevation={3}
      contentStyle={[styles.menu, { backgroundColor: colors.surface, width: Math.min(Math.max(width - 32, 220), 360) }]}
      anchor={
        <View style={styles.filterClip}>
          <TouchableRipple
            accessibilityLabel={sport ? sportLabels[sport] : allActivities}
            accessibilityRole="button"
            borderless={false}
            onPress={() => setIsVisible(true)}
            rippleColor={colors.primaryContainer}
            style={[styles.filter, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}
            testID="groups-sport-filter">
            <View style={styles.filterContent}>
              <Text variant="labelLarge" numberOfLines={1} style={{ color: colors.primary }}>
                {sport ? sportLabels[sport] : allActivities}
              </Text>
              <Icon source="chevron-down" size={18} color={colors.onSurfaceVariant} />
            </View>
          </TouchableRipple>
        </View>
      }>
      <Menu.Item
        title={allActivities}
        accessibilityState={{ selected: sport === null }}
        contentStyle={styles.optionContent}
        style={[styles.option, sport === null && { backgroundColor: colors.surfaceVariant }]}
        titleStyle={sport === null ? { color: colors.onSurface, fontWeight: '600' } : undefined}
        testID="groups-sport-filter-all"
        onPress={() => {
          onChange(null);
          setIsVisible(false);
        }}
      />
      {GROUP_SPORTS.map((activitySport) => {
        const isSelected = sport === activitySport;
        return (
          <Menu.Item
            key={activitySport}
            title={sportLabels[activitySport]}
            leadingIcon={getIconNameByTypeOfSport(activitySport)}
            accessibilityState={{ selected: isSelected }}
            contentStyle={styles.optionContent}
            style={[styles.option, isSelected && { backgroundColor: colors.surfaceVariant }]}
            titleStyle={isSelected ? { color: colors.onSurface, fontWeight: '600' } : undefined}
            testID={`groups-sport-filter-${activitySport}`}
            onPress={() => {
              onChange(activitySport);
              setIsVisible(false);
            }}
          />
        );
      })}
    </Menu>
  );
}

const styles = StyleSheet.create({
  filterClip: { alignSelf: 'flex-start', borderRadius: 24, overflow: 'hidden' },
  filter: { borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
  optionContent: { flex: 1 },
  option: { borderRadius: 12, maxWidth: '100%', overflow: 'hidden', width: '100%' },
  filterContent: {
    alignItems: 'center',
    borderRadius: 24,
    flexDirection: 'row',
    gap: 4,
    minHeight: 48,
    paddingHorizontal: 16,
  },
  menu: { borderRadius: 16, minWidth: 176, paddingVertical: 4 },
});
