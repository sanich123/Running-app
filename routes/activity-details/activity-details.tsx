import { Suspense, useState } from 'react';
import { Platform, View, StyleSheet } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, useTheme } from 'react-native-paper';
import { MAX_MOBILE_WIDTH } from '@const/const';
import { LABELS, ROUTES } from '@const/enums';
import { useGetActivityByActivityIdQuery } from '@R/services/activity/activity';
import { useAppSelector } from '@R/typed-hooks';
import { ACTIVITY_RECORD_CATEGORIES } from '@Routes/records/activity-records-page/const';
import { getSingleParam } from '@Routes/records/activity-records-page/utils';
import Card from '@S/card/activity-card/activity-card';
import ConfirmDialog from '@S/confirm-dialog/confirm-dialog';
import CrossPlatformLayout from '@S/cross-platform-layout/cross-platform-layout';
import ErrorComponent from '@S/error-component/error-component';
import { IOS_HEADER_ITEM_SPACING, IOS_HEADER_ITEM_WIDTH_PROPS } from '@S/header-toolbar-const';
import ReportContentDialog from '@S/moderation/report-content-dialog/report-content-dialog';
import ActivityActionsMenu from './activity-actions-menu/activity-actions-menu';
import { ACTIVITY_ACTIONS_MENU } from './activity-actions-menu/const';
import useDeleteActivityAction from './activity-actions-menu/delete-activity-button/use-delete-activity-action';
import useEditActivityAction from './activity-actions-menu/edit-activity-button/use-edit-activity-action';
import ActivityEquipmentCard from './activity-equipment-card/activity-equipment-card';
import { LazyUsersSettingsIcons } from './const';
import KilometreSplitTable from './kilometre-split-table/kilometre-split-table';
import Metrics from './metrics/metrics';

