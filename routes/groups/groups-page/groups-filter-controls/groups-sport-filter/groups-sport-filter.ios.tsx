import { Host } from '@expo/ui';
import { Button, HStack, Image, Menu, Text } from '@expo/ui/swift-ui';
import { accessibilityLabel, foregroundStyle } from '@expo/ui/swift-ui/modifiers';
import { useTheme } from 'react-native-paper';
import { GROUP_SPORTS } from '../../../const';
import { GROUP_SPORT_SYMBOLS } from './const';
import type { GroupsSportFilterProps } from './types';

export default function GroupsSportFilter({ allActivities, sport, sportLabels, onChange }: GroupsSportFilterProps) {
  const { colors } = useTheme();
  const selectedLabel = sport ? sportLabels[sport] : allActivities;

  return (
    <Host matchContents seedColor={colors.primary}>
      <Menu
        label={
          <HStack
            spacing={4}
            modifiers={[accessibilityLabel(`${allActivities}: ${selectedLabel}`), foregroundStyle(colors.primary)]}>
            <Text>{selectedLabel}</Text>
            <Image systemName="chevron.down" size={14} color={colors.primary} />
          </HStack>
        }
        testID="groups-sport-filter">
        <Button
          label={allActivities}
          systemImage={sport === null ? 'checkmark' : undefined}
          testID="groups-sport-filter-all"
          onPress={() => onChange(null)}
        />
        {GROUP_SPORTS.map((activitySport) => (
          <Button
            key={activitySport}
            label={sportLabels[activitySport]}
            systemImage={sport === activitySport ? 'checkmark' : GROUP_SPORT_SYMBOLS[activitySport]}
            testID={`groups-sport-filter-${activitySport}`}
            onPress={() => onChange(activitySport)}
          />
        ))}
      </Menu>
    </Host>
  );
}
