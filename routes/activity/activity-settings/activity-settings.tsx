import { useCallback, useRef, useState } from 'react';
import { BottomSheetBackdrop, BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { MaterialDesignIcons as MaterialCommunityIcons } from '@react-native-vector-icons/material-design-icons/static';
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { Platform, StyleSheet, View } from 'react-native';
import { Divider, Text, TouchableRipple, useTheme } from 'react-native-paper';
import { setCustomMaxTrackingSpeedKmh } from '@R/slices/activity-settings/activity-settings';
import { useAppDispatch, useAppSelector } from '@R/typed-hooks';
import { getCustomMaxTrackingSpeedKmh } from '@U/location/activity-metrics';
import NavigationSettingsPanel from '../navigation-settings/navigation-settings-panel/navigation-settings-panel';
import { ACTIVITY_SETTINGS, ActivitySettingsTextInput } from './const';
import RemindersSettings from './reminders-settings/reminders-settings';
import VoiceSettings from './voice-settings/voice-settings';
import type { ActivitySettingsProps } from './types';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';

export default function ActivitySettings({
  settingsModalRef,
  locationInfoModalRef: providedLocationInfoModalRef,
}: ActivitySettingsProps) {
  const { colors } = useTheme();
  const { language } = useAppSelector(({ settings }) => settings);
  const { customMaxTrackingSpeedKmh } = useAppSelector(({ activitySettings }) => activitySettings);
  const customSpeedLimit = getCustomMaxTrackingSpeedKmh(customMaxTrackingSpeedKmh);
  const dispatch = useAppDispatch();
  const [speedLimitInput, setSpeedLimitInput] = useState(customSpeedLimit === null ? '' : String(customSpeedLimit));
  const [isSpeedLimitInputInvalid, setIsSpeedLimitInputInvalid] = useState(false);
  const settingsScrollViewRef = useRef<KeyboardAwareScrollViewRef>(null);
  const fallbackLocationInfoModalRef = useRef<BottomSheetModal>(null);
  const locationInfoModalRef = providedLocationInfoModalRef ?? fallbackLocationInfoModalRef;
  const labels = ACTIVITY_SETTINGS[language];

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => <BottomSheetBackdrop appearsOnIndex={0} disappearsOnIndex={-1} {...props} />,
    [],
  );

  const scrollToReminderFields = useCallback(() => {
    const scrollToEnd = () => settingsScrollViewRef.current?.scrollTo({ y: 10000, animated: true });

    requestAnimationFrame(() => {
      scrollToEnd();
      requestAnimationFrame(scrollToEnd);
    });
  }, []);

  return (
    <BottomSheetModal
      ref={settingsModalRef}
      index={0}
      snapPoints={Platform.OS === 'android' ? ['100%'] : ['90%']}
      enableDynamicSizing={false}
      backdropComponent={renderBackdrop}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      handleStyle={{ backgroundColor: colors.surface, borderTopLeftRadius: 18, borderTopRightRadius: 18 }}
      backgroundStyle={{ backgroundColor: colors.surface }}
      handleIndicatorStyle={{ backgroundColor: colors.primary }}>
      <KeyboardAwareScrollView
        ref={settingsScrollViewRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        mode="layout"
        bottomOffset={24}
        ScrollViewComponent={BottomSheetScrollView as never}>
        <Text variant="headlineSmall" style={{ color: colors.onSurface }}>
          {labels.title}
        </Text>

        <VoiceSettings />
        <Divider />
        <RemindersSettings scrollToReminderFields={scrollToReminderFields} />
        <Divider />
        <NavigationSettingsPanel />
        <Divider />
        <View style={styles.speedLimitSection}>
          <Text variant="titleSmall" style={{ color: colors.onSurface }}>
            {labels.customGpsSpeedLimit}
          </Text>
          <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
            {labels.customGpsSpeedLimitDescription}
          </Text>
          <View style={styles.speedLimitInputRow}>
            <ActivitySettingsTextInput
              accessibilityLabel={labels.customGpsSpeedLimit}
              testID="activity-custom-gps-speed-limit"
              value={speedLimitInput}
              placeholder={labels.systemGpsSpeedLimit}
              keyboardType="number-pad"
              maxLength={3}
              onChangeText={(value) => {
                setSpeedLimitInput(value);
                setIsSpeedLimitInputInvalid(
                  value.trim() !== '' && getCustomMaxTrackingSpeedKmh(Number(value)) === null,
                );
              }}
              onEndEditing={({ nativeEvent }) => {
                const value = nativeEvent.text.trim();
                if (!value) {
                  dispatch(setCustomMaxTrackingSpeedKmh(null));
                  setIsSpeedLimitInputInvalid(false);
                  return;
                }

                const speedLimit = Number(value);
                if (!/^\d+$/.test(value) || getCustomMaxTrackingSpeedKmh(speedLimit) === null) {
                  setIsSpeedLimitInputInvalid(true);
                  return;
                }

                dispatch(setCustomMaxTrackingSpeedKmh(speedLimit));
                setIsSpeedLimitInputInvalid(false);
              }}
              style={[styles.speedLimitInput, { color: colors.onSurface, borderColor: colors.outlineVariant }]}
            />
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              {labels.kilometersPerHour}
            </Text>
          </View>
          {isSpeedLimitInputInvalid ? (
            <Text variant="bodySmall" style={{ color: colors.error }}>
              {labels.customGpsSpeedLimitRange}
            </Text>
          ) : null}
        </View>
        <Divider />
        <TouchableRipple
          testID="activity-location-info-button"
          borderless
          onPress={() => locationInfoModalRef.current?.present()}
          style={styles.locationInfoRow}>
          <View style={styles.locationInfoRowContent}>
            <View style={styles.rowCopy}>
              <Text variant="titleSmall" style={{ color: colors.onSurface }}>
                {labels.locationTrackingInfoTitle}
              </Text>
              <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                {labels.locationTrackingInfoDescription}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={24} color={colors.onSurfaceVariant} />
          </View>
        </TouchableRipple>
      </KeyboardAwareScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12, padding: 20, paddingBottom: 36 },
  speedLimitSection: { gap: 6 },
  speedLimitInputRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  speedLimitInput: { borderWidth: 1, borderRadius: 8, minWidth: 128, paddingHorizontal: 12, paddingVertical: 8 },
  locationInfoRow: { borderRadius: 12, overflow: 'hidden' },
  locationInfoRowContent: { alignItems: 'center', flexDirection: 'row', gap: 8, paddingVertical: 8 },
  rowCopy: { flex: 1, gap: 2 },
});
