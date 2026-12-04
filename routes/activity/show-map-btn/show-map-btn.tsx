import { SymbolView } from 'expo-symbols';
import { Platform, Pressable, StyleSheet } from 'react-native';
import { Icon } from 'react-native-paper';
import { setIsMapVisible } from '@R/slices/location/location';
import { useAppDispatch, useAppSelector, useAppShallowSelector } from '@R/typed-hooks';
import {
  ANDROID_ACTIVITY_HEADER_BACKGROUND_COLOR,
  ANDROID_ACTIVITY_HEADER_ICON_COLOR,
  ANDROID_ACTIVITY_HEADER_OUTLINE_COLOR,
  ACTIVITY_HEADER_BUTTON_SIZE,
  IOS_ACTIVITY_HEADER_ICON_COLOR,
  getActivityHeaderButtonStyle,
} from '@Routes/activity/const';
import { ACTIVITY_SHOW_MAP_TEST_ID } from './const';

export default function ShowMapBtn() {
  const dispatch = useAppDispatch();
  const { language } = useAppSelector(({ settings }) => settings);
  const { isMapVisible } = useAppShallowSelector(({ location }) => ({ isMapVisible: location.isMapVisible }));
  const accessibilityLabel =
    language === 'russian'
      ? isMapVisible
        ? 'Скрыть карту'
        : 'Показать карту'
      : isMapVisible
        ? 'Hide map'
        : 'Show map';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: isMapVisible }}
      android_ripple={{ color: ANDROID_ACTIVITY_HEADER_OUTLINE_COLOR, radius: ACTIVITY_HEADER_BUTTON_SIZE / 2 }}
      style={
        Platform.OS === 'ios'
          ? styles.iosButton
          : getActivityHeaderButtonStyle(
              ANDROID_ACTIVITY_HEADER_BACKGROUND_COLOR,
              ANDROID_ACTIVITY_HEADER_OUTLINE_COLOR,
            )
      }
      testID={ACTIVITY_SHOW_MAP_TEST_ID}
      onPress={() => dispatch(setIsMapVisible(!isMapVisible))}>
      {Platform.OS === 'ios' ? (
        <SymbolView name="map" size={24} tintColor={IOS_ACTIVITY_HEADER_ICON_COLOR} weight="medium" />
      ) : (
        <Icon source={isMapVisible ? 'map' : 'map-outline'} size={24} color={ANDROID_ACTIVITY_HEADER_ICON_COLOR} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  iosButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderColor: 'rgba(0,0,0,0.12)',
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
});
