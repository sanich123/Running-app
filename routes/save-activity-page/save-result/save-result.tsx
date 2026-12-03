import { useState } from 'react';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform, View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { Button, IconButton, Text, useTheme } from 'react-native-paper';
import { MAX_MOBILE_WIDTH } from '@const/const';
import { useGetLocationsByActivityIdQuery } from '@R/services/activity/activity';
import { useAppSelector } from '@R/typed-hooks';
import SaveBtn from '@Routes/activity/save-btn/save-btn';
import Checkbox from '@Routes/save-activity-page/checkbox/checkbox';
import DatePickerWeb from '@Routes/save-activity-page/date-picker-web/date-picker-web';
import { errorToast } from '@S/error-toast/error-toast';
import { getLocationJournalProgress, removeLocationJournal } from '@U/location/location-journal';
import { getHoursMinutesSecondsFromMilliseconds } from '@U/time-formatter';
import CameraLauncher from '../camera/camera-launcher/camera-launcher';
import { MANUAL_ACTIVITY_ROUTE_IMPORT } from '../const';
import DateTimePicker from '../date-picker/date-time-picker/date-time-picker';
import DeclineBtn from '../decline-btn/decline-btn';
import EmotionBtns from '../emotion-btns/emotion-btns';
import EquipmentSelector from '../equipment-selector/equipment-selector';
import { pickManualActivityRoute, UNSUPPORTED_ACTIVITY_ROUTE_FORMAT } from '../import-route';
import InputsDistanceTime from '../inputs-distance-time/inputs-distance-time';
import { useManualActivityParams, useSetManualActivityParams } from '../manual-activity-params';
import MapVisibility from '../map-visibility/map-visibility';
import MediaSection from '../media-section/media-section';
import SportsBtns from '../sports-btns/sports-btns';
import TextInputs from '../text-inputs/text-inputs';
import { MAX_ACTIVITY_MEDIA } from '../upload-photos-btn/ const';
import type { ActivityPhoto } from '@R/slices/activity/types';

