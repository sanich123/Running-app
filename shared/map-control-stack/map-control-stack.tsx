import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, View } from 'react-native';
import { LANGUAGES } from '@const/enums';
import { useAppSelector } from '@R/typed-hooks';
import MapControlButton from '@S/map-control-button/map-control-button';
import { getMapControlStackTopOffset, MAP_CONTROL_STACK_RIGHT_INSET } from './const';
import type { MapControlStackProps } from './types';

export default function MapControlStack({ actions, children, testID = 'map-control-stack' }: MapControlStackProps) {
  const { top } = useSafeAreaInsets();
  const { language } = useAppSelector(({ settings }) => settings);
  const [isExpanded, setIsExpanded] = useState(true);
  const labels =
    language === LANGUAGES.russian
      ? { expand: 'Показать кнопки карты', collapse: 'Свернуть кнопки карты' }
      : { expand: 'Show map controls', collapse: 'Collapse map controls' };

  return (
    <View pointerEvents="box-none" style={[styles.stack, { top: getMapControlStackTopOffset(top) }]} testID={testID}>
      {isExpanded ? (
        <>
          {actions.map((action) => (
            <MapControlButton key={action.testID} androidAppearance="light" {...action} />
          ))}
          {children}
        </>
      ) : null}
      <MapControlButton
        accessibilityLabel={isExpanded ? labels.collapse : labels.expand}
        androidIcon={isExpanded ? 'chevron-up' : 'chevron-down'}
        iosSymbol={isExpanded ? 'chevron.up' : 'chevron.down'}
        onPress={() => setIsExpanded((current) => !current)}
        selected={isExpanded}
        testID={`${testID}-${isExpanded ? 'collapse' : 'expand'}`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    alignItems: 'center',
    gap: 8,
    position: 'absolute',
    right: MAP_CONTROL_STACK_RIGHT_INSET,
    zIndex: 10,
  },
});
