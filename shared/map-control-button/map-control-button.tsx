import { SymbolView } from 'expo-symbols';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Icon, useTheme } from 'react-native-paper';
import {
  MAP_CONTROL_BUTTON_SIZE,
  MAP_CONTROL_BUTTON_ICON_SIZE,
  getMapControlButtonStyle,
  ANDROID_MAP_CONTROL_BACKGROUND_COLOR,
  ANDROID_MAP_CONTROL_ICON_COLOR,
  ANDROID_MAP_CONTROL_OUTLINE_COLOR,
  ANDROID_MAP_CONTROL_RIPPLE_COLOR,
  IOS_MAP_CONTROL_BACKGROUND_COLOR,
  IOS_MAP_CONTROL_ICON_COLOR,
  IOS_MAP_CONTROL_OUTLINE_COLOR,
} from './const';
import type { MapControlButtonProps } from './types';

export default function MapControlButton({
  accessibilityLabel,
  androidIcon,
  iosSymbol,
  androidOverlayIcon,
  iosOverlaySymbol,
  onPress,
  testID,
  disabled = false,
  iconColor,
  loading = false,
  loadingTestID,
  selected = false,
  androidAppearance = 'theme',
  buttonSize: buttonSizeProp,
  iconSize: iconSizeProp,
}: MapControlButtonProps) {
  const { colors } = useTheme();
  const buttonSize = buttonSizeProp ?? MAP_CONTROL_BUTTON_SIZE;
  const iconSize = iconSizeProp ?? MAP_CONTROL_BUTTON_ICON_SIZE;
  const isIOS = Platform.OS === 'ios';
  const useLightAndroidAppearance = !isIOS && androidAppearance === 'light';
  const resolvedIconColor = isIOS
    ? IOS_MAP_CONTROL_ICON_COLOR
    : useLightAndroidAppearance
      ? ANDROID_MAP_CONTROL_ICON_COLOR
      : (iconColor ?? colors.onSurface);
  const buttonBackgroundColor = isIOS
    ? IOS_MAP_CONTROL_BACKGROUND_COLOR
    : useLightAndroidAppearance
      ? ANDROID_MAP_CONTROL_BACKGROUND_COLOR
      : colors.surface;
  const buttonOutlineColor = isIOS
    ? IOS_MAP_CONTROL_OUTLINE_COLOR
    : useLightAndroidAppearance
      ? ANDROID_MAP_CONTROL_OUTLINE_COLOR
      : colors.outlineVariant;
  const isUnavailable = disabled || loading;
  const hasOverlayIcon = Boolean(androidOverlayIcon || iosOverlaySymbol);
  const buttonStyle = [
    getMapControlButtonStyle(buttonSize, buttonBackgroundColor, buttonOutlineColor),
    {
      borderColor: selected
        ? isIOS
          ? IOS_MAP_CONTROL_ICON_COLOR
          : useLightAndroidAppearance
            ? ANDROID_MAP_CONTROL_OUTLINE_COLOR
            : colors.primary
        : buttonOutlineColor,
      borderWidth: selected ? 1.5 : StyleSheet.hairlineWidth,
      opacity: isUnavailable ? 0.45 : 1,
    },
  ];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: isUnavailable, selected }}
      android_ripple={
        Platform.OS === 'android'
          ? {
              color: useLightAndroidAppearance ? ANDROID_MAP_CONTROL_RIPPLE_COLOR : colors.onSurface,
              radius: buttonSize / 2,
            }
          : undefined
      }
      disabled={isUnavailable}
      onPress={onPress}
      style={buttonStyle}
      testID={testID}>
      {loading ? (
        <ActivityIndicator size="small" color={resolvedIconColor} testID={loadingTestID} />
      ) : hasOverlayIcon ? (
        <View style={[styles.compositeIcon, { height: iconSize + 8, width: iconSize + 8 }]}>
          {Platform.OS === 'ios' ? (
            <SymbolView name={iosSymbol} size={iconSize} tintColor={resolvedIconColor} weight="medium" />
          ) : (
            <Icon source={androidIcon} size={iconSize} color={resolvedIconColor} />
          )}
          <View style={[styles.iconBadge, { backgroundColor: buttonBackgroundColor, borderColor: buttonOutlineColor }]}>
            {Platform.OS === 'ios' ? (
              <SymbolView
                name={iosOverlaySymbol ?? 'arrow.down'}
                size={10}
                tintColor={resolvedIconColor}
                weight="semibold"
              />
            ) : (
              <Icon source={androidOverlayIcon ?? 'download'} size={11} color={resolvedIconColor} />
            )}
          </View>
        </View>
      ) : Platform.OS === 'ios' ? (
        <SymbolView name={iosSymbol} size={iconSize} tintColor={resolvedIconColor} weight="medium" />
      ) : (
        <Icon source={androidIcon} size={iconSize} color={resolvedIconColor} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  compositeIcon: { alignItems: 'center', justifyContent: 'center' },
  iconBadge: {
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    bottom: -2,
    height: 15,
    justifyContent: 'center',
    position: 'absolute',
    right: -3,
    width: 15,
  },
});