export default function SaveResult() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { activityId, hasMapPhoto, importedRouteJournalId, isCameraVisible, isManualAdding, isEditingActivity, mode } =
    useManualActivityParams();
  const { finishedActivity, isSavingDisabled, media } = useAppSelector(({ activity }) => activity);
  const { language } = useAppSelector(({ settings }) => settings);
  const { data: editedActivityLocations } = useGetLocationsByActivityIdQuery(
    { activityId: activityId ?? '' },
    { skip: !isEditingActivity || !activityId },
  );
  const [images, setImages] = useState<ActivityPhoto[]>(media);
  const [isImportingRoute, setIsImportingRoute] = useState(false);
  const { setImportedActivityRoute, setImportedRouteJournalId } = useSetManualActivityParams();
  const routeImportCopy = MANUAL_ACTIVITY_ROUTE_IMPORT[language];
  const shouldShowActivityDetails = isManualAdding || isEditingActivity;
  const hasTrackedLocations =
    mode === 'tracked' &&
    Boolean(finishedActivity.routeJournalId && getLocationJournalProgress(finishedActivity.routeJournalId)?.pointCount);
  const hasEditedLocations = isEditingActivity && Boolean(editedActivityLocations?.locations?.length);
  const importedRouteProgress = importedRouteJournalId ? getLocationJournalProgress(importedRouteJournalId) : null;
  const hasImportedLocations = Boolean(importedRouteProgress?.pointCount);
  const hasEditedMapPhoto = isEditingActivity && hasMapPhoto;
  const maximumDate = isManualAdding ? new Date() : undefined;

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => <SaveBtn />,
          headerShown: !isCameraVisible,
          title: '',
        }}
      />
      <View style={styles.page}>
        <KeyboardAwareScrollView
          style={[styles.container, { backgroundColor: colors.background }]}
          contentContainerStyle={[styles.content, Platform.OS === 'web' && styles.webContent]}
          keyboardShouldPersistTaps="handled"
          bottomOffset={24}>
          <View style={{ paddingBottom: insets.bottom + 24 }}>
            <TextInputs />
            <SportsBtns />
            <EquipmentSelector />
            <Checkbox />
            <EmotionBtns />
            {hasTrackedLocations || hasImportedLocations || hasEditedLocations || hasEditedMapPhoto ? (
              <MapVisibility />
            ) : null}
            <MediaSection
              images={images}
              isEditingActivity={isEditingActivity}
              activityId={activityId}
              setImages={setImages}
            />
            {shouldShowActivityDetails && (
              <>
                {isManualAdding && (
                  <View style={styles.routeImport}>
                    <Button
                      testID="manual-activity-import-route"
                      mode="outlined"
                      icon="map-marker-path"
                      loading={isImportingRoute}
                      disabled={isImportingRoute || isSavingDisabled}
                      onPress={async () => {
                        setIsImportingRoute(true);
                        try {
                          const importedRoute = await pickManualActivityRoute();
                          if (!importedRoute) return;

                          if (importedRouteJournalId) removeLocationJournal(importedRouteJournalId);
                          const importedDuration =
                            importedRoute.durationMilliseconds === undefined
                              ? undefined
                              : getHoursMinutesSecondsFromMilliseconds(
                                  Math.min(importedRoute.durationMilliseconds, 48 * 60 * 60 * 1000),
                                );
                          setImportedActivityRoute({
                            routeJournalId: importedRoute.routeJournalId,
                            distance: Math.min(importedRoute.distanceMeters / 1000, 300).toFixed(2),
                            ...(importedRoute.startedAt === undefined
                              ? {}
                              : { date: new Date(importedRoute.startedAt).toISOString() }),
                            ...(importedDuration === undefined
                              ? {}
                              : {
                                  hours: String(importedDuration.hours),
                                  minutes: String(importedDuration.minutes),
                                  seconds: String(importedDuration.seconds),
                                }),
                          });
                        } catch (error) {
                          const isUnsupportedFormat =
                            error instanceof Error && error.message === UNSUPPORTED_ACTIVITY_ROUTE_FORMAT;
                          errorToast(
                            isUnsupportedFormat ? routeImportCopy.unsupportedFormat : routeImportCopy.importFailed,
                            isUnsupportedFormat ? undefined : error,
                          );
                        } finally {
                          setIsImportingRoute(false);
                        }
                      }}>
                      {hasImportedLocations ? routeImportCopy.replaceRoute : routeImportCopy.importRoute}
                    </Button>
                    <Text variant="bodySmall" style={[styles.supportedFormats, { color: colors.onSurfaceVariant }]}>
                      {routeImportCopy.supportedFormats}
                    </Text>
                    {hasImportedLocations && importedRouteProgress && (
                      <View style={styles.importedRouteStatus}>
                        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                          {routeImportCopy.routeImported(importedRouteProgress.pointCount)}
                        </Text>
                        <IconButton
                          testID="manual-activity-remove-imported-route"
                          accessibilityLabel={routeImportCopy.removeRoute}
                          icon="close"
                          size={18}
                          disabled={isSavingDisabled}
                          onPress={() => {
                            if (!importedRouteJournalId) return;
                            removeLocationJournal(importedRouteJournalId);
                            setImportedRouteJournalId('');
                          }}
                        />
                      </View>
                    )}
                  </View>
                )}
                {Platform.OS === 'web' ? (
                  <DatePickerWeb maximumDate={maximumDate} />
                ) : (
                  <DateTimePicker maximumDate={maximumDate} />
                )}
                <InputsDistanceTime key={importedRouteJournalId} />
              </>
            )}
            <DeclineBtn importedRouteJournalId={importedRouteJournalId} />
          </View>
        </KeyboardAwareScrollView>
        {isCameraVisible && (
          <View style={styles.cameraOverlay}>
            <CameraLauncher
              photos={images}
              setPhotos={setImages}
              maxPhotos={MAX_ACTIVITY_MEDIA}
              activityId={isEditingActivity ? activityId : undefined}
            />
          </View>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 10,
  },
  webContent: {
    marginHorizontal: 'auto',
    maxWidth: MAX_MOBILE_WIDTH,
    width: '100%',
  },
  routeImport: { gap: 4, marginBottom: 8, marginTop: 8 },
  supportedFormats: { paddingLeft: 12 },
  importedRouteStatus: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 8 },
  cameraOverlay: {
    bottom: 0,
    elevation: 20,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 20,
  },
});