export default function ActivityDetails() {
  const { colors } = useTheme();
  const { userId: currentUserId } = useAppSelector(({ auth }) => auth);
  const { language } = useAppSelector(({ settings }) => settings);
  const { push } = useRouter();
  const { id: activityId, recordCategory } = useLocalSearchParams<{
    id?: string | string[];
    recordCategory?: string | string[];
  }>();
  const selectedRecordCategory = ACTIVITY_RECORD_CATEGORIES.find((item) => item === getSingleParam(recordCategory));
  const {
    isLoading,
    data: activity,
    isSuccess,
    error,
    isError,
    refetch,
  } = useGetActivityByActivityIdQuery(
    { activityId: `${activityId}`, viewerId: currentUserId ?? '' },
    { skip: !activityId || !currentUserId },
  );
  const isActivityOwner = Boolean(activity?.userId && activity.userId === currentUserId);
  const shouldShowToolbarMenu = Platform.OS === 'ios' && Boolean(activity);
  const [isReportVisible, setIsReportVisible] = useState(false);
  const editActivityAction = useEditActivityAction(activity);
  const deleteActivityAction = useDeleteActivityAction(activity);
  const menuText = ACTIVITY_ACTIONS_MENU[language];

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => {
            if (activity) {
              return Platform.OS === 'ios' ? null : (
                <ActivityActionsMenu activity={activity} recordCategory={selectedRecordCategory} />
              );
            }

            return (
              <Suspense fallback={null}>
                <LazyUsersSettingsIcons />
              </Suspense>
            );
          },
        }}>
        {Platform.OS === 'ios' ? (
          <Stack.Toolbar placement="right">
            {activity ? (
              <Stack.Toolbar.Menu
                {...IOS_HEADER_ITEM_WIDTH_PROPS}
                icon="ellipsis"
                accessibilityLabel={menuText.accessibilityLabel}
                tintColor={colors.onSurface}>
                {isActivityOwner
                  ? [
                      ...(selectedRecordCategory
                        ? [
                            <Stack.Toolbar.MenuAction
                              key="record-map"
                              icon="map"
                              onPress={() =>
                                push(
                                  `/${ROUTES.map}/${activity.id}?recordCategory=${encodeURIComponent(selectedRecordCategory)}` as never,
                                )
                              }>
                              {menuText.recordMap}
                            </Stack.Toolbar.MenuAction>,
                          ]
                        : []),
                      <Stack.Toolbar.MenuAction key="edit" icon="pencil" onPress={editActivityAction}>
                        {menuText.edit}
                      </Stack.Toolbar.MenuAction>,
                      <Stack.Toolbar.MenuAction
                        key="delete"
                        icon="trash"
                        destructive
                        onPress={deleteActivityAction.onPress}>
                        {menuText.delete}
                      </Stack.Toolbar.MenuAction>,
                    ]
                  : [
                      ...(selectedRecordCategory
                        ? [
                            <Stack.Toolbar.MenuAction
                              key="record-map"
                              icon="map"
                              onPress={() =>
                                push(
                                  `/${ROUTES.map}/${activity.id}?recordCategory=${encodeURIComponent(selectedRecordCategory)}` as never,
                                )
                              }>
                              {menuText.recordMap}
                            </Stack.Toolbar.MenuAction>,
                          ]
                        : []),
                      <Stack.Toolbar.MenuAction key="report" icon="flag" onPress={() => setIsReportVisible(true)}>
                        {menuText.report}
                      </Stack.Toolbar.MenuAction>,
                    ]}
              </Stack.Toolbar.Menu>
            ) : (
              <Stack.Toolbar.Button
                {...IOS_HEADER_ITEM_WIDTH_PROPS}
                icon="person.2"
                accessibilityLabel={LABELS[language].users}
                tintColor={colors.onSurface}
                onPress={() => push(`/${ROUTES.users}` as never)}
              />
            )}
            {!activity ? <Stack.Toolbar.Spacer width={IOS_HEADER_ITEM_SPACING} /> : null}
            {!activity ? (
              <Stack.Toolbar.Button
                {...IOS_HEADER_ITEM_WIDTH_PROPS}
                icon="gearshape"
                accessibilityLabel={LABELS[language].settings}
                tintColor={colors.onSurface}
                onPress={() => push(`/${ROUTES.settings}` as never)}
              />
            ) : null}
          </Stack.Toolbar>
        ) : null}
      </Stack.Screen>
      {shouldShowToolbarMenu && isActivityOwner ? (
        <ConfirmDialog
          visible={deleteActivityAction.isConfirmDialogVisible}
          title={deleteActivityAction.confirmation.deleteActivity}
          message={deleteActivityAction.confirmation.question}
          confirmText={deleteActivityAction.confirmation.accept}
          cancelText={deleteActivityAction.confirmation.cancel}
          destructive
          loading={deleteActivityAction.isDeleteRequestLoading}
          onDismiss={deleteActivityAction.onDismiss}
          onConfirm={deleteActivityAction.onConfirm}
        />
      ) : null}
      {Platform.OS === 'ios' && activity && !isActivityOwner ? (
        <ReportContentDialog
          visible={isReportVisible}
          targetType="activity"
          targetId={activity.id}
          onDismiss={() => setIsReportVisible(false)}
        />
      ) : null}
      <CrossPlatformLayout
        edges={[]}
        isError={isError}
        isLoading={isLoading}
        scrollViewEnabled={!isLoading && !isError}
        outerStyles={styles.page}>
        <View collapsable={false} style={[styles.content, (isLoading || isError) && styles.state]}>
          {isLoading ? (
            <ActivityIndicator size="large" testID="homeActivityIndicator" />
          ) : isSuccess && activity ? (
            <>
              <Card
                isFullView
                isShowDescription={!!activity.description}
                recordCategory={selectedRecordCategory}
                activity={{
                  ...activity,
                  commentsLength: activity._count.comments,
                  likesLength: activity._count.likes,
                }}
              />
              {isActivityOwner && activity.equipment ? <ActivityEquipmentCard equipment={activity.equipment} /> : null}
              {activity.kilometresSplit?.length ? (
                <View
                  testID="activity-kilometre-splits-card"
                  style={[
                    styles.splitsCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.outlineVariant,
                      width: '100%',
                      maxWidth: MAX_MOBILE_WIDTH,
                      marginHorizontal: Platform.OS === 'web' ? 'auto' : 0,
                    },
                  ]}>
                  <KilometreSplitTable kilometresSplit={activity.kilometresSplit} />
                </View>
              ) : null}
              <Metrics />
            </>
          ) : isError ? (
            <ErrorComponent error={error} refetch={refetch} />
          ) : null}
        </View>
      </CrossPlatformLayout>
    </>
  );
}

const styles = StyleSheet.create({
  page: { paddingBottom: 12 },
  content: { flex: 1, gap: 12 },
  state: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  splitsCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 8,
  },
});
