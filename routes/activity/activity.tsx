import { useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { View, StyleSheet, Platform } from 'react-native';
import { Stack } from 'expo-router';
import { useTheme } from 'react-native-paper';
import { STATUSES } from '@const/enums';
import { useAppShallowSelector, useAppSelector } from '@R/typed-hooks';
import ActivitySettingsButton from '@Routes/activity/activity-settings/activity-settings-button/activity-settings-button';
import { ACTIVITY_SETTINGS } from '@Routes/activity/activity-settings/const';
import CloseBtn from '@Routes/activity/close-btn/close-btn';
import ActivityErrorMsg from '@Routes/activity/error-msg/error-msg';
import IconChooseSport from '@Routes/activity/icon-choose-sport/icon-choose-sport';
import Map from '@Routes/activity/map/map';
import Metrics from '@Routes/activity/metrics/metrics';
import NavigationProvider from '@Routes/activity/navigation/navigation-provider/navigation-provider';
import PauseBtn from '@Routes/activity/pause-btn/pause-btn';
import StartBtn from '@Routes/activity/start-btn/start-btn';
import { IOS_HEADER_ITEM_WIDTH_PROPS } from '@S/header-toolbar-const';
import useActivityTrackingLifecycle from './use-activity-tracking-lifecycle';

export default function Activity() {
  const { colors } = useTheme();
  const { activityStatus } = useAppShallowSelector(({ location }) => ({
    activityStatus: location.activityStatus,
  }));
  const { language } = useAppSelector(({ settings }) => settings);
  const [isLocationReadyForRecording, setIsLocationReadyForRecording] = useState(false);
  const [isTrackingActionInProgress, setIsTrackingActionInProgress] = useState(false);
  const openActivitySettings = useRef<() => void>(() => {});
  const { isLocationLoading } = useActivityTrackingLifecycle(isLocationReadyForRecording);
  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          contentStyle: { backgroundColor: colors.surface },
          headerTransparent: true,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: 'transparent' },
          headerBackVisible: Platform.OS === 'ios' ? false : undefined,
          headerLeft: Platform.OS === 'ios' ? undefined : () => <CloseBtn />,
          headerUserInterfaceStyle: Platform.OS === 'ios' ? 'light' : undefined,
          headerRight: Platform.OS === 'ios' ? undefined : () => <ActivitySettingsButton />,
          unstable_headerLeftItems:
            Platform.OS === 'ios'
              ? () => [{ type: 'custom', element: <CloseBtn />, hidesSharedBackground: true }]
              : undefined,
        }}>
        {Platform.OS === 'ios' ? (
          <Stack.Toolbar placement="right">
            <Stack.Toolbar.Button
              {...IOS_HEADER_ITEM_WIDTH_PROPS}
              icon="gearshape"
              accessibilityLabel={ACTIVITY_SETTINGS[language].open}
              onPress={() => openActivitySettings.current()}
            />
          </Stack.Toolbar>
        ) : null}
      </Stack.Screen>
      {Platform.OS === 'ios' ? <ActivitySettingsButton openRef={openActivitySettings} showTrigger={false} /> : null}
      <NavigationProvider isLocationReady={isLocationReadyForRecording}>
        <SafeAreaView style={[styles.layout, { backgroundColor: colors.surface }]} edges={['bottom', 'left', 'right']}>
          <Map
            onLocationReadinessChange={setIsLocationReadyForRecording}
            allowSheetExpansion={activityStatus !== STATUSES.initial}>
            {(isSheetExpanded) => ({
              content: (
                <>
                  {activityStatus !== STATUSES.initial ? <ActivityErrorMsg /> : null}
                  {activityStatus === STATUSES.initial ? null : <Metrics isExpanded={isSheetExpanded} />}
                </>
              ),
              footer: (
                <View style={styles.recordingActions}>
                  {activityStatus === STATUSES.paused ? <PauseBtn /> : null}
                  {activityStatus === STATUSES.initial ? (
                    <IconChooseSport
                      disabled={!isLocationReadyForRecording || isLocationLoading || isTrackingActionInProgress}
                    />
                  ) : null}
                  <View style={styles.startButtonSlot}>
                    <StartBtn
                      isCompact={activityStatus === STATUSES.paused || activityStatus === STATUSES.initial}
                      isReadyToRecordLocation={isLocationReadyForRecording}
                      isGettingLocation={isLocationLoading}
                      onTrackingActionInProgressChange={setIsTrackingActionInProgress}
                    />
                  </View>
                </View>
              ),
            })}
          </Map>
        </SafeAreaView>
      </NavigationProvider>
    </>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1 },
  recordingActions: { alignItems: 'center', flexDirection: 'row', gap: 8, height: 56, width: '100%' },
  startButtonSlot: { flex: 1, minWidth: 0 },
});
